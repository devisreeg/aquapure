import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthBackground } from '../components/AuthBackground';
import { BrandHeader } from '../components/BrandHeader';
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import type { AuthStackParamList } from '../navigation/types';
import { colors, radii, spacing } from '../theme/tokens';
import { validateResetEmail } from '../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({ navigation, route }: Props) {
  const { sendPasswordReset, authLoading, authError, clearError } = useAuth();

  const [email, setEmail] = useState(route.params?.initialEmail ?? '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleResetPassword() {
    if (authLoading) return;
    clearError();
    setSuccessMessage(null);

    const validationError = validateResetEmail(email);
    setEmailError(validationError);
    if (validationError) {
      return;
    }

    const sent = await sendPasswordReset(email);
    if (sent) {
      setSuccessMessage(
        `Password reset instructions sent to ${email.trim()}. Please check your inbox.`
      );
    }
  }

  return (
    <AuthBackground>
      <BrandHeader compact />

      <View style={styles.card}>
        <Text style={styles.heading}>Reset Password</Text>
        <Text style={styles.subtitle}>
          Enter the email associated with your AquaPure account and we&apos;ll send a reset link.
        </Text>

        {authError ? <StatusBanner type="error" message={authError} /> : null}
        {successMessage ? <StatusBanner type="success" message={successMessage} /> : null}

        <FormInput
          label="Email Address"
          icon="mail-outline"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            if (emailError) setEmailError(null);
            if (authError) clearError();
            if (successMessage) setSuccessMessage(null);
          }}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="done"
          onSubmitEditing={handleResetPassword}
          editable={!authLoading}
          error={emailError}
        />

        <PrimaryButton
          title="Send Reset Link"
          onPress={handleResetPassword}
          loading={authLoading}
          style={styles.submitButton}
        />

        <View style={styles.footerRow}>
          <Pressable
            onPress={() => {
              clearError();
              navigation.navigate('Login');
            }}
            disabled={authLoading}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back to Sign In"
            style={styles.backButton}
          >
            <Text style={styles.backLink}>Back to Sign In</Text>
          </Pressable>
        </View>
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.xl,
    padding: spacing.xl,
    shadowColor: '#041929',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.navyDeep,
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 4,
    marginBottom: spacing.lg,
    fontSize: 14,
    lineHeight: 20,
    color: colors.slate500,
  },
  submitButton: {
    marginTop: spacing.xs,
  },
  footerRow: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  backButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  backLink: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.aquaDark,
  },
});
