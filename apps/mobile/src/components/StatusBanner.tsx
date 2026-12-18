import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '../theme/tokens';

interface StatusBannerProps {
  type: 'error' | 'success';
  message: string;
}

export function StatusBanner({ type, message }: StatusBannerProps) {
  const isError = type === 'error';

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        isError ? styles.errorContainer : styles.successContainer,
      ]}
    >
      <Ionicons
        name={isError ? 'alert-circle' : 'checkmark-circle'}
        size={18}
        color={isError ? colors.errorText : colors.successText}
        style={styles.icon}
      />
      <Text
        style={[
          styles.text,
          isError ? styles.errorText : styles.successText,
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
    marginBottom: spacing.base,
  },
  errorContainer: {
    backgroundColor: colors.errorBg,
    borderColor: colors.errorBorder,
  },
  successContainer: {
    backgroundColor: colors.successBg,
    borderColor: colors.successBorder,
  },
  icon: {
    marginRight: spacing.sm,
    marginTop: 1,
  },
  text: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  errorText: {
    color: colors.errorText,
  },
  successText: {
    color: colors.successText,
  },
});
