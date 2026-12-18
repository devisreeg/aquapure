import type { CatalogProduct, CategoryFilterKey } from '@aquapure/shared';

export function formatPriceINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getDiscountPercentage(
  price: number,
  originalPrice?: number | null
): number | null {
  if (!originalPrice || originalPrice <= price || originalPrice <= 0) {
    return null;
  }
  const percent = Math.round(((originalPrice - price) / originalPrice) * 100);
  return percent > 0 ? percent : null;
}

export function getAvailabilityInfo(stock: number): {
  label: string;
  inStock: boolean;
  lowStock: boolean;
} {
  if (stock <= 0) {
    return { label: 'Out of Stock', inStock: false, lowStock: false };
  }
  if (stock <= 5) {
    return { label: `Only ${stock} left`, inStock: true, lowStock: true };
  }
  return { label: 'In Stock', inStock: true, lowStock: false };
}

export function filterProducts(
  products: CatalogProduct[],
  category: CategoryFilterKey,
  searchQuery: string
): CatalogProduct[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return products.filter((product) => {
    if (!product.isActive) return false;

    if (category !== 'ALL' && product.category !== category) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const nameMatch = product.name.toLowerCase().includes(normalizedQuery);
    const brandMatch = product.brand.toLowerCase().includes(normalizedQuery);
    const categoryMatch = product.category.toLowerCase().includes(normalizedQuery);

    return nameMatch || brandMatch || categoryMatch;
  });
}
