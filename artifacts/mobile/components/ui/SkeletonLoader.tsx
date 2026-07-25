import React, { useEffect } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { useColors } from '@/hooks/useColors';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width = '100%', height = 20, borderRadius = 8, style }: SkeletonProps) {
  const colors = useColors();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
  }, [progress]);

  const animStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.muted, colors.border],
    ),
  }));

  return (
    <Animated.View
      style={[animStyle, { width: width as number, height, borderRadius }, style]}
    />
  );
}

export function TeacherCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width={48} height={48} borderRadius={24} />
      <View style={styles.info}>
        <Skeleton height={16} style={{ marginBottom: 8, width: '60%' }} />
        <Skeleton height={13} style={{ width: '40%' }} />
      </View>
      <Skeleton width={70} height={28} borderRadius={20} />
    </View>
  );
}

export function DashboardSkeleton() {
  return (
    <View style={styles.dashWrap}>
      <View style={styles.row}>
        {[0, 1].map(i => (
          <Skeleton key={i} width={undefined} height={90} borderRadius={16} style={[styles.flex, styles.mx4]} />
        ))}
      </View>
      <View style={[styles.row, styles.mt8]}>
        {[0, 1].map(i => (
          <Skeleton key={i} width={undefined} height={90} borderRadius={16} style={[styles.flex, styles.mx4]} />
        ))}
      </View>
      <Skeleton height={180} borderRadius={16} style={styles.mt16} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  info: { flex: 1 },
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
  mx4: { marginHorizontal: 4 },
  mt8: { marginTop: 8 },
  mt16: { marginTop: 16 },
  dashWrap: { padding: 16 },
});
