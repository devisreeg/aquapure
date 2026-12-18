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
import { useAuth } from '../context/AuthContext';
import { BottomNavBar } from '../components/BottomNavBar';
import { useOrders } from '../hooks/useOrders';
import type { AppStackParamList } from '../navigation/types';
import { colors, radii, spacing } from '../theme/tokens';
import { formatPriceINR } from '../utils/catalog';
import { formatOrderStatusLabel, STATUS_BADGE_STYLES } from '../utils/orderTracking';

type Props = NativeStackScreenProps<AppStackParamList, 'OrderHistory'>;

export function OrderHistoryScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { orders, loading, error, retry } = useOrders(user?.uid);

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
        <Text style={styles.topBarTitle}>My Orders</Text>
        <View style={styles.navIconButton} />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.aquaPrimary} />
          <Text style={styles.stateTitle}>Loading your orders...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.errorText} />
          <Text style={styles.stateTitle}>Unable to load orders</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <Pressable
            onPress={retry}
            accessibilityRole="button"
            style={styles.actionButton}
          >
            <Text style={styles.actionButtonText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const badge = STATUS_BADGE_STYLES[item.status] ?? STATUS_BADGE_STYLES.pending;
            const dateLabel = new Date(item.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <Pressable
                onPress={() =>
                  navigation.navigate('OrderDetails', {
                    orderId: item.id,
                    initialOrder: item,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`Track order ${item.orderNumber}`}
                style={styles.orderCard}
              >
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.orderNumber}>{item.orderNumber}</Text>
                    <Text style={styles.orderDate}>{dateLabel}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.statusText, { color: badge.text }]}>
                      {formatOrderStatusLabel(item.status)}
                    </Text>
                  </View>
                </View>

                <View style={styles.itemsList}>
                  {item.items.map((line) => (
                    <Text
                      key={`${item.id}-${line.productId}`}
                      style={styles.itemLine}
                      numberOfLines={1}
                    >
                      {line.qty} × {line.name}
                    </Text>
                  ))}
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.paymentText}>
                    Tap to track • {formatPriceINR(item.totalAmount)}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.aquaDark} />
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Ionicons name="receipt-outline" size={46} color={colors.aquaDark} />
              <Text style={styles.stateTitle}>No orders yet</Text>
              <Text style={styles.stateSubtitle}>
                Orders you place will appear here with real-time status updates.
              </Text>
              <Pressable
                onPress={() => navigation.navigate('Catalog')}
                accessibilityRole="button"
                style={styles.actionButton}
              >
                <Text style={styles.actionButtonText}>Browse Catalog</Text>
              </Pressable>
            </View>
          }
        />
      )}
      <BottomNavBar activeTab="OrderHistory" />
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
  listContent: {
    padding: spacing.base,
    flexGrow: 1,
  },
  orderCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.base,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  orderNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  orderDate: {
    marginTop: 2,
    fontSize: 12,
    color: colors.slate500,
  },
  statusBadge: {
    borderRadius: radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  itemsList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.slate100,
    paddingVertical: spacing.sm,
    gap: 4,
  },
  itemLine: {
    fontSize: 13,
    color: colors.slate700,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  paymentText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.slate500,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.navyDeep,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  stateTitle: {
    marginTop: spacing.md,
    fontSize: 17,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  stateSubtitle: {
    marginTop: spacing.xs,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate500,
    textAlign: 'center',
  },
  actionButton: {
    marginTop: spacing.lg,
    minHeight: 46,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.navyDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
});
