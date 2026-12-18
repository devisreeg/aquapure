import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockDoc,
  mockGetDoc,
  mockSetDoc,
  mockUpdateDoc,
  mockServerTimestamp,
} = vi.hoisted(() => ({
  mockDoc: vi.fn((_db: unknown, col: string, id: string) => ({ col, id })),
  mockGetDoc: vi.fn(),
  mockSetDoc: vi.fn(async () => undefined),
  mockUpdateDoc: vi.fn(async () => undefined),
  mockServerTimestamp: vi.fn(() => 'MOCK_SERVER_TIMESTAMP'),
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: mockDoc,
  getDoc: mockGetDoc,
  onSnapshot: vi.fn(),
  serverTimestamp: mockServerTimestamp,
  setDoc: mockSetDoc,
  updateDoc: mockUpdateDoc,
}));

vi.mock('../services/firebase', () => ({
  db: { __mockDb: true },
}));

import {
  createProduct,
  isValidImageUrl,
  normalizeSku,
  setProductActiveStatus,
  updateProduct,
  updateProductStock,
  validateProductInput,
  type ProductFormInput,
} from '../services/adminProductService';

const VALID_INPUT: ProductFormInput = {
  sku: 'AQP RO 11',
  name: 'AquaPure SmartRO 10L',
  brand: 'AquaPure',
  category: 'RO',
  description: 'High-recovery 7-stage RO purifier with digital TDS monitor.',
  price: 15999,
  originalPrice: 19999,
  stock: 15,
  imageUrl: 'https://example.com/images/aqp-ro-11.png',
  isActive: true,
  technology: 'RO',
  storageCapacity: '10L',
  warranty: '1 Year',
};

describe('Admin product validation helpers', () => {
  it('normalizes SKU and validates image URLs', () => {
    expect(normalizeSku('  AQP RO 11 ')).toBe('aqp-ro-11');
    expect(isValidImageUrl('')).toBe(true);
    expect(isValidImageUrl('https://cdn.example.com/img.png')).toBe(true);
    expect(isValidImageUrl('ftp://invalid.example.com/img.png')).toBe(false);
    expect(isValidImageUrl('not-a-url')).toBe(false);
  });

  it('rejects invalid product fields and inconsistent originalPrice', () => {
    const errors = validateProductInput({
      ...VALID_INPUT,
      sku: 'bad sku!!',
      name: 'A',
      price: 0,
      originalPrice: 100,
      stock: -2,
      imageUrl: 'not-a-valid-url',
    });

    expect(errors.sku).toBeDefined();
    expect(errors.name).toBeDefined();
    expect(errors.price).toBeDefined();
    expect(errors.stock).toBeDefined();
    expect(errors.imageUrl).toBeDefined();

    const priceErrors = validateProductInput({
      ...VALID_INPUT,
      price: 15000,
      originalPrice: 12000,
    });
    expect(priceErrors.originalPrice).toContain('greater than or equal');
  });
});

describe('Admin product CRUD Firestore operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a new product with normalized SKU as document ID', async () => {
    mockGetDoc.mockResolvedValueOnce({ exists: () => false });

    const id = await createProduct(VALID_INPUT);

    expect(id).toBe('aqp-ro-11');
    expect(mockDoc).toHaveBeenCalledWith(
      { __mockDb: true },
      'products',
      'aqp-ro-11'
    );
    expect(mockSetDoc).toHaveBeenCalledWith(
      { col: 'products', id: 'aqp-ro-11' },
      expect.objectContaining({
        id: 'aqp-ro-11',
        sku: 'aqp-ro-11',
        name: 'AquaPure SmartRO 10L',
        brand: 'AquaPure',
        category: 'RO',
        price: 15999,
        originalPrice: 19999,
        stock: 15,
        isActive: true,
        createdAt: 'MOCK_SERVER_TIMESTAMP',
        updatedAt: 'MOCK_SERVER_TIMESTAMP',
      })
    );
  });

  it('prevents overwriting an existing product when SKU already exists', async () => {
    mockGetDoc.mockResolvedValueOnce({ exists: () => true });

    await expect(createProduct(VALID_INPUT)).rejects.toThrow(
      'already exists'
    );
    expect(mockSetDoc).not.toHaveBeenCalled();
  });

  it('updates product details while preserving existing document ID', async () => {
    await updateProduct('aqp-ro-01', {
      ...VALID_INPUT,
      price: 14999,
      stock: 25,
    });

    expect(mockDoc).toHaveBeenCalledWith(
      { __mockDb: true },
      'products',
      'aqp-ro-01'
    );
    expect(mockUpdateDoc).toHaveBeenCalledWith(
      { col: 'products', id: 'aqp-ro-01' },
      expect.objectContaining({
        price: 14999,
        stock: 25,
        updatedAt: 'MOCK_SERVER_TIMESTAMP',
      })
    );
  });

  it('updates stock and safely toggles active status', async () => {
    await updateProductStock('aqp-ro-01', 12);
    expect(mockUpdateDoc).toHaveBeenCalledWith(
      { col: 'products', id: 'aqp-ro-01' },
      { stock: 12, updatedAt: 'MOCK_SERVER_TIMESTAMP' }
    );

    await setProductActiveStatus('aqp-ro-01', false);
    expect(mockUpdateDoc).toHaveBeenLastCalledWith(
      { col: 'products', id: 'aqp-ro-01' },
      { isActive: false, updatedAt: 'MOCK_SERVER_TIMESTAMP' }
    );
  });
});
