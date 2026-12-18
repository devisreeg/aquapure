import type {
  AddressLabel,
  DealerStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductCategory,
  ServiceIssueType,
  ServiceRequestStatus,
  UserRole,
} from './constants.js';

export interface Address {
  line1: string;
  city: string;
  state: string;
  pincode: string;
}

export interface SavedAddress extends Address {
  id: string;
  label: AddressLabel;
  name: string;
  phone: string;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface WishlistItem {
  productId: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number | null;
  imageUrl: string;
  stock: number;
  isActive: boolean;
  addedAt?: string;
}

export interface NotificationPreferences {
  orderUpdates: boolean;
  promotions: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  role: UserRole;
  dealerStatus: DealerStatus | null;
  companyName: string | null;
  gstNumber: string | null;
  address: Address | null;
  notificationPreferences?: NotificationPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  description: string;
  price: number;
  originalPrice?: number | null;
  imageUrl: string;
  features: string[];
  technology: string;
  storageCapacity: string;
  warranty: string;
  stock: number;
  isActive: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ProductSpecs {
  purificationStages: string;
  tankCapacityLiters: number | null;
  tdsRange: string;
  warrantyMonths: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: ProductCategory;
  description: string;
  specs: ProductSpecs;
  imageUrls: string[];
  customerPrice: number;
  stockCount: number;
  isActive: boolean;
  isFeaturedForSocial: boolean;
  lastPostedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DealerPricing {
  productId: string;
  dealerPrice: number;
  minOrderQty: number;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  unitPrice: number;
  qty: number;
  subtotal: number;
}

export interface CustomerSnapshot {
  name: string;
  phone: string;
  companyName: string | null;
  address: Address;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userRole: Extract<UserRole, 'customer' | 'dealer'>;
  customerSnapshot: CustomerSnapshot;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayPaymentId?: string | null;
  notes?: string;
  estimatedDelivery?: string | null;
  courierName?: string | null;
  trackingNumber?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SocialPostLog {
  id: string;
  productId: string;
  productName: string;
  caption: string;
  igMediaId: string | null;
  status: 'success' | 'failed';
  errorMessage?: string;
  postedAt: string;
}

export interface ServiceRequest {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productName: string;
  issueType: ServiceIssueType;
  description: string;
  status: ServiceRequestStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}
