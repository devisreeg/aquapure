import { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { CatalogProduct } from '@aquapure/shared';
import { ProductImage } from '../components/ProductImage';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useProducts } from '../hooks/useProducts';
import type { AppStackParamList } from '../navigation/types';
import { colors, radii, spacing } from '../theme/tokens';
import { formatPriceINR, getAvailabilityInfo } from '../utils/catalog';

type Props = NativeStackScreenProps<AppStackParamList, 'Wishlist'>;

export function WishlistScreen({ navigation }: Props) {
  const { items, loading, error, removeFromWishlist } = useWishlist();
  const { products } = useProducts();
  const { addToCart } = useCart();

  const liveProductsById = useMemo(() => {
    const map = new Map<string, CatalogProduct>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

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
        <Text style={styles.topBarTitle}>Wishlist</Text>
        <View style={styles.navIconButton} />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.aquaPrimary} />
          <Text style={styles.stateTitle}>Loading wishlist...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.errorText} />
          <Text style={styles.stateTitle}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.productId}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const liveProduct = liveProductsById.get(item.productId);
            const isAvailable = liveProduct
              ? liveProduct.isActive && liveProduct.stock > 0
              : item.isActive && item.stock > 0;
            const displayPrice = liveProduct?.price ?? item.price;
            const availability = liveProduct
              ? getAvailabilityInfo(liveProduct.stock)
              : item.isActive
                ? getAvailabilityInfo(item.stock)
                : { label: 'Unavailable', inStock: false, lowStock: false };

            const cartProduct: CatalogProduct = liveProduct ?? {
              id: item.productId,
              name: item.name,
              brand: item.brand,
              category: item.category,
              description: '',
              price: item.price,
              originalPrice: item.originalPrice ?? null,
              imageUrl: item.imageUrl,
              features: [],
              technology: item.category,
              storageCapacity: '',
              warranty: '',
              stock: item.stock,
              isActive: item.isActive,
            };

            return (
              <View style={styles.card}>
                <ProductImage
                  productId={item.productId}
                  imageUrl={liveProduct?.imageUrl ?? item.imageUrl}
                  category={item.category}
                  size="thumb"
                />
                <View style={styles.info}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.brand}>{item.brand}</Text>
                    <Pressable
                      onPress={() => void removeFromWishlist(item.productId)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.name} from wishlist`}
                      style={styles.removeBtn}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.errorText} />
                    </Pressable>
                  </View>
                  <Text style={styles.name} numberOfLines={2}>
                    {liveProduct?.name ?? item.name}
                  </Text>
                  <View style={styles.rowBetween}>
                    <Text style={styles.price}>{formatPriceINR(displayPrice)}</Text>
                    <Text
                      style={[
                        styles.stockLabel,
                        !isAvailable && styles.unavailableLabel,
                      ]}
                    >
                      {availability.label}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      if (isAvailable) {
                        addToCart(cartProduct, 1);
                      }
                    }}
                    disabled={!isAvailable}
                    accessibilityRole="button"
                    style={[
                      styles.addCartBtn,
                      !isAvailable && styles.addCartBtnDisabled,
                    ]}
                  >
                    <Text style={styles.addCartText}>
                      {isAvailable ? 'Add to Cart' : 'Currently Unavailable'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Ionicons name="heart-outline" size={46} color={colors.aquaDark} />
              <Text style={styles.stateTitle}>Your wishlist is empty</Text>
              <Text style={styles.stateSubtitle}>
                Tap the heart icon on any purifier to save it here.
              </Text>
              <Pressable
                onPress={() => navigation.navigate('Catalog')}
                style={styles.browseBtn}
              >
                <Text style={styles.browseBtnText}>Browse Catalog</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.skyTint },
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
  navIconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  topBarTitle: { fontSize: 16, fontWeight: '700', color: colors.navyDeep },
  listContent: { padding: spacing.base, flexGrow: 1 },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    gap: spacing.md,
  },
  info: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', color: colors.aquaDark },
  removeBtn: { minWidth: 34, minHeight: 34, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 14, fontWeight: '700', color: colors.navyDeep, marginTop: 2 },
  price: { fontSize: 15, fontWeight: '800', color: colors.navyDeep, marginTop: 6 },
  stockLabel: { fontSize: 11, fontWeight: '700', color: colors.successText, marginTop: 6 },
  unavailableLabel: { color: colors.errorText },
  addCartBtn: {
    marginTop: spacing.sm,
    minHeight: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.navyDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCartBtnDisabled: { backgroundColor: colors.slate300 },
  addCartText: { fontSize: 13, fontWeight: '700', color: colors.white },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  stateTitle: { marginTop: spacing.md, fontSize: 16, fontWeight: '700', color: colors.navyDeep },
  stateSubtitle: { marginTop: spacing.xs, fontSize: 13, color: colors.slate500, textAlign: 'center' },
  browseBtn: {
    marginTop: spacing.lg,
    minHeight: 46,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.navyDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  browseBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
