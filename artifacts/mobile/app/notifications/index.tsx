import React from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'expo-router';
import { AppNotification } from '@/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { Feather } from '@expo/vector-icons';
import { formatDate } from '@/utils/helpers';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

function notifIcon(type: AppNotification['type']): { icon: keyof typeof Feather.glyphMap; color: string } {
  switch (type) {
    case 'late': return { icon: 'clock', color: '#D97706' };
    case 'missed-checkin': return { icon: 'x-circle', color: '#DC2626' };
    case 'missed-checkout': return { icon: 'log-out', color: '#EA580C' };
    case 'leave-approved': return { icon: 'check-circle', color: '#059669' };
    case 'leave-rejected': return { icon: 'x-circle', color: '#DC2626' };
    case 'reminder': return { icon: 'bell', color: '#2563EB' };
    case 'summary': return { icon: 'bar-chart-2', color: '#7C3AED' };
    default: return { icon: 'bell', color: '#64748B' };
  }
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { notifications, markNotificationRead, markAllNotificationsRead, unreadCount } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const renderItem = ({ item: n, index }: { item: AppNotification; index: number }) => {
    const { icon, color } = notifIcon(n.type);
    return (
      <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
        <TouchableOpacity
          style={[
            styles.notifItem,
            {
              backgroundColor: n.isRead ? colors.card : colors.primary + '08',
              borderLeftColor: n.isRead ? colors.card : color,
              shadowColor: colors.shadow,
            },
          ]}
          onPress={async () => {
            if (!n.isRead) {
              await Haptics.selectionAsync();
              await markNotificationRead(n.id);
            }
          }}
          activeOpacity={0.75}
        >
          <View style={[styles.iconWrap, { backgroundColor: color + '18' }]}>
            <Feather name={icon} size={20} color={color} />
          </View>
          <View style={styles.notifContent}>
            <View style={styles.notifTop}>
              <Text style={[styles.notifTitle, { color: colors.foreground }]} numberOfLines={1}>
                {n.title}
              </Text>
              {!n.isRead && <View style={[styles.unreadDot, { backgroundColor: color }]} />}
            </View>
            <Text style={[styles.notifMsg, { color: colors.mutedForeground }]} numberOfLines={3}>
              {n.message}
            </Text>
            <Text style={[styles.notifTime, { color: colors.mutedForeground }]}>
              {formatDate(n.createdAt.split('T')[0])}
            </Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.title, { color: colors.foreground }]}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.destructive }]}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            onPress={async () => {
              await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              await markAllNotificationsRead();
            }}
          >
            <Text style={[styles.markAll, { color: colors.accent }]}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList<AppNotification>
        data={notifications}
        keyExtractor={n => n.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: Platform.OS === 'web' ? 120 : 60 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="bell"
            title="No notifications"
            subtitle="You're all caught up! Notifications will appear here."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 10 },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  markAll: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginHorizontal: 16,
    marginVertical: 4,
    padding: 14,
    borderRadius: 14,
    borderLeftWidth: 3,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  notifContent: { flex: 1 },
  notifTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  notifTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 6 },
  notifMsg: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18, marginBottom: 6 },
  notifTime: { fontSize: 11, fontFamily: 'Inter_400Regular' },
});
