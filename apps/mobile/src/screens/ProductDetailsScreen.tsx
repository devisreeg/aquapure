import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProductImage } from '../components/ProductImage';
import { StatusBanner } from '../components/StatusBanner';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import type { AppStackParamList } from '../navigation/types';
import { colors, radii, spacing } from '../theme/tokens';
import {
  formatPriceINR,
  getAvailabilityInfo,
  getDiscountPercentage,
} from '../utils/catalog';
import { shareProduct } from '../utils/share';

type Props = NativeStackScreenProps<AppStackParamList, 'ProductDetails'>;

export function ProductDetailsScreen({ navigation, route }: Props) {
  const { product } = route.params;
  const { addToCart, totalQuantity } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const wishlisted = isWishlisted(product.id);

  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const availability = getAvailabilityInfo(product.stock);
  const discountPercent = getDiscountPercentage(product.price, product.originalPrice);

  const specItems = [
    product.technology ? { label: 'Technology', value: product.technology } : null,
    product.storageCapacity
      ? { label: 'Storage Capacity', value: product.storageCapacity }
      : null,
    product.warranty ? { label: 'Warranty', value: product.warranty } : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

  function handleAddToCart() {
    const result = addToCart(product, quantity);
    setFeedback({
      type: result.added ? 'success' : 'error',
      message: result.message,
    });
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.navIconButton}
        >
          <Ionicons name="arrow-back" size={22} color={colors.navyDeep} />
        </Pressable>

        <Text style={styles.topBarTitle} numberOfLines={1}>
          Product Details
        </Text>

        <View style={styles.topActions}>
          <Pressable
            onPress={() => void toggleWishlist(product)}
            accessibilityRole="button"
            accessibilityLabel={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            style={styles.navIconButton}
          >
            <Ionicons
              name={wishlisted ? 'heart' : 'heart-outline'}
              size={21}
              color={wishlisted ? colors.errorText : colors.navyDeep}
            />
          </Pressable>
          <Pressable
            onPress={() => void shareProduct(product)}
            accessibilityRole="button"
            accessibilityLabel="Share product"
            style={styles.navIconButton}
          >
            <Ionicons name="share-social-outline" size={21} color={colors.navyDeep} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Cart')}
            accessibilityRole="button"
            accessibilityLabel={`Shopping Cart, ${totalQuantity} items`}
            style={styles.navIconButton}
          >
            <Ionicons name="cart-outline" size={22} color={colors.navyDeep} />
            {totalQuantity > 0 ? (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>
                  {totalQuantity > 99 ? '99+' : totalQuantity}
                </Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ProductImage
          productId={product.id}
          imageUrl={product.imageUrl}
          category={product.category}
          size="hero"
        />

        <View style={styles.detailsCard}>
          <View style={styles.metaRow}>
            <Text style={styles.brand}>{product.brand}</Text>
            <View style={styles.categoryPill}>
              <Text style={styles.categoryText}>{product.category}</Text>
            </View>
          </View>

          <Text style={styles.name}>{product.name}</Text>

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

          <View style={styles.availabilityRow}>
            <Ionicons
              name={availability.inStock ? 'checkmark-circle' : 'close-circle'}
              size={16}
              color={availability.inStock ? colors.successText : colors.errorText}
            />
            <Text
              style={[
                styles.availabilityText,
                !availability.inStock && styles.outOfStockText,
              ]}
            >
              {availability.inStock
                ? `${availability.label} (${product.stock} units available)`
                : 'Currently Out of Stock'}
            </Text>
          </View>

          {feedback ? (
            <View style={styles.feedbackWrap}>
              <StatusBanner type={feedback.type} message={feedback.message} />
            </View>
          ) : null}

          {product.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Overview</Text>
              <Text style={styles.description}>{product.description}</Text>
            </View>
          ) : null}

          {specItems.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Specifications</Text>
              <View style={styles.specsGrid}>
                {specItems.map((spec) => (
                  <View key={spec.label} style={styles.specBox}>
                    <Text style={styles.specLabel}>{spec.label}</Text>
                    <Text style={styles.specValue}>{spec.value}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {product.features.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Key Features</Text>
              {product.features.map((feature, index) => (
                <View key={`${feature}-${index}`} style={styles.featureRow}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={17}
                    color={colors.aquaDark}
                  />
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.qtyControl}>
          <Pressable
            onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={!availability.inStock || quantity <= 1}
            accessibilityRole="button"
            accessibilityLabel="Decrease quantity"
            style={[
              styles.qtyButton,
              (!availability.inStock || quantity <= 1) && styles.qtyButtonDisabled,
            ]}
          >
            <Ionicons name="remove" size={18} color={colors.navyDeep} />
          </Pressable>
          <Text style={styles.qtyValue} testID="details-quantity">
            {availability.inStock ? quantity : 0}
          </Text>
          <Pressable
            onPress={() => setQuantity((q) => Math.min(product.stock, q + 1))}
            disabled={!availability.inStock || quantity >= product.stock}
            accessibilityRole="button"
            accessibilityLabel="Increase quantity"
            style={[
              styles.qtyButton,
              (!availability.inStock || quantity >= product.stock) &&
                styles.qtyButtonDisabled,
            ]}
          >
            <Ionicons name="add" size={18} color={colors.navyDeep} />
          </Pressable>
        </View>

        <PrimaryButton
          title={availability.inStock ? 'Add to Cart' : 'Out of Stock'}
          onPress={handleAddToCart}
          disabled={!availability.inStock}
          style={styles.addButton}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.skyTint,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
  },
  navIconButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.full,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navyDeep,
    flex: 1,
    marginHorizontal: spacing.xs,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.aquaPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.white,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing.xl,
  },
  detailsCard: {
    marginTop: spacing.base,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.aquaDark,
  },
  categoryPill: {
    backgroundColor: colors.skySoft,
    borderRadius: radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.navyMid,
  },
  name: {
    marginTop: spacing.sm,
    fontSize: 21,
    fontWeight: '700',
    color: colors.navyDeep,
    lineHeight: 27,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  price: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.navyDeep,
  },
  originalPrice: {
    fontSize: 15,
    color: colors.slate400,
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: colors.skySoft,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  discountText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.aquaDark,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  availabilityText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.successText,
  },
  outOfStockText: {
    color: colors.errorText,
  },
  feedbackWrap: {
    marginTop: spacing.md,
  },
  section: {
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    paddingTop: spacing.base,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.slate700,
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  specBox: {
    minWidth: '47%',
    flexGrow: 1,
    backgroundColor: colors.skyTint,
    borderRadius: radii.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  specLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.slate500,
  },
  specValue: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate700,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radii.md,
    backgroundColor: colors.skyTint,
    paddingHorizontal: 4,
  },
  qtyButton: {
    minWidth: 40,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyButtonDisabled: {
    opacity: 0.35,
  },
  qtyValue: {
    minWidth: 28,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  addButton: {
    flex: 1,
  },
});
