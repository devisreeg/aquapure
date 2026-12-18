import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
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
import { ADDRESS_LABELS, type AddressLabel, type SavedAddress } from '@aquapure/shared';
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { useAddresses } from '../hooks/useAddresses';
import type { AppStackParamList } from '../navigation/types';
import {
  deleteCustomerAddress,
  saveCustomerAddress,
  setDefaultCustomerAddress,
} from '../services/addressService';
import { colors, radii, spacing } from '../theme/tokens';
import {
  validateCheckoutForm,
  type CheckoutValidationErrors,
} from '../utils/checkout';

type Props = NativeStackScreenProps<AppStackParamList, 'Addresses'>;

export function AddressesScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { addresses, loading, error, retry } = useAddresses(user?.uid);

  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [label, setLabel] = useState<AddressLabel>('Home');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<CheckoutValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  function openNewForm() {
    setEditingAddress(null);
    setLabel('Home');
    setName(user?.name || user?.displayName || '');
    setPhone(user?.phone || '');
    setLine1('');
    setCity('');
    setState('');
    setPincode('');
    setIsDefault(addresses.length === 0);
    setFieldErrors({});
    setActionError(null);
    setShowForm(true);
  }

  function openEditForm(addr: SavedAddress) {
    setEditingAddress(addr);
    setLabel(addr.label);
    setName(addr.name);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setCity(addr.city);
    setState(addr.state);
    setPincode(addr.pincode);
    setIsDefault(addr.isDefault);
    setFieldErrors({});
    setActionError(null);
    setShowForm(true);
  }

  async function handleSave() {
    if (saving || !user?.uid) return;
    setActionError(null);

    const errors = validateCheckoutForm({
      name,
      phone,
      line1,
      city,
      state,
      pincode,
      notes: '',
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      await saveCustomerAddress(
        user.uid,
        { label, name, phone, line1, city, state, pincode, isDefault },
        editingAddress?.id
      );
      setShowForm(false);
    } catch {
      setActionError('Could not save address. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(addr: SavedAddress) {
    if (!user?.uid) return;
    Alert.alert('Delete Address', `Remove "${addr.label}" address?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteCustomerAddress(user.uid, addr.id);
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => (showForm ? setShowForm(false) : navigation.goBack())}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.navIconButton}
        >
          <Ionicons name="arrow-back" size={22} color={colors.navyDeep} />
        </Pressable>
        <Text style={styles.topBarTitle}>
          {showForm
            ? editingAddress
              ? 'Edit Address'
              : 'Add Address'
            : 'Saved Addresses'}
        </Text>
        {!showForm ? (
          <Pressable
            onPress={openNewForm}
            accessibilityRole="button"
            accessibilityLabel="Add new address"
            style={styles.navIconButton}
          >
            <Ionicons name="add" size={24} color={colors.aquaDark} />
          </Pressable>
        ) : (
          <View style={styles.navIconButton} />
        )}
      </View>

      {showForm ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.formScroll}
            keyboardShouldPersistTaps="handled"
          >
            {actionError ? <StatusBanner type="error" message={actionError} /> : null}

            <View style={styles.card}>
              <Text style={styles.labelTitle}>Address Label</Text>
              <View style={styles.labelPills}>
                {ADDRESS_LABELS.map((item) => {
                  const selected = label === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => setLabel(item)}
                      accessibilityRole="button"
                      style={[styles.labelPill, selected && styles.labelPillSelected]}
                    >
                      <Text
                        style={[
                          styles.labelPillText,
                          selected && styles.labelPillTextSelected,
                        ]}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <FormInput
                label="Recipient Name"
                icon="person-outline"
                value={name}
                onChangeText={setName}
                editable={!saving}
                error={fieldErrors.name}
              />
              <FormInput
                label="Phone Number"
                icon="call-outline"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                editable={!saving}
                error={fieldErrors.phone}
              />
              <FormInput
                label="Delivery Address"
                icon="location-outline"
                value={line1}
                onChangeText={setLine1}
                editable={!saving}
                error={fieldErrors.line1}
              />
              <FormInput
                label="City"
                icon="business-outline"
                value={city}
                onChangeText={setCity}
                editable={!saving}
                error={fieldErrors.city}
              />
              <FormInput
                label="State"
                icon="map-outline"
                value={state}
                onChangeText={setState}
                editable={!saving}
                error={fieldErrors.state}
              />
              <FormInput
                label="PIN Code"
                icon="pin-outline"
                value={pincode}
                onChangeText={setPincode}
                keyboardType="number-pad"
                maxLength={6}
                editable={!saving}
                error={fieldErrors.pincode}
              />

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Set as default address</Text>
                <Switch
                  value={isDefault}
                  onValueChange={setIsDefault}
                  trackColor={{ false: colors.slate300, true: colors.aquaPrimary }}
                />
              </View>

              <PrimaryButton
                title={editingAddress ? 'Update Address' : 'Save Address'}
                onPress={handleSave}
                loading={saving}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.aquaPrimary} />
          <Text style={styles.stateTitle}>Loading saved addresses...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.errorText} />
          <Text style={styles.stateTitle}>{error}</Text>
          <Pressable onPress={retry} style={styles.actionButton}>
            <Text style={styles.actionButtonText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={addresses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.addressCard}>
              <View style={styles.addressHeader}>
                <View style={styles.badgeRow}>
                  <View style={styles.tagPill}>
                    <Text style={styles.tagText}>{item.label}</Text>
                  </View>
                  {item.isDefault ? (
                    <View style={styles.defaultPill}>
                      <Text style={styles.defaultText}>DEFAULT</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => openEditForm(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${item.label} address`}
                    style={styles.smallIconBtn}
                  >
                    <Ionicons name="create-outline" size={18} color={colors.navyDeep} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleDelete(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${item.label} address`}
                    style={styles.smallIconBtn}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.errorText} />
                  </Pressable>
                </View>
              </View>

              <Text style={styles.addrName}>
                {item.name} • {item.phone}
              </Text>
              <Text style={styles.addrBody}>
                {item.line1}, {item.city}, {item.state} - {item.pincode}
              </Text>

              {!item.isDefault && user?.uid ? (
                <Pressable
                  onPress={() => void setDefaultCustomerAddress(user.uid, item.id)}
                  accessibilityRole="button"
                  style={styles.setDefaultBtn}
                >
                  <Text style={styles.setDefaultText}>Set as Default</Text>
                </Pressable>
              ) : null}
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Ionicons name="location-outline" size={46} color={colors.aquaDark} />
              <Text style={styles.stateTitle}>No saved addresses</Text>
              <Text style={styles.stateSubtitle}>
                Save your Home or Work address for faster checkout.
              </Text>
              <Pressable onPress={openNewForm} style={styles.actionButton}>
                <Text style={styles.actionButtonText}>Add Address</Text>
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
  formScroll: { padding: spacing.base, paddingBottom: spacing.xxl },
  listContent: { padding: spacing.base, flexGrow: 1 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  labelTitle: { fontSize: 13, fontWeight: '600', color: colors.slate700, marginBottom: spacing.sm },
  labelPills: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.base },
  labelPill: {
    paddingHorizontal: spacing.base,
    paddingVertical: 8,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.skyTint,
  },
  labelPillSelected: { backgroundColor: colors.navyDeep, borderColor: colors.navyDeep },
  labelPillText: { fontSize: 13, fontWeight: '600', color: colors.slate700 },
  labelPillTextSelected: { color: colors.white },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  switchLabel: { fontSize: 14, fontWeight: '600', color: colors.navyDeep },
  addressCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.base,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  addressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badgeRow: { flexDirection: 'row', gap: spacing.xs },
  tagPill: { backgroundColor: colors.skySoft, borderRadius: radii.full, paddingHorizontal: 10, paddingVertical: 3 },
  tagText: { fontSize: 11, fontWeight: '700', color: colors.navyDeep },
  defaultPill: { backgroundColor: colors.successBg, borderRadius: radii.full, paddingHorizontal: 10, paddingVertical: 3 },
  defaultText: { fontSize: 10, fontWeight: '700', color: colors.successText },
  cardActions: { flexDirection: 'row', gap: spacing.xs },
  smallIconBtn: { minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  addrName: { marginTop: spacing.sm, fontSize: 14, fontWeight: '700', color: colors.navyDeep },
  addrBody: { marginTop: 4, fontSize: 13, lineHeight: 19, color: colors.slate500 },
  setDefaultBtn: { marginTop: spacing.sm, alignSelf: 'flex-start', paddingVertical: 4 },
  setDefaultText: { fontSize: 12, fontWeight: '700', color: colors.aquaDark },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  stateTitle: { marginTop: spacing.md, fontSize: 16, fontWeight: '700', color: colors.navyDeep },
  stateSubtitle: { marginTop: spacing.xs, fontSize: 13, color: colors.slate500, textAlign: 'center' },
  actionButton: {
    marginTop: spacing.lg,
    minHeight: 46,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.navyDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
