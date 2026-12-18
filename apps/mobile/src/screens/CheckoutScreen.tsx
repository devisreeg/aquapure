import { useEffect, useRef, useState } from 'react';
import {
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
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useAddresses } from '../hooks/useAddresses';
import type { AppStackParamList } from '../navigation/types';
import { OrderPlacementError, placeCustomerOrder } from '../services/orderService';
import { colors, radii, spacing } from '../theme/tokens';
import { formatPriceINR } from '../utils/catalog';
import {
  calculateOrderTotals,
  validateCheckoutForm,
  type CheckoutValidationErrors,
} from '../utils/checkout';

type Props = NativeStackScreenProps<AppStackParamList, 'Checkout'>;

type CheckoutPaymentOptionId = 'cod' | 'upi' | 'card' | 'net_banking';

interface PaymentMethodOption {
  id: CheckoutPaymentOptionId;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  available: boolean;
}

const PAYMENT_METHOD_OPTIONS: readonly PaymentMethodOption[] = [
  {
    id: 'cod',
    title: 'Cash on Delivery (COD)',
    subtitle: 'Pay with cash or UPI at your doorstep upon delivery.',
    icon: 'cash-outline',
    available: true,
  },
  {
    id: 'upi',
    title: 'UPI',
    subtitle: 'GPay, PhonePe, Paytm (Gateway integration pending)',
    icon: 'qr-code-outline',
    available: false,
  },
  {
    id: 'card',
    title: 'Credit / Debit Cards',
    subtitle: 'Visa, Mastercard, RuPay (Gateway integration pending)',
    icon: 'card-outline',
    available: false,
  },
  {
    id: 'net_banking',
    title: 'Net Banking',
    subtitle: 'All major Indian banks (Gateway integration pending)',
    icon: 'business-outline',
    available: false,
  },
] as const;

