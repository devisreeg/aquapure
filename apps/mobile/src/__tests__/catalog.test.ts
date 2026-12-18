import type { CatalogProduct } from '@aquapure/shared';
import {
  filterProducts,
  formatPriceINR,
  getAvailabilityInfo,
  getDiscountPercentage,
} from '../utils/catalog';

const SAMPLE_PRODUCTS: CatalogProduct[] = [
  {
    id: 'p1',
    name: 'AquaPure PureFlow RO 8L',
    brand: 'AquaPure',
    category: 'RO',
    description: 'RO purifier',
    price: 12000,
    originalPrice: 15000,
    imageUrl: '',
    features: ['6-stage'],
    technology: 'RO',
    storageCapacity: '8L',
    warranty: '1 Year',
    stock: 10,
    isActive: true,
  },
  {
    id: 'p2',
    name: 'PureFlow Demo CrystalUV 7L',
    brand: 'PureFlow Demo',
    category: 'UV',
    description: 'UV purifier',
    price: 7500,
    originalPrice: null,
    imageUrl: '',
    features: ['UV-C'],
    technology: 'UV',
    storageCapacity: '7L',
    warranty: '1 Year',
    stock: 3,
    isActive: true,
  },
  {
    id: 'p3',
    name: 'Hidden Inactive RO',
    brand: 'AquaPure',
    category: 'RO',
    description: 'Inactive',
    price: 10000,
    originalPrice: null,
    imageUrl: '',
    features: [],
    technology: 'RO',
    storageCapacity: '8L',
    warranty: '1 Year',
    stock: 0,
    isActive: false,
  },
];

describe('catalog utilities', () => {
  it('formats INR prices cleanly', () => {
    expect(formatPriceINR(12999)).toBe('₹12,999');
  });

  it('computes discount percentage only when originalPrice > price', () => {
    expect(getDiscountPercentage(12000, 15000)).toBe(20);
    expect(getDiscountPercentage(12000, 12000)).toBeNull();
    expect(getDiscountPercentage(12000, null)).toBeNull();
  });

  it('returns accurate availability states', () => {
    expect(getAvailabilityInfo(0)).toEqual({
      label: 'Out of Stock',
      inStock: false,
      lowStock: false,
    });
    expect(getAvailabilityInfo(3)).toEqual({
      label: 'Only 3 left',
      inStock: true,
      lowStock: true,
    });
    expect(getAvailabilityInfo(15)).toEqual({
      label: 'In Stock',
      inStock: true,
      lowStock: false,
    });
  });

  it('filters active products by category and search together', () => {
    expect(filterProducts(SAMPLE_PRODUCTS, 'ALL', '')).toHaveLength(2);
    expect(filterProducts(SAMPLE_PRODUCTS, 'UV', '')).toHaveLength(1);
    expect(filterProducts(SAMPLE_PRODUCTS, 'ALL', 'pureflow')).toHaveLength(2);
    expect(filterProducts(SAMPLE_PRODUCTS, 'UV', 'pureflow')).toHaveLength(1);
    expect(filterProducts(SAMPLE_PRODUCTS, 'RO', 'crystal')).toHaveLength(0);
  });
});
