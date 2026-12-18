import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '../theme/tokens';

interface BrandHeaderProps {
  compact?: boolean;
}

export function BrandHeader({ compact = false }: BrandHeaderProps) {
  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <View style={[styles.logoBadge, compact && styles.logoBadgeCompact]}>
        <Ionicons
          name="water"
          size={compact ? 26 : 32}
          color={colors.white}
          accessibilityElementsHidden
        />
      </View>
      <Text style={[styles.brandName, compact && styles.brandNameCompact]}>AquaPure</Text>
      {!compact && (
        <Text style={styles.tagline}>HYDRATION ENGINEERED FOR LIFE</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  containerCompact: {
    marginBottom: spacing.lg,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
  },
  logoBadgeCompact: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
  },
  brandName: {
    marginTop: spacing.md,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: colors.white,
  },
  brandNameCompact: {
    marginTop: spacing.sm,
    fontSize: 24,
  },
  tagline: {
    marginTop: spacing.xs,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.8,
    color: colors.skySoft,
    opacity: 0.9,
  },
});
