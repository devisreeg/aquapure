import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '../theme/tokens';

interface FormInputProps extends TextInputProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  error?: string | null;
  isPassword?: boolean;
}

export function FormInput({
  label,
  icon,
  error,
  isPassword = false,
  editable = true,
  ...inputProps
}: FormInputProps) {
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const borderColor = error
    ? colors.errorText
    : focused
      ? colors.aquaPrimary
      : colors.slate200;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputContainer,
          { borderColor },
          !editable && styles.disabledContainer,
        ]}
      >
        <Ionicons
          name={icon}
          size={19}
          color={focused ? colors.aquaDark : colors.slate400}
          style={styles.leadingIcon}
        />
        <TextInput
          {...inputProps}
          editable={editable}
          secureTextEntry={isPassword && !passwordVisible}
          accessibilityLabel={label}
          placeholderTextColor={colors.slate400}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          style={[styles.input, inputProps.style]}
        />
        {isPassword && (
          <Pressable
            onPress={() => setPasswordVisible((prev) => !prev)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? `Hide ${label}` : `Show ${label}`}
            style={styles.toggleButton}
          >
            <Ionicons
              name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.slate500}
            />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={styles.errorText} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.base,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.slate700,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: radii.md,
    backgroundColor: colors.skyTint,
    paddingHorizontal: spacing.md,
  },
  disabledContainer: {
    backgroundColor: colors.slate100,
    opacity: 0.75,
  },
  leadingIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.slate900,
    paddingVertical: 12,
  },
  toggleButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -spacing.sm,
  },
  errorText: {
    marginTop: 5,
    fontSize: 12,
    fontWeight: '500',
    color: colors.errorText,
  },
});
