import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { CatalogProduct } from '@aquapure/shared';
import { useWishlist } from '../context/WishlistContext';
import { colors, radii, spacing } from '../theme/tokens';
import {
  formatPriceINR,
  getAvailabilityInfo,
  getDiscountPercentage,
} from '../utils/catalog';
import { shareProduct } from '../utils/share';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: CatalogProduct;
  onPress: (product: CatalogProduct) => void;
}

export function ProductCard({ product, onPress }: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const wishlisted = isWishlisted(product.id);
  const discountPercent = getDiscountPercentage(product.price, product.originalPrice);
  const availability = getAvailabilityInfo(product.stock);

  return (
    <Pressable
      onPress={() => onPress(product)}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatPriceINR(product.price)}`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <ProductImage
        productId={product.id}
        imageUrl={product.imageUrl}
        category={product.category}
        size="card"
      />

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.brand} numberOfLines={1}>
            {product.brand}
          </Text>
          <View
            style={[
              styles.stockBadge,
              !availability.inStock
                ? styles.outOfStockBadge
                : availability.lowStock
                  ? styles.lowStockBadge
                  : styles.inStockBadge,
            ]}
          >
            <Text
              style={[
                styles.stockText,
                !availability.inStock
                  ? styles.outOfStockText
                  : availability.lowStock
                    ? styles.lowStockText
                    : styles.inStockText,
              ]}
            >
              {availability.label}
            </Text>
          </View>
        </View>

        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>

        <Text style={styles.description} numberOfLines={2}>
          {product.description}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatPriceINR(product.price)}</Text>
          {product.originalPrice && product.originalPrice > product.price ? (
            <Text style={styles.originalPrice}>
              {formatPriceINR(product.originalPrice)}
            </Text>
          ) : null}
          {discountPercent ? (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>{discountPercent}% OFF</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => void toggleWishlist(product)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={
              wishlisted
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            style={styles.cardActionBtn}
          >
            <Ionicons
              name={wishlisted ? 'heart' : 'heart-outline'}
              size={18}
              color={wishlisted ? colors.errorText : colors.slate500}
            />
          </Pressable>
          <Pressable
            onPress={() => void shareProduct(product)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Share ${product.name}`}
            style={styles.cardActionBtn}
          >
            <Ionicons name="share-social-outline" size={18} color={colors.slate500} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
    gap: spacing.md,
  },
  cardPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.995 }],
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  brand: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.aquaDark,
    flexShrink: 1,
  },
  stockBadge: {
    borderRadius: radii.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  inStockBadge: {
    backgroundColor: colors.successBg,
  },
  lowStockBadge: {
    backgroundColor: '#FEF3C7',
  },
  outOfStockBadge: {
    backgroundColor: colors.errorBg,
  },
  stockText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inStockText: {
    color: colors.successText,
  },
  lowStockText: {
    color: '#B45309',
  },
  outOfStockText: {
    color: colors.errorText,
  },
  name: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: '700',
    color: colors.navyDeep,
    lineHeight: 20,
  },
  description: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 17,
    color: colors.slate500,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.sm,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.navyDeep,
  },
  originalPrice: {
    fontSize: 12,
    color: colors.slate400,
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: colors.skySoft,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  discountText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.aquaDark,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.xs,
    marginTop: 4,
  },
  cardActionBtn: {
    minWidth: 34,
    minHeight: 34,
    borderRadius: radii.full,
    backgroundColor: colors.skyTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
