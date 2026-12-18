import { Share } from 'react-native';
import type { CatalogProduct } from '@aquapure/shared';
import { formatPriceINR } from './catalog';

export async function shareProduct(
  product: Pick<CatalogProduct, 'name' | 'brand' | 'category' | 'price'>
): Promise<boolean> {
  const message = `${product.name} by ${product.brand} (${product.category}) — ${formatPriceINR(product.price)} on AquaPure.`;
  try {
    await Share.share({
      title: product.name,
      message,
    });
    return true;
  } catch {
    return false;
  }
}
