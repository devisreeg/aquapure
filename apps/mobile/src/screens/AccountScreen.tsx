import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BottomNavBar } from '../components/BottomNavBar';
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import type { AppStackParamList } from '../navigation/types';
import {
  updateCustomerProfile,
  validateProfileUpdate,
} from '../services/profileService';
import { colors, radii, spacing } from '../theme/tokens';

type Props = NativeStackScreenProps<AppStackParamList, 'Account'>;

export function AccountScreen({ navigation }: Props) {
  const { user, logout, refreshProfile } = useAuth();

  const [name, setName] = useState(user?.name || user?.displayName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const displayName = user?.name || user?.displayName || 'Customer';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  async function handleSaveProfile() {
    if (saving || !user?.uid) return;
    setBanner(null);

    const errors = validateProfileUpdate(name, phone);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      await updateCustomerProfile(user.uid, { name, phone });
      await refreshProfile();
      setBanner({ type: 'success', message: 'Profile updated successfully.' });
    } catch {
      setBanner({
        type: 'error',
        message: 'Could not update profile. Please check your connection.',
      });
    } finally {
      setSaving(false);
    }
  }

  function handleConfirmSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of AquaPure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void logout() },
    ]);
  }

  const menuLinks: Array<{
    title: string;
    subtitle: string;
    icon: keyof typeof Ionicons.glyphMap;
    route: 'OrderHistory' | 'Addresses' | 'Wishlist' | 'Settings';
  }> = [
    {
      title: 'My Orders',
      subtitle: 'Track active deliveries and view past orders',
      icon: 'receipt-outline',
      route: 'OrderHistory',
    },
    {
      title: 'Saved Addresses',
      subtitle: 'Manage Home, Work & delivery addresses',
      icon: 'location-outline',
      route: 'Addresses',
    },
    {
      title: 'Wishlist',
      subtitle: 'Products you saved for later',
      icon: 'heart-outline',
      route: 'Wishlist',
    },
    {
      title: 'Settings',
      subtitle: 'Notifications, support & privacy info',
      icon: 'settings-outline',
      route: 'Settings',
    },
  ];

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
        <Text style={styles.topBarTitle}>My Account</Text>
        <View style={styles.navIconButton} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.profileHeaderCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials || 'AQ'}</Text>
            </View>
            <View style={styles.profileMeta}>
              <Text style={styles.profileName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.profileEmail} numberOfLines={1}>
                {user?.email}
              </Text>
              <View style={styles.rolePill}>
                <Ionicons name="shield-checkmark" size={12} color={colors.aquaDark} />
                <Text style={styles.roleText}>Customer Account</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Profile Details</Text>

            {banner ? (
              <StatusBanner type={banner.type} message={banner.message} />
            ) : null}

            <FormInput
              label="Full Name"
              icon="person-outline"
              value={name}
              onChangeText={(val) => {
                setName(val);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
              editable={!saving}
              error={fieldErrors.name}
            />

            <FormInput
              label="Email Address"
              icon="mail-outline"
              value={user?.email || ''}
              editable={false}
            />

            <FormInput
              label="Phone Number"
              icon="call-outline"
              value={phone}
              onChangeText={(val) => {
                setPhone(val);
                if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
              }}
              placeholder="9876543210"
              keyboardType="phone-pad"
              editable={!saving}
              error={fieldErrors.phone}
            />

            <PrimaryButton
              title="Save Changes"
              onPress={handleSaveProfile}
              loading={saving}
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Account Shortcuts</Text>
            {menuLinks.map((item, idx) => (
              <Pressable
                key={item.route}
                onPress={() => navigation.navigate(item.route)}
                accessibilityRole="button"
                style={[styles.menuRow, idx > 0 && styles.menuRowBorder]}
              >
                <View style={styles.menuIconBox}>
                  <Ionicons name={item.icon} size={20} color={colors.aquaDark} />
                </View>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuTitle}>{item.title}</Text>
                  <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.slate400} />
              </Pressable>
            ))}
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
      </KeyboardAvoidingView>
      <BottomNavBar activeTab="Account" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.skyTint,
  },
  flex: {
    flex: 1,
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
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  profileHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.navyDeep,
    borderRadius: radii.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.aquaPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
  },
  profileMeta: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.white,
  },
  profileEmail: {
    marginTop: 2,
    fontSize: 13,
    color: colors.skySoft,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: spacing.xs,
    backgroundColor: colors.skySoft,
    borderRadius: radii.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.navyDeep,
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
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  menuRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuInfo: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  menuSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: colors.slate500,
  },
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
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.errorText,
  },
});
