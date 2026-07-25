import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface StatCardProps {
  label: string;
  value: string | number;
  subLabel?: string;
  accentColor?: string;
  icon?: React.ReactNode;
  index?: number;
}

export function StatCard({ label, value, subLabel, accentColor, icon, index = 0 }: StatCardProps) {
  const colors = useColors();
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 80).springify()}
      style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
    >
      {icon && (
        <View style={[styles.iconWrap, { backgroundColor: accentColor ? accentColor + '1A' : colors.muted }]}>
          {icon}
        </View>
      )}
      <Text style={[styles.value, { color: accentColor ?? colors.foreground }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.mutedForeground }]}>{label}</Text>
      {subLabel ? <Text style={[styles.sub, { color: colors.mutedForeground }]}>{subLabel}</Text> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    minWidth: 80,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  value: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    lineHeight: 16,
  },
  sub: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
});
