import { ORDER_TRACKING_STEPS, type OrderStatus } from '@aquapure/shared';
import { colors } from '../theme/tokens';

export interface TrackingStepState {
  key: (typeof ORDER_TRACKING_STEPS)[number];
  label: string;
  completed: boolean;
  current: boolean;
}

const STEP_LABELS: Record<(typeof ORDER_TRACKING_STEPS)[number], string> = {
  pending: 'Order Placed',
  confirmed: 'Order Confirmed',
  processing: 'Processing / Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
};

export const STATUS_BADGE_STYLES: Record<OrderStatus, { bg: string; text: string }> = {
  pending: { bg: '#FEF3C7', text: '#B45309' },
  confirmed: { bg: colors.skySoft, text: colors.aquaDark },
  processing: { bg: '#E0F2FE', text: '#0369A1' },
  shipped: { bg: '#EDE9FE', text: '#6D28D9' },
  dispatched: { bg: '#EDE9FE', text: '#6D28D9' },
  out_for_delivery: { bg: '#FFEDD5', text: '#C2410C' },
  delivered: { bg: colors.successBg, text: colors.successText },
  cancelled: { bg: colors.errorBg, text: colors.errorText },
};

export function normalizeOrderStatus(status: OrderStatus): OrderStatus {
  return status === 'dispatched' ? 'shipped' : status;
}

export function formatOrderStatusLabel(status: OrderStatus): string {
  if (status === 'processing') {
    return 'PROCESSING / PACKED';
  }
  return status.replace(/_/g, ' ').toUpperCase();
}

export function formatEstimatedDelivery(
  estimatedDelivery?: string | null
): string | null {
  if (!estimatedDelivery || typeof estimatedDelivery !== 'string') {
    return null;
  }
  const trimmed = estimatedDelivery.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getOrderTrackingTimeline(status: OrderStatus): {
  isCancelled: boolean;
  steps: TrackingStepState[];
} {
  const normalized = normalizeOrderStatus(status);
  if (normalized === 'cancelled') {
    return {
      isCancelled: true,
      steps: ORDER_TRACKING_STEPS.map((key) => ({
        key,
        label: STEP_LABELS[key],
        completed: false,
        current: false,
      })),
    };
  }

  const activeIndex = ORDER_TRACKING_STEPS.indexOf(
    normalized as (typeof ORDER_TRACKING_STEPS)[number]
  );
  const resolvedIndex = activeIndex >= 0 ? activeIndex : 0;

  return {
    isCancelled: false,
    steps: ORDER_TRACKING_STEPS.map((key, index) => ({
      key,
      label: STEP_LABELS[key],
      completed: index <= resolvedIndex,
      current: index === resolvedIndex,
    })),
  };
}
