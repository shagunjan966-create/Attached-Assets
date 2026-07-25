import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { useColorScheme } from 'react-native';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightElement?: React.ReactNode;
  transparent?: boolean;
}

export function Header({ title, subtitle, showBack, rightElement, transparent }: HeaderProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isIOS = Platform.OS === 'ios';
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const bg = transparent ? 'transparent' : colors.background;
  const content = (
    <View style={[styles.inner, { paddingTop: topPad + 8 }]}>
      {showBack ? (
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
      ) : <View style={styles.placeholder} />}
      <View style={styles.center}>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{subtitle}</Text> : null}
      </View>
      <View style={styles.right}>{rightElement ?? <View style={styles.placeholder} />}</View>
    </View>
  );

  if (isIOS && transparent) {
    return (
      <BlurView
        intensity={80}
        tint={colorScheme === 'dark' ? 'dark' : 'light'}
        style={[styles.container, { backgroundColor: 'transparent' }]}
      >
        {content}
      </BlurView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: bg, borderBottomColor: colors.border }]}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  backBtn: { padding: 4, width: 36 },
  placeholder: { width: 36 },
  center: { flex: 1, alignItems: 'center' },
  title: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  subtitle: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  right: { width: 36, alignItems: 'flex-end' },
});
