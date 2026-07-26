import React, { useEffect, useMemo, useState } from 'react';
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
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import { AttendanceBadge } from '@/components/ui/Badge';
import { Feather } from '@expo/vector-icons';
import { formatDate, formatTime, today } from '@/utils/helpers';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Teacher } from '@/types';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

export default function AttendanceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { teachers, attendance, checkIn, checkOut } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Hard block — non-admins cannot access this screen
  useEffect(() => {
    if (!isAdmin) {
      router.replace('/(tabs)');
    }
  }, [isAdmin]);

  const todayStr = today();
  const todayRecords = attendance.filter(r => r.date === todayStr);
  const activeTeachers = teachers.filter(t => t.isActive);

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
    const notMarked = activeTeachers.filter(t => !todayRecords.find(r => r.teacherId === t.id)).length;
    return { present, absent, late, notMarked };
  }, [todayRecords, activeTeachers]);

  if (!isAdmin) return null;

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
            {record ? <AttendanceBadge status={record.status} size="sm" /> : (
              <View style={[styles.notMarked, { backgroundColor: colors.muted }]}>
                <Text style={[styles.notMarkedText, { color: colors.mutedForeground }]}>—</Text>
              </View>
            )}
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
      <LinearGradient colors={['#1B2A4A', '#243B68']} style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Text style={styles.title}>Attendance</Text>
        <Text style={styles.dateStr}>{formatDate(todayStr)}</Text>

        <View style={styles.statsRow}>
          {[
            { label: 'Present', value: stats.present, color: '#10B981' },
            { label: 'Late', value: stats.late, color: '#F59E0B' },
            { label: 'Absent', value: stats.absent, color: '#EF4444' },
            { label: 'Pending', value: stats.notMarked, color: 'rgba(255,255,255,0.5)' },
          ].map((s, i) => (
            <View key={i} style={[styles.statPill, { backgroundColor: s.color + '22' }]}>
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: s.color }]}>{s.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <FlatList<Teacher>
        data={activeTeachers}
        keyExtractor={t => t.id}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: Platform.OS === 'web' ? 120 : 100,
        }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No teachers yet</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Add teachers from the Teachers tab to mark attendance
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 18 },
  title: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFFFFF', marginBottom: 2 },
  dateStr: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.6)', marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  statPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  statValue: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, fontFamily: 'Inter_500Medium' },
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
  notMarked: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  notMarkedText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 32, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  emptySub: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
});