export function CheckoutScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { items, clearCart } = useCart();
  const { addresses } = useAddresses(user?.uid);

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const hasAutoFilledRef = useRef(false);

  const [name, setName] = useState(user?.name || user?.displayName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState(user?.address?.line1 || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [state, setState] = useState(user?.address?.state || '');
  const [pincode, setPincode] = useState(user?.address?.pincode || '');
  const [notes, setNotes] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<CheckoutPaymentOptionId>('cod');

  const [fieldErrors, setFieldErrors] = useState<CheckoutValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  function applySavedAddress(addr: (typeof addresses)[number]) {
    setSelectedAddressId(addr.id);
    setName(addr.name);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setCity(addr.city);
    setState(addr.state);
    setPincode(addr.pincode);
    setFieldErrors({});
  }

  useEffect(() => {
    if (hasAutoFilledRef.current || addresses.length === 0) return;
    const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (defaultAddr) {
      hasAutoFilledRef.current = true;
      applySavedAddress(defaultAddr);
    }
  }, [addresses]);

  const summaryItems = items.map((item) => ({
    id: item.product.id,
    name: item.product.name,
    unitPrice: item.product.price,
    qty: item.quantity,
  }));

  const totals = calculateOrderTotals(summaryItems);

  async function handlePlaceOrder() {
    if (submittingRef.current || submitting) return;
    setSubmitError(null);

    if (!user?.uid) {
      setSubmitError('You must be signed in to place an order.');
      return;
    }

    if (items.length === 0) {
      setSubmitError('Your cart is empty. Add products before checking out.');
      return;
    }

    if (selectedPaymentMethod !== 'cod') {
      setSubmitError(
        'Online payment gateway and server-side verification are not yet enabled. Please select Cash on Delivery (COD) to place your order.'
      );
      return;
    }

    const values = { name, phone, line1, city, state, pincode, notes };
    const errors = validateCheckoutForm(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const order = await placeCustomerOrder({
        userId: user.uid,
        cartItems: items,
        customerDetails: values,
      });

      // Clear cart only after Firestore transaction succeeds
      clearCart();
      navigation.replace('OrderConfirmation', { order });
    } catch (err) {
      if (err instanceof OrderPlacementError) {
        setSubmitError(err.message);
      } else if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to place your order. Please try again.');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.goBack()}
          disabled={submitting}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.navIconButton}
        >
          <Ionicons name="arrow-back" size={22} color={colors.navyDeep} />
        </Pressable>
        <Text style={styles.topBarTitle}>Checkout</Text>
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
          {submitError ? (
            <StatusBanner type="error" message={submitError} />
          ) : null}

          {addresses.length > 0 ? (
            <View style={styles.card}>
              <View style={styles.savedHeader}>
                <Text style={styles.sectionTitle}>Saved Addresses</Text>
                <Pressable
                  onPress={() => navigation.navigate('Addresses')}
                  accessibilityRole="button"
                >
                  <Text style={styles.manageLink}>Manage</Text>
                </Pressable>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.savedChips}
              >
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <Pressable
                      key={addr.id}
                      onPress={() => applySavedAddress(addr)}
                      accessibilityRole="button"
                      style={[
                        styles.savedChip,
                        selected && styles.savedChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.savedChipLabel,
                          selected && styles.savedChipLabelSelected,
                        ]}
                      >
                        {addr.label}
                        {addr.isDefault ? ' (Default)' : ''}
                      </Text>
                      <Text
                        style={styles.savedChipText}
                        numberOfLines={1}
                      >
                        {addr.line1}, {addr.city}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Delivery Details</Text>

            <FormInput
              label="Full Name"
              icon="person-outline"
              value={name}
              onChangeText={(val) => {
                setName(val);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="Aarav Sharma"
              editable={!submitting}
              error={fieldErrors.name}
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
              editable={!submitting}
              error={fieldErrors.phone}
            />

            <FormInput
              label="Delivery Address"
              icon="location-outline"
              value={line1}
              onChangeText={(val) => {
                setLine1(val);
                if (fieldErrors.line1) setFieldErrors((p) => ({ ...p, line1: undefined }));
              }}
              placeholder="Flat / House No., Street, Area"
              editable={!submitting}
              error={fieldErrors.line1}
            />

            <View style={styles.rowInputs}>
              <View style={styles.halfInput}>
                <FormInput
                  label="City"
                  icon="business-outline"
                  value={city}
                  onChangeText={(val) => {
                    setCity(val);
                    if (fieldErrors.city) setFieldErrors((p) => ({ ...p, city: undefined }));
                  }}
                  placeholder="Bengaluru"
                  editable={!submitting}
                  error={fieldErrors.city}
                />
              </View>
              <View style={styles.halfInput}>
                <FormInput
                  label="State"
                  icon="map-outline"
                  value={state}
                  onChangeText={(val) => {
                    setState(val);
                    if (fieldErrors.state) setFieldErrors((p) => ({ ...p, state: undefined }));
                  }}
                  placeholder="Karnataka"
                  editable={!submitting}
                  error={fieldErrors.state}
                />
              </View>
            </View>

            <FormInput
              label="PIN Code"
              icon="pin-outline"
              value={pincode}
              onChangeText={(val) => {
                setPincode(val);
                if (fieldErrors.pincode) {
                  setFieldErrors((p) => ({ ...p, pincode: undefined }));
                }
              }}
              placeholder="560001"
              keyboardType="number-pad"
              maxLength={6}
              editable={!submitting}
              error={fieldErrors.pincode}
            />

            <FormInput
              label="Delivery Instructions (Optional)"
              icon="chatbubble-ellipses-outline"
              value={notes}
              onChangeText={setNotes}
              placeholder="Landmark, preferred time, gate code..."
              editable={!submitting}
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Order Summary</Text>

            {summaryItems.map((item) => (
              <View key={item.id} style={styles.summaryItemRow}>
                <View style={styles.summaryItemInfo}>
                  <Text style={styles.summaryItemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.summaryItemMeta}>
                    {item.qty} × {formatPriceINR(item.unitPrice)}
                  </Text>
                </View>
                <Text style={styles.summaryItemTotal}>
                  {formatPriceINR(item.unitPrice * item.qty)}
                </Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                Subtotal ({totals.totalQuantity}{' '}
                {totals.totalQuantity === 1 ? 'item' : 'items'})
              </Text>
              <Text style={styles.totalValue}>{formatPriceINR(totals.subtotal)}</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Delivery</Text>
              <Text style={styles.freeDelivery}>FREE</Text>
            </View>

            <View style={[styles.totalRow, styles.grandTotalRow]}>
              <Text style={styles.grandTotalLabel}>Total Amount</Text>
              <Text style={styles.grandTotalValue} testID="checkout-total">
                {formatPriceINR(totals.totalAmount)}
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Payment Method</Text>

            <View style={styles.paymentOptionsList}>
              {PAYMENT_METHOD_OPTIONS.map((option) => {
                const isSelected = selectedPaymentMethod === option.id;
                return (
                  <Pressable
                    key={option.id}
                    testID={`payment-option-${option.id}`}
                    onPress={() => {
                      setSelectedPaymentMethod(option.id);
                      setSubmitError(null);
                    }}
                    disabled={submitting}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    style={[
                      styles.paymentOptionRow,
                      isSelected && styles.paymentOptionRowSelected,
                    ]}
                  >
                    <View style={styles.paymentOptionIcon}>
                      <Ionicons
                        name={option.icon}
                        size={20}
                        color={isSelected ? colors.aquaDark : colors.slate500}
                      />
                    </View>
                    <View style={styles.paymentOptionContent}>
                      <View style={styles.paymentOptionHeader}>
                        <Text style={styles.paymentOptionTitle}>
                          {option.title}
                        </Text>
                        <View
                          style={[
                            styles.paymentOptionBadge,
                            option.available
                              ? styles.paymentBadgeAvailable
                              : styles.paymentBadgePending,
                          ]}
                        >
                          <Text
                            style={[
                              styles.paymentOptionBadgeText,
                              option.available
                                ? styles.paymentBadgeTextAvailable
                                : styles.paymentBadgeTextPending,
                            ]}
                          >
                            {option.available ? 'Available' : 'Coming Soon'}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.paymentOptionSubtitle}>
                        {option.subtitle}
                      </Text>
                    </View>
                    <Ionicons
                      name={
                        isSelected
                          ? 'radio-button-on'
                          : 'radio-button-off-outline'
                      }
                      size={20}
                      color={isSelected ? colors.aquaDark : colors.slate400}
                    />
                  </Pressable>
                );
              })}
            </View>

            {selectedPaymentMethod !== 'cod' ? (
              <View style={styles.gatewayNotice} testID="online-payment-notice">
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={colors.aquaDark}
                />
                <Text style={styles.gatewayNoticeText}>
                  Online payments require a live payment gateway and server-side
                  signature verification. Switch to Cash on Delivery (COD) to
                  complete your order now.
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.bottomBar}>
        <PrimaryButton
          title={
            selectedPaymentMethod === 'cod'
              ? `Place Order • ${formatPriceINR(totals.totalAmount)}`
              : 'Select COD to Place Order'
          }
          onPress={handlePlaceOrder}
          loading={submitting}
          disabled={items.length === 0 || selectedPaymentMethod !== 'cod'}
        />
      </View>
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
    paddingBottom: spacing.xl,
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
    fontSize: 16,
    fontWeight: '700',
    color: colors.navyDeep,
    marginBottom: spacing.md,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfInput: {
    flex: 1,
  },
  summaryItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  summaryItemInfo: {
    flex: 1,
  },
  summaryItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.navyDeep,
  },
  summaryItemMeta: {
    fontSize: 12,
    color: colors.slate500,
  },
  summaryItemTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  divider: {
    height: 1,
    backgroundColor: colors.slate100,
    marginVertical: spacing.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 13,
    color: colors.slate500,
  },
  totalValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.navyDeep,
  },
  freeDelivery: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.successText,
  },
  grandTotalRow: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  grandTotalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.aquaDark,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.skySoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#BCE7EE',
  },
  paymentInfo: {
    flex: 1,
  },
  paymentTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  paymentSubtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    color: colors.slate700,
  },
  savedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  manageLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.aquaDark,
    marginBottom: spacing.md,
  },
  savedChips: {
    gap: spacing.sm,
  },
  savedChip: {
    width: 170,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    backgroundColor: colors.skyTint,
  },
  savedChipSelected: {
    borderColor: colors.aquaPrimary,
    backgroundColor: colors.skySoft,
  },
  savedChipLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  savedChipLabelSelected: {
    color: colors.aquaDark,
  },
  savedChipText: {
    marginTop: 2,
    fontSize: 11,
    color: colors.slate500,
  },
  paymentOptionsList: {
    gap: spacing.sm,
  },
  paymentOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
  },
  paymentOptionRowSelected: {
    borderColor: colors.aquaPrimary,
    backgroundColor: colors.skyTint,
  },
  paymentOptionIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentOptionContent: {
    flex: 1,
    minWidth: 0,
  },
  paymentOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  paymentOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
  },
  paymentOptionBadge: {
    borderRadius: radii.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  paymentBadgeAvailable: {
    backgroundColor: colors.successBg,
  },
  paymentBadgePending: {
    backgroundColor: '#FEF3C7',
  },
  paymentOptionBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  paymentBadgeTextAvailable: {
    color: colors.successText,
  },
  paymentBadgeTextPending: {
    color: '#B45309',
  },
  paymentOptionSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: colors.slate500,
  },
  gatewayNotice: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.skySoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.aquaPrimary,
  },
  gatewayNoticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.navyDeep,
  },
  bottomBar: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
});
