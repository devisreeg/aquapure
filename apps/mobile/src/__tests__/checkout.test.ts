import {
  calculateOrderTotals,
  generateOrderNumber,
  normalizeCartItems,
  normalizePhone,
  validateCheckoutForm,
} from '../utils/checkout';
import type { CatalogProduct } from '@aquapure/shared';

describe('checkout utilities', () => {
  it('normalizes phone numbers by stripping spaces and dashes', () => {
    expect(normalizePhone('+91 98765-43210')).toBe('+919876543210');
  });

  it('validates required delivery fields and formats', () => {
    const emptyErrors = validateCheckoutForm({
      name: '',
      phone: '',
      line1: '',
      city: '',
      state: '',
      pincode: '',
      notes: '',
    });
    expect(emptyErrors.name).toBe('Full name is required.');
    expect(emptyErrors.phone).toBe('Phone number is required.');
    expect(emptyErrors.line1).toBe('Delivery address is required.');
    expect(emptyErrors.city).toBe('City is required.');
    expect(emptyErrors.state).toBe('State is required.');
    expect(emptyErrors.pincode).toBe('PIN code is required.');

    const formatErrors = validateCheckoutForm({
      name: 'Aarav',
      phone: '12345',
      line1: '12 MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '5600',
      notes: '',
    });
    expect(formatErrors.phone).toBe('Enter a valid 10-digit phone number.');
    expect(formatErrors.pincode).toBe('Enter a valid 6-digit PIN code.');

    const validErrors = validateCheckoutForm({
      name: 'Aarav Sharma',
      phone: '9876543210',
      line1: '12 MG Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      notes: 'Ring doorbell',
    });
    expect(validErrors).toEqual({});
  });

  it('calculates order totals accurately', () => {
    const totals = calculateOrderTotals([
      { unitPrice: 12999, qty: 2 },
      { unitPrice: 499, qty: 1 },
    ]);
    expect(totals).toEqual({
      totalQuantity: 3,
      subtotal: 26497,
      deliveryFee: 0,
      totalAmount: 26497,
    });
  });

  it('generates formatted AquaPure order numbers', () => {
    const orderNum = generateOrderNumber(new Date('2026-12-17T00:00:00Z'));
    expect(orderNum).toMatch(/^AQP-20261217-[A-Z0-9]{6}$/);
  });

  it('normalizes and aggregates duplicate productIds in cart', () => {
    const makeProd = (id: string): CatalogProduct => ({
      id,
      name: `Product ${id}`,
      brand: 'AquaPure',
      category: 'RO',
      description: '',
      price: 1000,
      imageUrl: '',
      features: [],
      technology: 'RO',
      storageCapacity: '8L',
      warranty: '1 Year',
      stock: 10,
      isActive: true,
    });

    const normalized = normalizeCartItems([
      { product: makeProd('p1'), quantity: 2 },
      { product: makeProd('p1'), quantity: 3 },
      { product: makeProd('p2'), quantity: 1 },
    ]);

    expect(normalized).toEqual([
      { productId: 'p1', productName: 'Product p1', quantity: 5 },
      { productId: 'p2', productName: 'Product p2', quantity: 1 },
    ]);

    expect(() =>
      normalizeCartItems([{ product: makeProd(''), quantity: 1 }])
    ).toThrow('Invalid product ID in cart.');

    expect(() =>
      normalizeCartItems([{ product: makeProd('p1'), quantity: 0 }])
    ).toThrow('Invalid quantity');

    expect(() =>
      normalizeCartItems([
        { product: makeProd('p1'), quantity: 1 },
        { product: makeProd('p2'), quantity: 1 },
        { product: makeProd('p3'), quantity: 1 },
        { product: makeProd('p4'), quantity: 1 },
        { product: makeProd('p5'), quantity: 1 },
      ])
    ).toThrow('A single order can contain at most 4 distinct products.');
  });
});
