import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { CATEGORY_FILTER_OPTIONS, type CategoryFilterKey } from '@aquapure/shared';
import { colors, radii, spacing } from '../theme/tokens';

interface CategoryFilterBarProps {
  selectedCategory: CategoryFilterKey;
  onSelectCategory: (category: CategoryFilterKey) => void;
}

export function CategoryFilterBar({
  selectedCategory,
  onSelectCategory,
}: CategoryFilterBarProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {CATEGORY_FILTER_OPTIONS.map((option) => {
        const isSelected = selectedCategory === option.key;
        return (
          <Pressable
            key={option.key}
            onPress={() => onSelectCategory(option.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            style={[styles.pill, isSelected && styles.pillSelected]}
          >
            <Text style={[styles.pillText, isSelected && styles.pillTextSelected]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  pill: {
    minHeight: 38,
    paddingHorizontal: spacing.base,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    justifyContent: 'center',
  },
  pillSelected: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.slate700,
  },
  pillTextSelected: {
    color: colors.white,
  },
});
