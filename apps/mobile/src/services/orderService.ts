import {
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import type { Order, OrderItem } from '@aquapure/shared';
import type { CartItem } from '../context/CartContext';
import {
  calculateOrderTotals,
  generateOrderNumber,
  normalizeCartItems,
  normalizePhone,
  type CheckoutFormValues,
  type NormalizedCartEntry,
} from '../utils/checkout';
import { db } from './firebase';

export class OrderPlacementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrderPlacementError';
  }
}

export interface PlaceOrderParams {
  userId: string;
  cartItems: CartItem[];
  customerDetails: CheckoutFormValues;
}

function parseTimestamp(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function placeCustomerOrder({
  userId,
  cartItems,
  customerDetails,
}: PlaceOrderParams): Promise<Order> {
  if (!userId) {
    throw new OrderPlacementError('You must be signed in to place an order.');
  }
  if (!cartItems || cartItems.length === 0) {
    throw new OrderPlacementError('Your cart is empty.');
  }

  let normalizedItems: NormalizedCartEntry[];
  try {
    normalizedItems = normalizeCartItems(cartItems);
  } catch (err) {
    throw new OrderPlacementError(
      err instanceof Error ? err.message : 'Invalid cart items.'
    );
  }

  const orderNumber = generateOrderNumber();
  const orderRef = doc(collection(db, 'orders'));

  const customerSnapshot = {
    name: customerDetails.name.trim(),
    phone: normalizePhone(customerDetails.phone),
    companyName: null,
    address: {
      line1: customerDetails.line1.trim(),
      city: customerDetails.city.trim(),
      state: customerDetails.state.trim(),
      pincode: customerDetails.pincode.trim(),
    },
  };

  const trimmedNotes = customerDetails.notes.trim();

  try {
    const createdOrder = await runTransaction(db, async (transaction) => {
      // Firestore requires all reads before any writes in a transaction
      const productSnaps = await Promise.all(
        normalizedItems.map((entry) =>
          transaction.get(doc(db, 'products', entry.productId))
        )
      );

      const verifiedItems: OrderItem[] = [];
      const stockUpdates: Array<{
        ref: ReturnType<typeof doc>;
        nextStock: number;
      }> = [];

      for (let i = 0; i < normalizedItems.length; i++) {
        const entry = normalizedItems[i];
        const snap = productSnaps[i];

        if (!snap.exists()) {
          throw new OrderPlacementError(
            `${entry.productName} is no longer available.`
          );
        }

        const data = snap.data() as Record<string, unknown>;
        if (data.isActive !== true) {
          throw new OrderPlacementError(
            `${entry.productName} is currently unavailable.`
          );
        }

        const currentStock =
          typeof data.stock === 'number' && Number.isFinite(data.stock)
            ? Math.floor(data.stock)
            : 0;
        const requestedQty = entry.quantity;

        if (currentStock < requestedQty) {
          throw new OrderPlacementError(
            currentStock === 0
              ? `${entry.productName} is out of stock.`
              : `Only ${currentStock} unit(s) of ${entry.productName} left in stock.`
          );
        }

        // Authoritative price and name from Firestore (never trust client-cached prices)
        const authoritativePrice =
          typeof data.price === 'number' && Number.isFinite(data.price)
            ? data.price
            : 0;
        if (authoritativePrice <= 0) {
          throw new OrderPlacementError(
            `Invalid price configuration for ${entry.productName}.`
          );
        }

        const authoritativeName =
          typeof data.name === 'string' && data.name.trim()
            ? data.name
            : entry.productName;

        verifiedItems.push({
          productId: entry.productId,
          name: authoritativeName,
          unitPrice: authoritativePrice,
          qty: requestedQty,
          subtotal: Math.round(authoritativePrice * requestedQty),
        });

        stockUpdates.push({
          ref: doc(db, 'products', entry.productId),
          nextStock: currentStock - requestedQty,
        });
      }

      const { totalAmount } = calculateOrderTotals(verifiedItems);
      if (totalAmount <= 0) {
        throw new OrderPlacementError('Order total must be greater than zero.');
      }

      for (const update of stockUpdates) {
        transaction.update(update.ref, {
          stock: update.nextStock,
          lastOrderId: orderRef.id,
          updatedAt: serverTimestamp(),
        });
      }

      const orderDocPayload = {
        orderNumber,
        userId,
        userRole: 'customer' as const,
        customerSnapshot,
        items: verifiedItems,
        totalAmount,
        status: 'pending' as const,
        paymentMethod: 'cod' as const,
        paymentStatus: 'pending' as const,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      transaction.set(orderRef, orderDocPayload);

      const nowIso = new Date().toISOString();
      return {
        id: orderRef.id,
        orderNumber,
        userId,
        userRole: 'customer' as const,
        customerSnapshot,
        items: verifiedItems,
        totalAmount,
        status: 'pending' as const,
        paymentMethod: 'cod' as const,
        paymentStatus: 'pending' as const,
        notes: trimmedNotes || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    });

    return createdOrder;
  } catch (error) {
    if (error instanceof OrderPlacementError) {
      throw error;
    }

    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';

    if (code === 'permission-denied') {
      throw new OrderPlacementError(
        'Order could not be placed due to server security rules.'
      );
    }
    if (code === 'unavailable' || code === 'network-request-failed') {
      throw new OrderPlacementError(
        'Network error while placing order. Please check your connection and try again.'
      );
    }

    throw new OrderPlacementError(
      'Unable to place your order right now. Please try again.'
    );
  }
}

function mapOrderDoc(
  id: string,
  data: Record<string, unknown>,
  fallbackUserId = ''
): Order {
  return {
    id,
    orderNumber:
      typeof data.orderNumber === 'string' ? data.orderNumber : id,
    userId: typeof data.userId === 'string' ? data.userId : fallbackUserId,
    userRole: 'customer' as const,
    customerSnapshot: data.customerSnapshot as Order['customerSnapshot'],
    items: Array.isArray(data.items) ? (data.items as OrderItem[]) : [],
    totalAmount: typeof data.totalAmount === 'number' ? data.totalAmount : 0,
    status: (typeof data.status === 'string'
      ? data.status
      : 'pending') as Order['status'],
    paymentMethod: (typeof data.paymentMethod === 'string'
      ? data.paymentMethod
      : 'cod') as Order['paymentMethod'],
    paymentStatus: (typeof data.paymentStatus === 'string'
      ? data.paymentStatus
      : 'pending') as Order['paymentStatus'],
    notes: typeof data.notes === 'string' ? data.notes : undefined,
    estimatedDelivery:
      data.estimatedDelivery || data.estimatedDeliveryDate
        ? parseTimestamp(data.estimatedDelivery ?? data.estimatedDeliveryDate)
        : null,
    courierName:
      typeof data.courierName === 'string' && data.courierName.trim()
        ? data.courierName.trim()
        : null,
    trackingNumber:
      typeof data.trackingNumber === 'string' && data.trackingNumber.trim()
        ? data.trackingNumber.trim()
        : null,
    createdAt: parseTimestamp(data.createdAt),
    updatedAt: parseTimestamp(data.updatedAt),
  };
}

export function subscribeToCustomerOrders(
  userId: string,
  onData: (orders: Order[]) => void,
  onError: (message: string) => void
): () => void {
  const ordersQuery = query(
    collection(db, 'orders'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const orders: Order[] = snapshot.docs
        .map((docSnap) =>
          mapOrderDoc(docSnap.id, docSnap.data() as Record<string, unknown>, userId)
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      onData(orders);
    },
    (error) => {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'permission-denied') {
        onError('Unable to load order history due to server security rules.');
      } else {
        onError('Could not load your orders. Please check your connection.');
      }
    }
  );
}

export function subscribeToOrderById(
  orderId: string,
  onData: (order: Order | null) => void,
  onError: (message: string) => void,
  expectedUserId?: string
): () => void {
  return onSnapshot(
    doc(db, 'orders', orderId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const mapped = mapOrderDoc(
        snapshot.id,
        snapshot.data() as Record<string, unknown>
      );
      if (expectedUserId && mapped.userId !== expectedUserId) {
        onData(null);
        onError('Access denied for this order.');
        return;
      }
      onData(mapped);
    },
    (error) => {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'permission-denied') {
        onError('Access denied for this order.');
      } else {
        onError('Unable to load live order tracking updates.');
      }
    }
  );
}
