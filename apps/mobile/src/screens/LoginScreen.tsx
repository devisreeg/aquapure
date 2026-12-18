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
import { validateLoginForm, type LoginValidationErrors } from '../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login, authLoading, authError, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<LoginValidationErrors>({});

  async function handleSignIn() {
    if (authLoading) return;
    clearError();

    const errors = validateLoginForm(email, password);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    await login(email, password);
  }

  return (
    <AuthBackground>
      <BrandHeader />

      <View style={styles.card}>
        <Text style={styles.heading}>Welcome Back</Text>
        <Text style={styles.subtitle}>Pure water. Better living.</Text>

        {authError ? <StatusBanner type="error" message={authError} /> : null}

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
          placeholder="Enter your password"
          isPassword
          autoCapitalize="none"
          autoComplete="password"
          returnKeyType="done"
          onSubmitEditing={handleSignIn}
          editable={!authLoading}
          error={fieldErrors.password}
        />

        <View style={styles.forgotRow}>
          <Pressable
            onPress={() => {
              clearError();
              navigation.navigate('ForgotPassword', {
                initialEmail: email.trim() || undefined,
              });
            }}
            disabled={authLoading}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Forgot Password"
            style={styles.forgotButton}
          >
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </Pressable>
        </View>

        <PrimaryButton
          title="Sign In"
          onPress={handleSignIn}
          loading={authLoading}
          style={styles.submitButton}
        />

        <View style={styles.footerRow}>
          <Text style={styles.footerPrompt}>Don&apos;t have an account? </Text>
          <Pressable
            onPress={() => {
              clearError();
              navigation.navigate('Register');
            }}
            disabled={authLoading}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Create Account"
            style={styles.footerLinkButton}
          >
            <Text style={styles.footerLink}>Create Account</Text>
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
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -spacing.xs,
    marginBottom: spacing.md,
  },
  forgotButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.aquaDark,
  },
  submitButton: {
    marginTop: spacing.xs,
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
