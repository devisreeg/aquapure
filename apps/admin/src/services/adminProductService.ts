import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  PRODUCT_CATEGORIES,
  type CatalogProduct,
  type ProductCategory,
} from '@aquapure/shared';
import { db } from './firebase';
import { toIsoTimestamp } from '../utils/formatters';

export interface AdminProduct extends CatalogProduct {
  sku: string;
}

export interface ProductFormInput {
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  description: string;
  price: number;
  originalPrice: number | null;
  stock: number;
  imageUrl: string;
  isActive: boolean;
  technology?: string;
  storageCapacity?: string;
  warranty?: string;
  features?: string[];
}

export interface ProductValidationErrors {
  sku?: string;
  name?: string;
  brand?: string;
  category?: string;
  description?: string;
  price?: string;
  originalPrice?: string;
  stock?: string;
  imageUrl?: string;
}

const SKU_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeSku(rawSku: string): string {
  return rawSku.trim().toLowerCase().replace(/\s+/g, '-');
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateProductInput(
  input: ProductFormInput,
  options: { isEditing?: boolean } = {}
): ProductValidationErrors {
  const errors: ProductValidationErrors = {};

  if (!options.isEditing) {
    const normalized = normalizeSku(input.sku);
    if (!normalized) {
      errors.sku = 'SKU is required (e.g. aqp-ro-11).';
    } else if (normalized.length < 3 || normalized.length > 48) {
      errors.sku = 'SKU must be between 3 and 48 characters.';
    } else if (!SKU_REGEX.test(normalized)) {
      errors.sku = 'SKU may only contain lowercase letters, numbers, and hyphens.';
    }
  }

  const name = input.name.trim();
  if (name.length < 2) {
    errors.name = 'Product name must be at least 2 characters.';
  }

  const brand = input.brand.trim();
  if (brand.length < 2) {
    errors.brand = 'Brand name must be at least 2 characters.';
  }

  if (!PRODUCT_CATEGORIES.includes(input.category)) {
    errors.category = 'Select a valid product category.';
  }

  const description = input.description.trim();
  if (description.length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  }

  if (!Number.isFinite(input.price) || input.price <= 0) {
    errors.price = 'Selling price must be greater than 0.';
  }

  if (input.originalPrice !== null) {
    if (!Number.isFinite(input.originalPrice) || input.originalPrice <= 0) {
      errors.originalPrice = 'Original price must be greater than 0 when provided.';
    } else if (
      Number.isFinite(input.price) &&
      input.originalPrice < input.price
    ) {
      errors.originalPrice =
        'Original price must be greater than or equal to selling price.';
    }
  }

  if (!Number.isInteger(input.stock) || input.stock < 0) {
    errors.stock = 'Stock must be a whole number (0 or greater).';
  }

  if (!isValidImageUrl(input.imageUrl)) {
    errors.imageUrl = 'Image URL must be a valid http:// or https:// URL.';
  }

  return errors;
}

function mapAdminProductDoc(
  id: string,
  data: Record<string, unknown>
): AdminProduct {
  const price =
    typeof data.price === 'number' ? data.price : Number(data.price ?? 0);
  const rawOriginal = data.originalPrice;
  const originalPrice =
    typeof rawOriginal === 'number' && rawOriginal > 0 ? rawOriginal : null;

  return {
    id,
    sku: typeof data.sku === 'string' && data.sku.trim() ? data.sku.trim() : id,
    name: typeof data.name === 'string' ? data.name : 'Unnamed Product',
    brand: typeof data.brand === 'string' ? data.brand : 'AquaPure',
    category: (PRODUCT_CATEGORIES.includes(data.category as ProductCategory)
      ? data.category
      : 'RO') as ProductCategory,
    description: typeof data.description === 'string' ? data.description : '',
    price: Number.isFinite(price) ? price : 0,
    originalPrice,
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    features: Array.isArray(data.features)
      ? data.features.filter((f): f is string => typeof f === 'string')
      : [],
    technology: typeof data.technology === 'string' ? data.technology : '',
    storageCapacity:
      typeof data.storageCapacity === 'string' ? data.storageCapacity : '',
    warranty: typeof data.warranty === 'string' ? data.warranty : '',
    stock:
      typeof data.stock === 'number' && Number.isFinite(data.stock)
        ? Math.max(0, Math.floor(data.stock))
        : 0,
    isActive: data.isActive === true,
    createdAt: toIsoTimestamp(data.createdAt) || null,
    updatedAt: toIsoTimestamp(data.updatedAt) || null,
  };
}

/**
 * Subscribes to all products (active and inactive) for the admin catalog.
 */
export function subscribeToAllProducts(
  onData: (products: AdminProduct[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const productsCol = collection(db, 'products');

  return onSnapshot(
    productsCol,
    (snapshot) => {
      const products = snapshot.docs
        .map((docSnap) =>
          mapAdminProductDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
        )
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(products);
    },
    (error) => {
      onError(
        error instanceof Error ? error : new Error('Failed to load products.')
      );
    }
  );
}

/**
 * Creates a new product document using the normalized SKU as its document ID,
 * rejecting duplicate SKUs so existing products and order references are never overwritten.
 */
export async function createProduct(input: ProductFormInput): Promise<string> {
  const errors = validateProductInput(input, { isEditing: false });
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }

  const productId = normalizeSku(input.sku);
  const productRef = doc(db, 'products', productId);
  const existing = await getDoc(productRef);
  if (existing.exists()) {
    throw new Error(`A product with SKU "${productId}" already exists.`);
  }

  await setDoc(productRef, {
    id: productId,
    sku: productId,
    name: input.name.trim(),
    brand: input.brand.trim(),
    category: input.category,
    description: input.description.trim(),
    price: Number(input.price),
    originalPrice: input.originalPrice !== null ? Number(input.originalPrice) : null,
    stock: Math.floor(input.stock),
    imageUrl: input.imageUrl.trim(),
    isActive: Boolean(input.isActive),
    technology: (input.technology ?? '').trim(),
    storageCapacity: (input.storageCapacity ?? '').trim(),
    warranty: (input.warranty ?? '').trim(),
    features: (input.features ?? []).map((f) => f.trim()).filter(Boolean),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return productId;
}

/**
 * Updates editable product fields while preserving the existing document ID.
 */
export async function updateProduct(
  productId: string,
  input: ProductFormInput
): Promise<void> {
  if (!productId) {
    throw new Error('Product ID is required.');
  }

  const errors = validateProductInput(input, { isEditing: true });
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }

  const productRef = doc(db, 'products', productId);
  const payload: Record<string, unknown> = {
    name: input.name.trim(),
    brand: input.brand.trim(),
    category: input.category,
    description: input.description.trim(),
    price: Number(input.price),
    originalPrice: input.originalPrice !== null ? Number(input.originalPrice) : null,
    stock: Math.floor(input.stock),
    imageUrl: input.imageUrl.trim(),
    isActive: Boolean(input.isActive),
    updatedAt: serverTimestamp(),
  };

  if (input.technology !== undefined) {
    payload.technology = input.technology.trim();
  }
  if (input.storageCapacity !== undefined) {
    payload.storageCapacity = input.storageCapacity.trim();
  }
  if (input.warranty !== undefined) {
    payload.warranty = input.warranty.trim();
  }
  if (input.features !== undefined) {
    payload.features = input.features.map((f) => f.trim()).filter(Boolean);
  }

  await updateDoc(productRef, payload);
}

/**
 * Updates only the stock count of a product.
 */
export async function updateProductStock(
  productId: string,
  stock: number
): Promise<void> {
  if (!productId) {
    throw new Error('Product ID is required.');
  }
  if (!Number.isInteger(stock) || stock < 0) {
    throw new Error('Stock must be a whole number (0 or greater).');
  }

  const productRef = doc(db, 'products', productId);
  await updateDoc(productRef, {
    stock,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Safely activates or deactivates a product without deleting order history references.
 */
export async function setProductActiveStatus(
  productId: string,
  isActive: boolean
): Promise<void> {
  if (!productId) {
    throw new Error('Product ID is required.');
  }

  const productRef = doc(db, 'products', productId);
  await updateDoc(productRef, {
    isActive: Boolean(isActive),
    updatedAt: serverTimestamp(),
  });
}
