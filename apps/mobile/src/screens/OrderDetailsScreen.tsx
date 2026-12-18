import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { Order } from '@aquapure/shared';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import type { AppStackParamList } from '../navigation/types';
import { subscribeToOrderById } from '../services/orderService';
import { colors, radii, spacing } from '../theme/tokens';
import { formatPriceINR } from '../utils/catalog';
import {
  formatEstimatedDelivery,
  formatOrderStatusLabel,
  getOrderTrackingTimeline,
  STATUS_BADGE_STYLES,
} from '../utils/orderTracking';

type Props = NativeStackScreenProps<AppStackParamList, 'OrderDetails'>;

export function OrderDetailsScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const { orderId, initialOrder } = route.params;
  const authorizedInitialOrder =
    initialOrder && (!user?.uid || initialOrder.userId === user.uid)
      ? initialOrder
      : null;

  const [order, setOrder] = useState<Order | null>(authorizedInitialOrder);
  const [loading, setLoading] = useState(!authorizedInitialOrder);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToOrderById(
      orderId,
      (nextOrder) => {
        setOrder(nextOrder);
        setLoading(false);
        setError(null);
      },
      (msg) => {
        setOrder(null);
        setError(msg);
        setLoading(false);
      },
      user?.uid
    );
    return unsubscribe;
  }, [orderId, user?.uid]);

  const timeline = order ? getOrderTrackingTimeline(order.status) : null;
  const estimatedDeliveryLabel = order
    ? formatEstimatedDelivery(order.estimatedDelivery)
    : null;
  const badge = order
    ? STATUS_BADGE_STYLES[order.status] ?? STATUS_BADGE_STYLES.pending
    : STATUS_BADGE_STYLES.pending;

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
        <Text style={styles.topBarTitle}>Order Tracking</Text>
        <View style={styles.navIconButton} />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.aquaPrimary} />
          <Text style={styles.stateTitle}>Loading order details...</Text>
        </View>
      ) : !order ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={44} color={colors.errorText} />
          <Text style={styles.stateTitle}>Order not found</Text>
          {error ? <Text style={styles.stateSubtitle}>{error}</Text> : null}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {error ? <StatusBanner type="error" message={error} /> : null}

          <View style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.flex}>
                <Text style={styles.orderNumber}>{order.orderNumber}</Text>
                <Text style={styles.orderIdText}>ID: {order.id}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.statusText, { color: badge.text }]}>
                  {formatOrderStatusLabel(order.status)}
                </Text>
              </View>
            </View>
            <Text style={styles.dateText}>
              Placed on{' '}
              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
            {estimatedDeliveryLabel ? (
              <View style={styles.estimatedDeliveryRow}>
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color={colors.aquaDark}
                />
                <Text style={styles.estimatedDeliveryText}>
                  Estimated Delivery: {estimatedDeliveryLabel}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Order Status</Text>

            {timeline?.isCancelled ? (
              <View style={styles.cancelledBanner}>
                <Ionicons name="close-circle" size={22} color={colors.errorText} />
                <View style={styles.flex}>
                  <Text style={styles.cancelledTitle}>Order Cancelled</Text>
                  <Text style={styles.cancelledSubtitle}>
                    This order has been cancelled.
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.timeline}>
                {timeline?.steps.map((step, index) => {
                  const isLast = index === timeline.steps.length - 1;
                  return (
                    <View key={step.key} style={styles.timelineRow}>
                      <View style={styles.timelineIndicatorCol}>
                        <View
                          style={[
                            styles.dot,
                            step.completed ? styles.dotActive : styles.dotInactive,
                            step.current && styles.dotCurrent,
                          ]}
                        >
                          {step.completed ? (
                            <Ionicons name="checkmark" size={12} color={colors.white} />
                          ) : null}
                        </View>
                        {!isLast ? (
                          <View
                            style={[
                              styles.connector,
                              step.completed
                                ? styles.connectorActive
                                : styles.connectorInactive,
                            ]}
                          />
                        ) : null}
                      </View>
                      <View style={styles.timelineContent}>
                        <Text
                          style={[
                            styles.stepLabel,
                            step.completed
                              ? styles.stepLabelActive
                              : styles.stepLabelInactive,
                          ]}
                        >
                          {step.label}
                        </Text>
                        {step.current ? (
                          <Text style={styles.currentTag}>Current Stage</Text>
                        ) : step.completed ? (
                          <Text style={styles.completedTag}>Completed</Text>
                        ) : (
                          <Text style={styles.pendingTag}>Pending</Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Items</Text>
            {order.items.map((item) => (
              <View key={item.productId} style={styles.itemRow}>
                <View style={styles.flex}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemMeta}>
                    {item.qty} × {formatPriceINR(item.unitPrice)}
                  </Text>
                </View>
                <Text style={styles.itemPrice}>{formatPriceINR(item.subtotal)}</Text>
              </View>
            ))}

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>{formatPriceINR(order.totalAmount)}</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Payment &amp; Delivery</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Payment Method</Text>
              <Text style={styles.infoValue}>
                {order.paymentMethod.replace(/_/g, ' ').toUpperCase()} (
                {order.paymentStatus.toUpperCase()})
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Deliver To</Text>
              <Text style={styles.infoValueRight}>
                {order.customerSnapshot.name} • {order.customerSnapshot.phone}
                {'\n'}
                {order.customerSnapshot.address.line1},{' '}
                {order.customerSnapshot.address.city},{' '}
                {order.customerSnapshot.address.state} -{' '}
                {order.customerSnapshot.address.pincode}
              </Text>
            </View>
            {order.courierName ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Courier Partner</Text>
                <Text style={styles.infoValue}>{order.courierName}</Text>
              </View>
            ) : null}
            {order.trackingNumber ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Tracking Number</Text>
                <Text style={styles.infoValue}>{order.trackingNumber}</Text>
              </View>
            ) : null}
            {order.notes ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Notes</Text>
                <Text style={styles.infoValueRight}>{order.notes}</Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.skyTint },
  flex: { flex: 1 },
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
  scrollContent: { padding: spacing.base, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  orderNumber: { fontSize: 16, fontWeight: '800', color: colors.navyDeep },
  orderIdText: { marginTop: 2, fontSize: 11, color: colors.slate400 },
  dateText: { marginTop: spacing.xs, fontSize: 12, color: colors.slate500 },
  estimatedDeliveryRow: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.skyTint,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  estimatedDeliveryText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  statusBadge: { borderRadius: radii.full, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.navyDeep, marginBottom: spacing.md },
  cancelledBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.errorBg,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  cancelledTitle: { fontSize: 14, fontWeight: '700', color: colors.errorText },
  cancelledSubtitle: { marginTop: 2, fontSize: 12, color: colors.errorText },
  timeline: { paddingLeft: 4 },
  timelineRow: { flexDirection: 'row', minHeight: 46 },
  timelineIndicatorCol: { alignItems: 'center', width: 28, marginRight: spacing.sm },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: { backgroundColor: colors.aquaDark },
  dotInactive: { backgroundColor: colors.slate200 },
  dotCurrent: { borderWidth: 3, borderColor: colors.skySoft },
  connector: { width: 2, flex: 1, marginVertical: 2 },
  connectorActive: { backgroundColor: colors.aquaPrimary },
  connectorInactive: { backgroundColor: colors.slate200 },
  timelineContent: { flex: 1, paddingBottom: spacing.md },
  stepLabel: { fontSize: 14, fontWeight: '600' },
  stepLabelActive: { color: colors.navyDeep },
  stepLabelInactive: { color: colors.slate400 },
  currentTag: { marginTop: 2, fontSize: 11, fontWeight: '700', color: colors.aquaDark },
  completedTag: { marginTop: 2, fontSize: 11, fontWeight: '600', color: colors.successText },
  pendingTag: { marginTop: 2, fontSize: 11, fontWeight: '500', color: colors.slate400 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm, gap: spacing.sm },
  itemName: { fontSize: 14, fontWeight: '600', color: colors.navyDeep },
  itemMeta: { fontSize: 12, color: colors.slate500 },
  itemPrice: { fontSize: 14, fontWeight: '700', color: colors.navyDeep },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.navyDeep },
  totalValue: { fontSize: 17, fontWeight: '800', color: colors.aquaDark },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm, gap: spacing.md },
  infoLabel: { fontSize: 13, color: colors.slate500 },
  infoValue: { fontSize: 13, fontWeight: '600', color: colors.navyDeep },
  infoValueRight: { flex: 1, textAlign: 'right', fontSize: 13, lineHeight: 18, color: colors.navyDeep },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  stateTitle: { marginTop: spacing.md, fontSize: 16, fontWeight: '700', color: colors.navyDeep },
  stateSubtitle: { marginTop: spacing.xs, fontSize: 13, color: colors.slate500, textAlign: 'center' },
});
