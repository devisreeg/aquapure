import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors, radii, spacing } from '../theme/tokens';

export function CustomerHomeScreen() {
  const { user, logout } = useAuth();

  const displayName = user?.name || user?.displayName || 'Customer';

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
            <Text style={styles.brandTitle}>AquaPure</Text>
          </View>
          <Pressable
            onPress={logout}
            accessibilityRole="button"
            accessibilityLabel="Sign Out"
            style={styles.signOutButton}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.white} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </View>

        <Text style={styles.welcomeLabel}>Welcome,</Text>
        <Text style={styles.customerName}>{displayName}</Text>
        <Text style={styles.customerEmail}>{user?.email}</Text>
      </LinearGradient>

      <View style={styles.body}>
        <View style={styles.statusCard}>
          <View style={styles.badge}>
            <Ionicons name="checkmark-circle" size={16} color={colors.successText} />
            <Text style={styles.badgeText}>Verified Customer Account</Text>
          </View>
          <Text style={styles.cardTitle}>Product Catalog Coming Next</Text>
          <Text style={styles.cardDescription}>
            Your AquaPure customer session is active and persisted securely. Water purifier
            browsing, cart, and order tracking will be enabled in the next phase.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.skyTint,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.base,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoSmall: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.white,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.white,
  },
  welcomeLabel: {
    fontSize: 13,
    color: colors.skySoft,
    opacity: 0.85,
  },
  customerName: {
    marginTop: 2,
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
  },
  customerEmail: {
    marginTop: 4,
    fontSize: 13,
    color: colors.skySoft,
  },
  body: {
    flex: 1,
    padding: spacing.lg,
  },
  statusCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.slate200,
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: colors.successBg,
    borderColor: colors.successBorder,
    borderWidth: 1,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginBottom: spacing.md,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.successText,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  cardDescription: {
    marginTop: spacing.sm,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate500,
  },
});
