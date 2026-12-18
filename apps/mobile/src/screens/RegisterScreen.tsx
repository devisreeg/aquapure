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
import {
  validateRegisterForm,
  type RegisterValidationErrors,
} from '../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const { register, authLoading, authError, clearError } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<RegisterValidationErrors>({});

  async function handleCreateAccount() {
    if (authLoading) return;
    clearError();

    const errors = validateRegisterForm(name, email, password, confirmPassword);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    await register(name, email, password);
  }

  return (
    <AuthBackground>
      <BrandHeader compact />

      <View style={styles.card}>
        <Text style={styles.heading}>Create Account</Text>
        <Text style={styles.subtitle}>
          Start your journey to cleaner, healthier water.
        </Text>

        {authError ? <StatusBanner type="error" message={authError} /> : null}

        <FormInput
          label="Full Name"
          icon="person-outline"
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
            if (authError) clearError();
          }}
          placeholder="Aarav Sharma"
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
          editable={!authLoading}
          error={fieldErrors.name}
        />

        <FormInput
          label="Email Address"
          icon="mail-outline"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
            if (authError) clearError();
          }}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="next"
          editable={!authLoading}
          error={fieldErrors.email}
        />

        <FormInput
          label="Password"
          icon="lock-closed-outline"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
            if (authError) clearError();
          }}
          placeholder="Minimum 6 characters"
          isPassword
          autoCapitalize="none"
          autoComplete="new-password"
          returnKeyType="next"
          editable={!authLoading}
          error={fieldErrors.password}
        />

        <FormInput
          label="Confirm Password"
          icon="shield-checkmark-outline"
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            if (fieldErrors.confirmPassword) {
              setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }
            if (authError) clearError();
          }}
          placeholder="Re-enter your password"
          isPassword
          autoCapitalize="none"
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={handleCreateAccount}
          editable={!authLoading}
          error={fieldErrors.confirmPassword}
        />

        <PrimaryButton
          title="Create Account"
          onPress={handleCreateAccount}
          loading={authLoading}
          style={styles.submitButton}
        />

        <View style={styles.footerRow}>
          <Text style={styles.footerPrompt}>Already have an account? </Text>
          <Pressable
            onPress={() => {
              clearError();
              navigation.navigate('Login');
            }}
            disabled={authLoading}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Sign In"
            style={styles.footerLinkButton}
          >
            <Text style={styles.footerLink}>Sign In</Text>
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
    color: colors.slate500,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  footerPrompt: {
    fontSize: 14,
    color: colors.slate500,
  },
  footerLinkButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.aquaDark,
  },
});
