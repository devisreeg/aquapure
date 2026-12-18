import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ProductCategory } from '@aquapure/shared';
import { colors, radii } from '../theme/tokens';
import { LOCAL_PRODUCT_IMAGES } from './productImageMap';

interface ProductImageProps {
  productId?: string;
  imageUrl?: string;
  category: ProductCategory;
  size?: 'thumb' | 'card' | 'hero';
  style?: StyleProp<ViewStyle>;
}

const CATEGORY_ICON_MAP: Record<ProductCategory, keyof typeof Ionicons.glyphMap> = {
  RO: 'water',
  UV: 'sunny-outline',
  UF: 'funnel-outline',
  'RO + UV': 'sparkles-outline',
  'Water Dispensers': 'cube-outline',
  Accessories: 'construct-outline',
};

export function ProductImage({
  productId,
  imageUrl,
  category,
  size = 'card',
  style,
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);
  const [hasRemoteError, setHasRemoteError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const trimmedUrl = imageUrl?.trim() ?? '';
  const localImage = productId ? LOCAL_PRODUCT_IMAGES[productId] : undefined;
  const imageSource =
    trimmedUrl && !hasRemoteError ? { uri: trimmedUrl } : localImage;
  const showImage = Boolean(imageSource) && !hasError;

  useEffect(() => {
    setHasError(false);
    setHasRemoteError(false);
    setIsLoading(Boolean(trimmedUrl || localImage));
  }, [trimmedUrl, productId]);

  const iconSize = size === 'hero' ? 64 : size === 'card' ? 38 : 26;

  return (
    <View style={[styles.container, styles[size], style]}>
      {showImage ? (
        <>
          <Image
            source={imageSource!}
            style={styles.image}
            resizeMode="cover"
            onLoadStart={() => setIsLoading(true)}
            onLoadEnd={() => setIsLoading(false)}
            onError={() => {
              if (trimmedUrl && !hasRemoteError && localImage) {
                setHasRemoteError(true);
              } else {
                setHasError(true);
              }
              setIsLoading(false);
            }}
            accessibilityLabel={`${category} product image`}
          />
          {isLoading ? (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={colors.aquaDark} />
            </View>
          ) : null}
        </>
      ) : (
        <View style={styles.fallback}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={CATEGORY_ICON_MAP[category] ?? 'water'}
              size={iconSize}
              color={colors.aquaDark}
            />
          </View>
          {size === 'hero' && (
            <Text style={styles.fallbackLabel}>{category}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.skySoft,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radii.md,
  },
  card: {
    width: 104,
    height: 116,
    borderRadius: radii.md,
  },
  hero: {
    width: '100%',
    height: 250,
    borderRadius: radii.lg,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.skySoft,
  },
  fallback: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.skySoft,
  },
  iconCircle: {
    padding: 12,
    borderRadius: radii.full,
    backgroundColor: 'rgba(19, 184, 200, 0.12)',
  },
  fallbackLabel: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
    color: colors.navyMid,
    letterSpacing: 0.4,
  },
});
