import { MAX_ORDER_LINE_ITEMS, type OrderItem } from '@aquapure/shared';
import type { CartItem } from '../context/CartContext';

export interface CheckoutFormValues {
  name: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
}

export interface CheckoutValidationErrors {
  name?: string;
  phone?: string;
  line1?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, '');
}

export function validateCheckoutForm(
  values: CheckoutFormValues
): CheckoutValidationErrors {
  const errors: CheckoutValidationErrors = {};

  if (!values.name.trim()) {
    errors.name = 'Full name is required.';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  }

  const cleanedPhone = normalizePhone(values.phone);
  if (!cleanedPhone) {
    errors.phone = 'Phone number is required.';
  } else if (!/^\+?\d{10,13}$/.test(cleanedPhone)) {
    errors.phone = 'Enter a valid 10-digit phone number.';
  }

  if (!values.line1.trim()) {
    errors.line1 = 'Delivery address is required.';
  } else if (values.line1.trim().length < 5) {
    errors.line1 = 'Please enter a complete street/house address.';
  }

  if (!values.city.trim()) {
    errors.city = 'City is required.';
  }

  if (!values.state.trim()) {
    errors.state = 'State is required.';
  }

  const trimmedPin = values.pincode.trim();
  if (!trimmedPin) {
    errors.pincode = 'PIN code is required.';
  } else if (!/^\d{6}$/.test(trimmedPin)) {
    errors.pincode = 'Enter a valid 6-digit PIN code.';
  }

  return errors;
}

export function calculateOrderTotals(
  items: ReadonlyArray<Pick<OrderItem, 'unitPrice' | 'qty'>>
): {
  totalQuantity: number;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
} {
  const totalQuantity = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + Math.round(item.unitPrice * item.qty),
    0
  );
  const deliveryFee = 0;
  return {
    totalQuantity,
    subtotal,
    deliveryFee,
    totalAmount: subtotal + deliveryFee,
  };
}

export function generateOrderNumber(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `AQP-${yyyy}${mm}${dd}-${suffix}`;
}

export interface NormalizedCartEntry {
  productId: string;
  productName: string;
  quantity: number;
}

export function normalizeCartItems(
  cartItems: ReadonlyArray<CartItem>
): NormalizedCartEntry[] {
  const byProductId = new Map<string, NormalizedCartEntry>();

  for (const item of cartItems) {
    const productId = item?.product?.id?.trim();
    if (!productId) {
      throw new Error('Invalid product ID in cart.');
    }

    const rawQty = item.quantity;
    if (
      typeof rawQty !== 'number' ||
      !Number.isFinite(rawQty) ||
      !Number.isInteger(rawQty) ||
      rawQty < 1
    ) {
      throw new Error(`Invalid quantity for ${item.product.name || productId}.`);
    }

    const existing = byProductId.get(productId);
    if (existing) {
      existing.quantity += rawQty;
    } else {
      byProductId.set(productId, {
        productId,
        productName: item.product.name || productId,
        quantity: rawQty,
      });
    }
  }

  const normalized = Array.from(byProductId.values());
  if (normalized.length === 0) {
    throw new Error('Your cart is empty.');
  }
  if (normalized.length > MAX_ORDER_LINE_ITEMS) {
    throw new Error(
      `A single order can contain at most ${MAX_ORDER_LINE_ITEMS} distinct products.`
    );
  }

  return normalized;
}
