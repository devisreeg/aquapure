import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import type { AppStackParamList } from '../navigation/types';
import { colors, spacing } from '../theme/tokens';

export type BottomNavTab = 'Catalog' | 'OrderHistory' | 'Cart' | 'Account';

interface BottomNavBarProps {
  activeTab: BottomNavTab;
}

interface TabConfig {
  route: BottomNavTab;
  label: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
  testID: string;
}

const TABS: readonly TabConfig[] = [
  {
    route: 'Catalog',
    label: 'Home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
    testID: 'bottom-nav-home',
  },
  {
    route: 'OrderHistory',
    label: 'Orders',
    activeIcon: 'receipt',
    inactiveIcon: 'receipt-outline',
    testID: 'bottom-nav-orders',
  },
  {
    route: 'Cart',
    label: 'Cart',
    activeIcon: 'cart',
    inactiveIcon: 'cart-outline',
    testID: 'bottom-nav-cart',
  },
  {
    route: 'Account',
    label: 'Profile',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
    testID: 'bottom-nav-profile',
  },
] as const;

export function BottomNavBar({ activeTab }: BottomNavBarProps) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { totalQuantity } = useCart();

  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {TABS.map((tab) => {
        const isActive = tab.route === activeTab;
        const showBadge = tab.route === 'Cart' && totalQuantity > 0;

        return (
          <Pressable
            key={tab.route}
            testID={tab.testID}
            onPress={() => {
              if (!isActive) {
                navigation.navigate(tab.route);
              }
            }}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [
              styles.tabButton,
              pressed && styles.tabPressed,
            ]}
          >
            <View style={styles.iconWrapper}>
              <Ionicons
                name={isActive ? tab.activeIcon : tab.inactiveIcon}
                size={22}
                color={isActive ? colors.aquaDark : colors.slate500}
              />
              {showBadge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {totalQuantity > 99 ? '99+' : totalQuantity}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  tabButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabPressed: {
    opacity: 0.7,
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.aquaPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: '800',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.slate500,
  },
  labelActive: {
    color: colors.aquaDark,
    fontWeight: '700',
  },
});
