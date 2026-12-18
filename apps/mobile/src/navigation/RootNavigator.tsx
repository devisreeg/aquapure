import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { AccountScreen } from '../screens/AccountScreen';
import { AddressesScreen } from '../screens/AddressesScreen';
import { CartScreen } from '../screens/CartScreen';
import { CatalogScreen } from '../screens/CatalogScreen';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { OrderConfirmationScreen } from '../screens/OrderConfirmationScreen';
import { OrderDetailsScreen } from '../screens/OrderDetailsScreen';
import { OrderHistoryScreen } from '../screens/OrderHistoryScreen';
import { ProductDetailsScreen } from '../screens/ProductDetailsScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { WishlistScreen } from '../screens/WishlistScreen';
import { colors, radii, spacing } from '../theme/tokens';
import type { AppStackParamList, AuthStackParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

export function RootNavigator() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <LinearGradient
        colors={[colors.navyDeep, colors.navyMid, colors.aquaPrimary]}
        style={styles.splash}
      >
        <View style={styles.splashBadge}>
          <Ionicons name="water" size={34} color={colors.white} />
        </View>
        <Text style={styles.splashTitle}>AquaPure</Text>
        <ActivityIndicator
          color={colors.white}
          size="large"
          style={styles.splashLoader}
        />
        <Text style={styles.splashSubtitle}>Restoring your session...</Text>
      </LinearGradient>
    );
  }

  return (
    <NavigationContainer>
      {user && user.role === 'customer' ? (
        <AppStack.Navigator
          initialRouteName="Catalog"
          screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
        >
          <AppStack.Screen name="Catalog" component={CatalogScreen} />
          <AppStack.Screen name="ProductDetails" component={ProductDetailsScreen} />
          <AppStack.Screen name="Cart" component={CartScreen} />
          <AppStack.Screen name="Checkout" component={CheckoutScreen} />
          <AppStack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} />
          <AppStack.Screen name="OrderHistory" component={OrderHistoryScreen} />
          <AppStack.Screen name="OrderDetails" component={OrderDetailsScreen} />
          <AppStack.Screen name="Account" component={AccountScreen} />
          <AppStack.Screen name="Addresses" component={AddressesScreen} />
          <AppStack.Screen name="Wishlist" component={WishlistScreen} />
          <AppStack.Screen name="Settings" component={SettingsScreen} />
        </AppStack.Navigator>
      ) : (
        <AuthStack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        >
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
          <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  splashBadge: {
    width: 72,
    height: 72,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashTitle: {
    marginTop: spacing.md,
    fontSize: 28,
    fontWeight: '700',
    color: colors.white,
  },
  splashLoader: {
    marginTop: spacing.xl,
  },
  splashSubtitle: {
    marginTop: spacing.md,
    fontSize: 13,
    color: colors.skySoft,
  },
});
