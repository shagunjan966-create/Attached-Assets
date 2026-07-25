import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Avatar } from './ui/Avatar';
import { LeaveTypeBadge, LeaveStatusBadge } from './ui/Badge';
import { LeaveRequest, Teacher } from '@/types';
import { formatDate, dateDiffDays } from '@/utils/helpers';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface LeaveCardProps {
  leave: LeaveRequest;
  teacher?: Teacher;
  onPress?: () => void;
  index?: number;
  actions?: React.ReactNode;
}

export function LeaveCard({ leave, teacher, onPress, index = 0, actions }: LeaveCardProps) {
  const colors = useColors();
  const days = dateDiffDays(leave.startDate, leave.endDate);

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
        onPress={onPress}
        activeOpacity={onPress ? 0.75 : 1}
      >
        <View style={styles.top}>
          {teacher && <Avatar name={teacher.fullName} photoUri={teacher.photoUri} size={40} />}
          <View style={styles.info}>
            {teacher && (
              <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
                {teacher.fullName}
              </Text>
            )}
            <View style={styles.badges}>
              <LeaveTypeBadge type={leave.type} />
              <View style={{ width: 6 }} />
              <LeaveStatusBadge status={leave.status} />
            </View>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.dateRow}>
          <View style={styles.dateItem}>
            <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>From</Text>
            <Text style={[styles.dateValue, { color: colors.foreground }]}>
              {formatDate(leave.startDate)}
            </Text>
          </View>
          <View style={[styles.daySep, { backgroundColor: colors.muted }]}>
            <Text style={[styles.dayCount, { color: colors.primary }]}>
              {days}d
            </Text>
          </View>
          <View style={styles.dateItem}>
            <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>To</Text>
            <Text style={[styles.dateValue, { color: colors.foreground }]}>
              {formatDate(leave.endDate)}
            </Text>
          </View>
        </View>

        {leave.reason ? (
          <Text style={[styles.reason, { color: colors.mutedForeground }]} numberOfLines={2}>
            {leave.reason}
          </Text>
        ) : null}

        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 5,
    borderRadius: 16,
    padding: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  info: { flex: 1 },
  name: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginBottom: 6 },
  badges: { flexDirection: 'row', alignItems: 'center' },
  divider: { height: 1, marginVertical: 12 },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateItem: { flex: 1 },
  dateLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', marginBottom: 2 },
  dateValue: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  daySep: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  dayCount: { fontSize: 13, fontFamily: 'Inter_700Bold' },
  reason: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
});
