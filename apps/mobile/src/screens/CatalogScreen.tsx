import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { CategoryFilterKey } from '@aquapure/shared';
import { CategoryFilterBar } from '../components/CategoryFilterBar';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../hooks/useProducts';
import type { AppStackParamList } from '../navigation/types';
import { colors, radii, spacing } from '../theme/tokens';
import { filterProducts } from '../utils/catalog';

type Props = NativeStackScreenProps<AppStackParamList, 'Catalog'>;

export function CatalogScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { totalQuantity } = useCart();
  const { products, loading, error, retry } = useProducts();

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const displayName = user?.name || user?.displayName || 'Customer';

  const filteredProducts = useMemo(
    () => filterProducts(products, selectedCategory, searchQuery),
    [products, selectedCategory, searchQuery]
  );

  const hasActiveFilters = selectedCategory !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <LinearGradient
        colors={[colors.navyDeep, colors.navyMid]}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View style={styles.brandRow}>
            <View style={styles.logoSmall}>
              <Ionicons name="water" size={20} color={colors.white} />
            </View>
            <View style={styles.brandTextWrap}>
              <Text style={styles.brandTitle} numberOfLines={1}>
                AquaPure
              </Text>
              <Text
                style={styles.greeting}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                Hi, {displayName}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => navigation.navigate('OrderHistory')}
              accessibilityRole="button"
              accessibilityLabel="My Orders"
              style={({ pressed }) => [
                styles.iconActionButton,
                pressed && styles.iconActionPressed,
              ]}
            >
              <Ionicons name="receipt-outline" size={20} color={colors.white} />
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Cart')}
              accessibilityRole="button"
              accessibilityLabel={`Shopping Cart, ${totalQuantity} items`}
              style={({ pressed }) => [
                styles.iconActionButton,
                pressed && styles.iconActionPressed,
              ]}
            >
              <Ionicons name="cart-outline" size={20} color={colors.white} />
              {totalQuantity > 0 ? (
                <View style={styles.cartBadge} testID="cart-badge">
                  <Text style={styles.cartBadgeText}>
                    {totalQuantity > 99 ? '99+' : totalQuantity}
                  </Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Account')}
              accessibilityRole="button"
              accessibilityLabel="My Account"
              style={({ pressed }) => [
                styles.iconActionButton,
                pressed && styles.iconActionPressed,
              ]}
            >
              <Ionicons name="person-outline" size={20} color={colors.white} />
            </Pressable>
          </View>
        </View>

        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={() => setSearchQuery('')}
        />
      </LinearGradient>

      <View style={styles.filterSection}>
        <CategoryFilterBar
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.aquaPrimary} />
          <Text style={styles.stateTitle}>Loading AquaPure catalog...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.errorText} />
          <Text style={styles.stateTitle}>Unable to load products</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <Pressable
            onPress={retry}
            accessibilityRole="button"
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            filteredProducts.length > 0 ? (
              <Text style={styles.resultsCount}>
                Showing {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'product' : 'products'}
              </Text>
            ) : null
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={(product) => navigation.navigate('ProductDetails', { product })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={44} color={colors.slate400} />
              <Text style={styles.stateTitle}>
                {products.length === 0
                  ? 'No products available yet'
                  : 'No matching products found'}
              </Text>
              <Text style={styles.stateSubtitle}>
                {products.length === 0
                  ? 'Active water purifiers and accessories will appear here once added.'
                  : 'Try adjusting your search keywords or selecting another category.'}
              </Text>
              {hasActiveFilters ? (
                <Pressable
                  onPress={() => {
                    setSelectedCategory('ALL');
                    setSearchQuery('');
                  }}
                  accessibilityRole="button"
                  style={styles.retryButton}
                >
                  <Text style={styles.retryText}>Reset Filters</Text>
                </Pressable>
              ) : null}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.skyTint,
  },
  header: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    paddingBottom: spacing.base,
    borderBottomLeftRadius: radii.lg,
    borderBottomRightRadius: radii.lg,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  brandTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  logoSmall: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.2,
    color: colors.white,
  },
  greeting: {
    marginTop: 1,
    fontSize: 12,
    color: colors.skySoft,
    opacity: 0.9,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 0,
  },
  iconActionButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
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
  filterSection: {
    paddingTop: spacing.xs,
  },
  listContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.xl,
  },
  resultsCount: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.slate500,
    marginBottom: spacing.sm,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  stateTitle: {
    marginTop: spacing.md,
    fontSize: 16,
    fontWeight: '700',
    color: colors.navyDeep,
    textAlign: 'center',
  },
  stateSubtitle: {
    marginTop: spacing.xs,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate500,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.base,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.navyDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.white,
  },
});
