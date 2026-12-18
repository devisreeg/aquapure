import type { CatalogProduct, Order } from '@aquapure/shared';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: { initialEmail?: string } | undefined;
};

export type AppStackParamList = {
  Catalog: undefined;
  ProductDetails: { product: CatalogProduct };
  Cart: undefined;
  Checkout: undefined;
  OrderConfirmation: { order: Order };
  OrderHistory: undefined;
  OrderDetails: { orderId: string; initialOrder?: Order };
  Account: undefined;
  Addresses: undefined;
  Wishlist: undefined;
  Settings: undefined;
};
