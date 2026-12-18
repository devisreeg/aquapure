import { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import type { AppStackParamList } from '../navigation/types';
import { updateNotificationPreferences } from '../services/profileService';
import { colors, radii, spacing } from '../theme/tokens';

type Props = NativeStackScreenProps<AppStackParamList, 'Settings'>;

export function SettingsScreen({ navigation }: Props) {
  const { user, logout, refreshProfile } = useAuth();

  const [orderUpdates, setOrderUpdates] = useState(
    user?.notificationPreferences?.orderUpdates ?? true
  );
  const [promotions, setPromotions] = useState(
    user?.notificationPreferences?.promotions ?? false
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleTogglePref(
    key: 'orderUpdates' | 'promotions',
    nextValue: boolean
  ) {
    if (!user?.uid || savingPrefs) return;
    setErrorMsg(null);

    const prevOrderUpdates = orderUpdates;
    const prevPromotions = promotions;

    const nextPrefs = {
      orderUpdates: key === 'orderUpdates' ? nextValue : orderUpdates,
      promotions: key === 'promotions' ? nextValue : promotions,
    };

    if (key === 'orderUpdates') setOrderUpdates(nextValue);
    else setPromotions(nextValue);

    setSavingPrefs(true);
    try {
      await updateNotificationPreferences(user.uid, nextPrefs);
      await refreshProfile();
    } catch {
      setOrderUpdates(prevOrderUpdates);
      setPromotions(prevPromotions);
      setErrorMsg('Could not save notification preference. Please try again.');
    } finally {
      setSavingPrefs(false);
    }
  }

  function handleContactSupport() {
    void Linking.openURL('mailto:support@aquapure.example?subject=AquaPure%20Support');
  }

  function handleConfirmSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of AquaPure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void logout() },
    ]);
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
        <Text style={styles.topBarTitle}>Settings</Text>
        <View style={styles.navIconButton} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {errorMsg ? <StatusBanner type="error" message={errorMsg} /> : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Notification Preferences</Text>

          <View style={styles.prefRow}>
            <View style={styles.prefInfo}>
              <Text style={styles.prefTitle}>Order Status Updates</Text>
              <Text style={styles.prefSubtitle}>
                Receive updates when your order is confirmed, shipped, or delivered.
              </Text>
            </View>
            <Switch
              value={orderUpdates}
              onValueChange={(val) => void handleTogglePref('orderUpdates', val)}
              disabled={savingPrefs}
              trackColor={{ false: colors.slate300, true: colors.aquaPrimary }}
              accessibilityLabel="Order Status Updates"
            />
          </View>

          <View style={[styles.prefRow, styles.rowBorder]}>
            <View style={styles.prefInfo}>
              <Text style={styles.prefTitle}>Filter &amp; Product Updates</Text>
              <Text style={styles.prefSubtitle}>
                Hear about new purifiers and seasonal maintenance reminders.
              </Text>
            </View>
            <Switch
              value={promotions}
              onValueChange={(val) => void handleTogglePref('promotions', val)}
              disabled={savingPrefs}
              trackColor={{ false: colors.slate300, true: colors.aquaPrimary }}
              accessibilityLabel="Filter and Product Updates"
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Account Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Name</Text>
            <Text style={styles.infoValue}>
              {user?.name || user?.displayName || 'Customer'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{user?.email}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Account Type</Text>
            <Text style={styles.infoValue}>Customer</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Help &amp; Support</Text>
          <Text style={styles.bodyText}>
            Need help with an order, installation, or filter replacement? Reach our
            support team via email.
          </Text>
          <Pressable
            onPress={handleContactSupport}
            accessibilityRole="button"
            style={styles.supportButton}
          >
            <Ionicons name="mail-outline" size={18} color={colors.aquaDark} />
            <Text style={styles.supportButtonText}>Email Support</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Privacy &amp; Data Protection</Text>
          <Text style={styles.bodyText}>
            Your profile, saved addresses, wishlist, and order history are stored in
            Cloud Firestore and protected by Firebase Authentication and owner-only
            security rules. AquaPure never stores payment card details in the app.
          </Text>
        </View>

        <Pressable
          onPress={handleConfirmSignOut}
          accessibilityRole="button"
          accessibilityLabel="Sign Out"
          style={styles.signOutButton}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.errorText} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>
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
  scrollContent: { padding: spacing.base, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.navyDeep, marginBottom: spacing.md },
  prefRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.xs },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.slate100, marginTop: spacing.sm, paddingTop: spacing.md },
  prefInfo: { flex: 1 },
  prefTitle: { fontSize: 14, fontWeight: '600', color: colors.navyDeep },
  prefSubtitle: { marginTop: 2, fontSize: 12, lineHeight: 17, color: colors.slate500 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  infoLabel: { fontSize: 13, color: colors.slate500 },
  infoValue: { fontSize: 13, fontWeight: '600', color: colors.navyDeep },
  bodyText: { fontSize: 13, lineHeight: 19, color: colors.slate500 },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.md,
    minHeight: 44,
    borderRadius: radii.md,
    backgroundColor: colors.skySoft,
  },
  supportButtonText: { fontSize: 14, fontWeight: '700', color: colors.aquaDark },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 50,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.errorBorder,
    backgroundColor: colors.errorBg,
  },
  signOutText: { fontSize: 15, fontWeight: '700', color: colors.errorText },
});
