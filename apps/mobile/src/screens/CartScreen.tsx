import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BottomNavBar } from '../components/BottomNavBar';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProductImage } from '../components/ProductImage';
import { useCart } from '../context/CartContext';
import type { AppStackParamList } from '../navigation/types';
import { colors, radii, spacing } from '../theme/tokens';
import { formatPriceINR } from '../utils/catalog';

type Props = NativeStackScreenProps<AppStackParamList, 'Cart'>;

export function CartScreen({ navigation }: Props) {
  const {
    items,
    totalQuantity,
    subtotal,
    incrementQuantity,
    decrementQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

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

        <Text style={styles.topBarTitle}>Shopping Cart</Text>

        {items.length > 0 ? (
          <Pressable
            onPress={clearCart}
            accessibilityRole="button"
            accessibilityLabel="Clear cart"
            style={styles.clearButton}
          >
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        ) : (
          <View style={styles.navIconButton} />
        )}
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.product.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const atMaxStock = item.quantity >= item.product.stock;
          return (
            <View style={styles.cartCard}>
              <ProductImage
                productId={item.product.id}
                imageUrl={item.product.imageUrl}
                category={item.product.category}
                size="thumb"
              />

              <View style={styles.itemInfo}>
                <View style={styles.itemHeader}>
                  <Text style={styles.brand} numberOfLines={1}>
                    {item.product.brand}
                  </Text>
                  <Pressable
                    onPress={() => removeFromCart(item.product.id)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.product.name}`}
                    style={styles.removeButton}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.errorText} />
                  </Pressable>
                </View>

                <Text style={styles.name} numberOfLines={2}>
                  {item.product.name}
                </Text>

                <Text style={styles.unitPrice}>
                  {formatPriceINR(item.product.price)} each
                </Text>

                <View style={styles.itemFooter}>
                  <View style={styles.qtyControl}>
                    <Pressable
                      onPress={() => decrementQuantity(item.product.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Decrease quantity of ${item.product.name}`}
                      style={styles.qtyButton}
                    >
                      <Ionicons name="remove" size={16} color={colors.navyDeep} />
                    </Pressable>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                    <Pressable
                      onPress={() => incrementQuantity(item.product.id)}
                      disabled={atMaxStock}
                      accessibilityRole="button"
                      accessibilityLabel={`Increase quantity of ${item.product.name}`}
                      style={[styles.qtyButton, atMaxStock && styles.qtyButtonDisabled]}
                    >
                      <Ionicons name="add" size={16} color={colors.navyDeep} />
                    </Pressable>
                  </View>

                  <Text style={styles.lineTotal}>
                    {formatPriceINR(item.product.price * item.quantity)}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="cart-outline" size={44} color={colors.aquaDark} />
            </View>
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptySubtitle}>
              Explore AquaPure water purifiers and accessories to add items to your cart.
            </Text>
            <Pressable
              onPress={() => navigation.navigate('Catalog')}
              accessibilityRole="button"
              style={styles.browseButton}
            >
              <Text style={styles.browseButtonText}>Browse Catalog</Text>
            </Pressable>
          </View>
        }
      />

      {items.length > 0 ? (
        <View style={styles.summaryBar}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Items</Text>
            <Text style={styles.summaryValue} testID="cart-total-quantity">
              {totalQuantity}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.subtotalLabel}>Subtotal</Text>
            <Text style={styles.subtotalValue} testID="cart-subtotal">
              {formatPriceINR(subtotal)}
            </Text>
          </View>
          <PrimaryButton
            title="Proceed to Checkout"
            onPress={() => navigation.navigate('Checkout')}
            style={styles.checkoutButton}
          />
        </View>
      ) : null}
      <BottomNavBar activeTab="Cart" />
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
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  clearButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.errorText,
  },
  listContent: {
    padding: spacing.base,
    flexGrow: 1,
  },
  cartCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    gap: spacing.md,
  },
  itemInfo: {
    flex: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: colors.aquaDark,
  },
  removeButton: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  unitPrice: {
    marginTop: 2,
    fontSize: 12,
    color: colors.slate500,
  },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radii.sm,
    backgroundColor: colors.skyTint,
  },
  qtyButton: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyButtonDisabled: {
    opacity: 0.35,
  },
  qtyText: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  lineTotal: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.navyDeep,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyIconCircle: {
    width: 84,
    height: 84,
    borderRadius: radii.full,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    marginTop: spacing.base,
    fontSize: 18,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  emptySubtitle: {
    marginTop: spacing.xs,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate500,
    textAlign: 'center',
  },
  browseButton: {
    marginTop: spacing.lg,
    minHeight: 46,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.navyDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  browseButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  summaryBar: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.base,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.slate500,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  subtotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  subtotalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.aquaDark,
  },
  checkoutButton: {
    marginTop: spacing.sm,
  },
});
