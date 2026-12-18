export const USER_ROLES = ['customer', 'dealer', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const DEALER_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type DealerStatus = (typeof DEALER_STATUSES)[number];

export const PRODUCT_CATEGORIES = [
  'RO',
  'UV',
  'UF',
  'RO + UV',
  'Water Dispensers',
  'Accessories',
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const CATEGORY_FILTER_OPTIONS = [
  { key: 'ALL', label: 'All Products' },
  { key: 'RO', label: 'RO Purifiers' },
  { key: 'UV', label: 'UV Purifiers' },
  { key: 'UF', label: 'UF Purifiers' },
  { key: 'RO + UV', label: 'RO + UV Purifiers' },
  { key: 'Water Dispensers', label: 'Water Dispensers' },
  { key: 'Accessories', label: 'Accessories' },
] as const;
export type CategoryFilterKey = (typeof CATEGORY_FILTER_OPTIONS)[number]['key'];

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'dispatched',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_TRACKING_STEPS = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
] as const;

export const ADDRESS_LABELS = ['Home', 'Work', 'Other'] as const;
export type AddressLabel = (typeof ADDRESS_LABELS)[number];

export const SERVICE_REQUEST_STATUSES = [
  'pending',
  'in_progress',
  'resolved',
  'cancelled',
] as const;
export type ServiceRequestStatus = (typeof SERVICE_REQUEST_STATUSES)[number];

export const SERVICE_ISSUE_TYPES = [
  'installation',
  'filter_replacement',
  'repair',
  'amc',
  'other',
] as const;
export type ServiceIssueType = (typeof SERVICE_ISSUE_TYPES)[number];

export const PAYMENT_METHODS = [
  'cod',
  'upi_manual',
  'bank_transfer',
  'razorpay_test',
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/**
 * Maximum distinct line items per order enforced by Firestore Security Rules
 * to stay within Firestore's per-transaction get()/getAfter() access limits.
 */
export const MAX_ORDER_LINE_ITEMS = 4;
