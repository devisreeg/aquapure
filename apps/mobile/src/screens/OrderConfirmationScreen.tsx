import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '../components/PrimaryButton';
import type { AppStackParamList } from '../navigation/types';
import { colors, radii, spacing } from '../theme/tokens';
import { formatPriceINR } from '../utils/catalog';

type Props = NativeStackScreenProps<AppStackParamList, 'OrderConfirmation'>;

export function OrderConfirmationScreen({ navigation, route }: Props) {
  const { order } = route.params;
  const { address } = order.customerSnapshot;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.navyDeep, colors.navyMid]}
          style={styles.heroCard}
        >
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={36} color={colors.white} />
          </View>
          <Text style={styles.heroTitle}>Order Confirmed!</Text>
          <Text style={styles.heroSubtitle}>
            Thank you for choosing AquaPure. Your order has been placed.
          </Text>
          <View style={styles.orderNumberPill}>
            <Text style={styles.orderNumberLabel}>Order #{order.orderNumber}</Text>
          </View>
        </LinearGradient>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order Details</Text>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Order Status</Text>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>{order.status.toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Payment Status</Text>
            <Text style={styles.metaValue}>
              {order.paymentStatus.toUpperCase()} (Pay on Delivery)
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Deliver To</Text>
            <Text style={styles.metaValueRight}>
              {order.customerSnapshot.name} • {order.customerSnapshot.phone}
              {'\n'}
              {address.line1}, {address.city}, {address.state} - {address.pincode}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Items Ordered</Text>
          {order.items.map((item) => (
            <View key={item.productId} style={styles.itemRow}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.qty} × {item.name}
              </Text>
              <Text style={styles.itemPrice}>{formatPriceINR(item.subtotal)}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>
              {formatPriceINR(order.totalAmount)}
            </Text>
          </View>
        </View>

        <PrimaryButton
          title="View Order History"
          onPress={() => navigation.replace('OrderHistory')}
          style={styles.primaryAction}
        />

        <Pressable
          onPress={() => navigation.navigate('Catalog')}
          accessibilityRole="button"
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>Continue Shopping</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.skyTint,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing.xl,
  },
  heroCard: {
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  checkCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.aquaPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    marginTop: spacing.md,
    fontSize: 24,
    fontWeight: '800',
    color: colors.white,
  },
  heroSubtitle: {
    marginTop: 6,
    fontSize: 13,
    color: colors.skySoft,
    textAlign: 'center',
  },
  orderNumberPill: {
    marginTop: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: radii.full,
    paddingHorizontal: spacing.base,
    paddingVertical: 6,
  },
  orderNumberLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navyDeep,
    marginBottom: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  metaLabel: {
    fontSize: 13,
    color: colors.slate500,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.navyDeep,
  },
  metaValueRight: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    lineHeight: 18,
    color: colors.navyDeep,
  },
  statusPill: {
    backgroundColor: '#FEF3C7',
    borderRadius: radii.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  itemName: {
    flex: 1,
    fontSize: 13,
    color: colors.slate700,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.navyDeep,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.aquaDark,
  },
  primaryAction: {
    marginTop: spacing.xs,
  },
  secondaryButton: {
    marginTop: spacing.md,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.navyDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navyDeep,
  },
});
