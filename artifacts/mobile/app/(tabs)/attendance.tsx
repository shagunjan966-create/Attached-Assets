import React, { useMemo, useState } from 'react';
import {
  Alert,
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
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import { AttendanceBadge } from '@/components/ui/Badge';
import { Feather } from '@expo/vector-icons';
import { formatDate, formatTime, today } from '@/utils/helpers';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Teacher } from '@/types';

export default function AttendanceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, isAdmin } = useAuth();
  const { teachers, attendance, checkIn, checkOut } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const todayStr = today();
  const todayRecords = attendance.filter(r => r.date === todayStr);

  const displayTeachers = isAdmin
    ? teachers.filter(t => t.isActive)
    : teachers.filter(t => t.teacherId === user?.teacherId);

  const handleCheckIn = async (teacherId: string) => {
    const existing = todayRecords.find(r => r.teacherId === teacherId);
    if (existing?.checkIn) return;
    setLoadingId(teacherId);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await checkIn(teacherId);
    setLoadingId(null);
  };

  const handleCheckOut = async (teacherId: string) => {
    const existing = todayRecords.find(r => r.teacherId === teacherId);
    if (!existing?.checkIn || existing?.checkOut) return;
    setLoadingId(teacherId);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await checkOut(teacherId);
    setLoadingId(null);
  };

  const stats = useMemo(() => {
    const present = todayRecords.filter(r => ['present', 'late', 'half-day'].includes(r.status)).length;
    const absent = todayRecords.filter(r => r.status === 'absent').length;
    const late = todayRecords.filter(r => r.status === 'late').length;
    return { present, absent, late };
  }, [todayRecords]);

  const renderItem = ({ item: teacher, index }: { item: Teacher; index: number }) => {
    const record = todayRecords.find(r => r.teacherId === teacher.id);
    const hasCheckedIn = !!record?.checkIn;
    const hasCheckedOut = !!record?.checkOut;
    const isLoading = loadingId === teacher.id;

    return (
      <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.shadow }]}>
          <Avatar name={teacher.fullName} photoUri={teacher.photoUri} size={44} />
          <View style={styles.info}>
            <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
              {teacher.fullName}
            </Text>
            <Text style={[styles.sub, { color: colors.mutedForeground }]}>
              {teacher.subject}
            </Text>
            {hasCheckedIn && (
              <View style={styles.timeRow}>
                <View style={styles.timeItem}>
                  <Feather name="log-in" size={11} color={colors.success} />
                  <Text style={[styles.timeText, { color: colors.success }]}>
                    {formatTime(record?.checkIn)}
                  </Text>
                </View>
                {hasCheckedOut && (
                  <View style={styles.timeItem}>
                    <Feather name="log-out" size={11} color={colors.mutedForeground} />
                    <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                      {formatTime(record?.checkOut)}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
          <View style={styles.right}>
            {record ? (
              <AttendanceBadge status={record.status} size="sm" />
            ) : null}
            <View style={styles.btnRow}>
              {!hasCheckedIn ? (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.successLight }]}
                  onPress={() => handleCheckIn(teacher.id)}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  <Feather name="log-in" size={14} color={colors.success} />
                  <Text style={[styles.btnText, { color: colors.success }]}>In</Text>
                </TouchableOpacity>
              ) : !hasCheckedOut ? (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#FEF3C7' }]}
                  onPress={() => handleCheckOut(teacher.id)}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  <Feather name="log-out" size={14} color="#D97706" />
                  <Text style={[styles.btnText, { color: '#D97706' }]}>Out</Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.doneBtn, { backgroundColor: colors.muted }]}>
                  <Feather name="check" size={14} color={colors.mutedForeground} />
                </View>
              )}
            </View>
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Attendance</Text>
        <Text style={[styles.dateStr, { color: colors.mutedForeground }]}>{formatDate(todayStr)}</Text>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Present', value: stats.present, color: colors.success },
            { label: 'Late', value: stats.late, color: '#D97706' },
            { label: 'Absent', value: stats.absent, color: colors.destructive },
          ].map((s, i) => (
            <View key={i} style={[styles.statPill, { backgroundColor: s.color + '18' }]}>
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: s.color }]}>{s.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <FlatList<Teacher>
        data={displayTeachers}
        keyExtractor={t => t.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: Platform.OS === 'web' ? 120 : 100 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 22, fontFamily: 'Inter_700Bold', marginBottom: 2 },
  dateStr: { fontSize: 13, fontFamily: 'Inter_400Regular', marginBottom: 14 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  statValue: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    borderRadius: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    gap: 12,
  },
  info: { flex: 1 },
  name: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  sub: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  timeRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  timeItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  timeText: { fontSize: 11, fontFamily: 'Inter_500Medium' },
  right: { alignItems: 'flex-end', gap: 8 },
  btnRow: { flexDirection: 'row', gap: 6 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  btnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  doneBtn: { width: 36, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
