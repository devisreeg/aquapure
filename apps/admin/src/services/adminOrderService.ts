import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  PAYMENT_METHODS,
  type Order,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
} from '@aquapure/shared';
import { db } from './firebase';
import { toIsoTimestamp } from '../utils/formatters';

export const ADMIN_ORDER_STATUS_OPTIONS: readonly OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
] as const;

function normalizeOrderItems(rawItems: unknown): OrderItem[] {
  if (!Array.isArray(rawItems)) {
    return [];
  }
  return rawItems.map((item) => {
    const record = (item ?? {}) as Record<string, unknown>;
    return {
      productId: typeof record.productId === 'string' ? record.productId : '',
      name: typeof record.name === 'string' ? record.name : 'Unknown Product',
      unitPrice: typeof record.unitPrice === 'number' ? record.unitPrice : 0,
      qty: typeof record.qty === 'number' ? record.qty : 0,
      subtotal: typeof record.subtotal === 'number' ? record.subtotal : 0,
    };
  });
}

function mapOrderDoc(id: string, data: Record<string, unknown>): Order {
  const snapshot = (data.customerSnapshot ?? {}) as Record<string, unknown>;
  const address = (snapshot.address ?? {}) as Record<string, unknown>;

  return {
    id,
    orderNumber: typeof data.orderNumber === 'string' ? data.orderNumber : id,
    userId: typeof data.userId === 'string' ? data.userId : '',
    userRole: data.userRole === 'dealer' ? 'dealer' : 'customer',
    customerSnapshot: {
      name: typeof snapshot.name === 'string' ? snapshot.name : 'Customer',
      phone: typeof snapshot.phone === 'string' ? snapshot.phone : '',
      companyName:
        typeof snapshot.companyName === 'string' ? snapshot.companyName : null,
      address: {
        line1: typeof address.line1 === 'string' ? address.line1 : '',
        city: typeof address.city === 'string' ? address.city : '',
        state: typeof address.state === 'string' ? address.state : '',
        pincode: typeof address.pincode === 'string' ? address.pincode : '',
      },
    },
    items: normalizeOrderItems(data.items),
    totalAmount: typeof data.totalAmount === 'number' ? data.totalAmount : 0,
    status: (typeof data.status === 'string' ? data.status : 'pending') as OrderStatus,
    paymentMethod: PAYMENT_METHODS.includes(data.paymentMethod as PaymentMethod)
      ? (data.paymentMethod as PaymentMethod)
      : 'cod',
    paymentStatus:
      data.paymentStatus === 'paid' || data.paymentStatus === 'failed'
        ? data.paymentStatus
        : 'pending',
    razorpayPaymentId:
      typeof data.razorpayPaymentId === 'string' ? data.razorpayPaymentId : null,
    notes: typeof data.notes === 'string' ? data.notes : undefined,
    createdAt: toIsoTimestamp(data.createdAt),
    updatedAt: toIsoTimestamp(data.updatedAt),
  };
}

/**
 * Subscribes to all customer and dealer orders ordered by newest first.
 */
export function subscribeToAllOrders(
  onData: (orders: Order[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const orders = snapshot.docs.map((docSnap) =>
        mapOrderDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onData(orders);
    },
    (error) => {
      onError(error instanceof Error ? error : new Error('Failed to load orders.'));
    }
  );
}

/**
 * Updates an order's fulfillment status as an authorized admin action.
 */
export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  if (!orderId) {
    throw new Error('Order ID is required.');
  }
  if (!ADMIN_ORDER_STATUS_OPTIONS.includes(status)) {
    throw new Error(`Unsupported order status: ${status}`);
  }

  const orderRef = doc(db, 'orders', orderId);
  await updateDoc(orderRef, {
    status,
    updatedAt: serverTimestamp(),
  });
}
