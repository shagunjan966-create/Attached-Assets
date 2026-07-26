import React from 'react';
import { Platform, StyleSheet, View, useColorScheme } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { Tabs } from 'expo-router';
import { Icon, Label, Badge, NativeTabs } from 'expo-router/unstable-native-tabs';
import { SymbolView } from 'expo-symbols';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';

// ─── Native (Liquid Glass) tab layout ─────────────────────────────────────────
function NativeTabLayout({ isAdmin }: { isAdmin: boolean }) {
  const { unreadCount } = useApp();
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: 'house', selected: 'house.fill' }} />
        <Label>Dashboard</Label>
      </NativeTabs.Trigger>

      {isAdmin && (
        <NativeTabs.Trigger name="teachers">
          <Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} />
          <Label>Teachers</Label>
        </NativeTabs.Trigger>
      )}

      {isAdmin && (
        <NativeTabs.Trigger name="attendance">
          <Icon sf={{ default: 'checkmark.circle', selected: 'checkmark.circle.fill' }} />
          <Label>Attendance</Label>
        </NativeTabs.Trigger>
      )}

      <NativeTabs.Trigger name="calendar">
        <Icon sf={{ default: 'calendar', selected: 'calendar' }} />
        <Label>Calendar</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="more">
        <Icon sf={{ default: 'ellipsis.circle', selected: 'ellipsis.circle.fill' }} />
        <Label>More</Label>
        {unreadCount > 0 && <Badge>{unreadCount > 9 ? '9+' : String(unreadCount)}</Badge>}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

// ─── Classic tab layout ────────────────────────────────────────────────────────
function ClassicTabLayout({ isAdmin }: { isAdmin: boolean }) {
  const colors = useColors();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';
  const { unreadCount } = useApp();

  const tabIcon = (
    sfName: string,
    featherName: keyof typeof Feather.glyphMap,
    color: string,
  ) =>
    isIOS ? (
      <SymbolView name={sfName} tintColor={color} size={22} />
    ) : (
      <Feather name={featherName} size={22} color={color} />
    );

  // Tabs to hide for non-admin users
  const hiddenTab = { tabBarButton: () => null, tabBarStyle: { display: 'none' } };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: isIOS ? 'transparent' : colors.background,
          borderTopWidth: isWeb ? 1 : StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
          elevation: 0,
          ...(isWeb ? { height: 84 } : {}),
        },
        tabBarLabelStyle: { fontSize: 10, fontFamily: 'Inter_500Medium', marginBottom: 2 },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView
              intensity={90}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          ) : isWeb ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
          ) : null,
      }}
    >
      {/* Dashboard — everyone */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => tabIcon('house.fill', 'home', color),
        }}
      />

      {/* Teachers — admin only */}
      <Tabs.Screen
        name="teachers"
        options={
          isAdmin
            ? {
                title: 'Teachers',
                tabBarIcon: ({ color }) => tabIcon('person.2.fill', 'users', color),
              }
            : { ...hiddenTab, title: 'Teachers' }
        }
      />

      {/* Attendance — admin only */}
      <Tabs.Screen
        name="attendance"
        options={
          isAdmin
            ? {
                title: 'Attendance',
                tabBarIcon: ({ color }) => tabIcon('checkmark.circle.fill', 'check-circle', color),
              }
            : { ...hiddenTab, title: 'Attendance' }
        }
      />

      {/* Calendar — everyone */}
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ color }) => tabIcon('calendar', 'calendar', color),
        }}
      />

      {/* More — everyone */}
      <Tabs.Screen
        name="more"
        options={{
          title: 'More',
          tabBarIcon: ({ color }) => tabIcon('ellipsis.circle.fill', 'more-horizontal', color),
          tabBarBadge: unreadCount > 0 ? (unreadCount > 9 ? '9+' : unreadCount) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.destructive, fontSize: 10 },
        }}
      />
    </Tabs>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function TabLayout() {
  const { isAdmin } = useAuth();
  if (isLiquidGlassAvailable()) return <NativeTabLayout isAdmin={isAdmin} />;
  return <ClassicTabLayout isAdmin={isAdmin} />;
}
