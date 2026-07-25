import React, { useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'expo-router';
import { Avatar } from '@/components/ui/Avatar';
import { BarChart } from '@/components/SimpleChart';
import { Feather } from '@expo/vector-icons';
import { formatDate, calcTeacherStats, today, getMonthDates } from '@/utils/helpers';
import Animated, { FadeInDown } from 'react-native-reanimated';

type Period = 'daily' | 'weekly' | 'monthly';

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { teachers, attendance, leaves } = useApp();
  const [period, setPeriod] = useState<Period>('monthly');
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const now = new Date();
  const todayStr = today();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const periodDates = useMemo(() => {
    if (period === 'daily') {
      return [todayStr];
    } else if (period === 'weekly') {
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return d.toISOString().split('T')[0];
      });
    } else {
      return getMonthDates(currentYear, currentMonth);
    }
  }, [period, todayStr, currentMonth, currentYear]);

  const periodAttendance = useMemo(
    () => attendance.filter(r => periodDates.includes(r.date)),
    [attendance, periodDates],
  );

  const summary = useMemo(() => {
    const presentDays = periodAttendance.filter(r => r.status === 'present').length;
    const lateDays = periodAttendance.filter(r => r.status === 'late').length;
    const absentDays = periodAttendance.filter(r => r.status === 'absent').length;
    const halfDays = periodAttendance.filter(r => r.status === 'half-day').length;
    const onLeaveDays = periodAttendance.filter(r => r.status === 'on-leave').length;
    const total = periodAttendance.length;
    const attended = presentDays + lateDays + halfDays;
    const avgPct = total > 0 ? Math.round((attended / total) * 100) : 0;
    return { presentDays, lateDays, absentDays, halfDays, onLeaveDays, total, avgPct };
  }, [periodAttendance]);

  const teacherStats = useMemo(
    () =>
      teachers
        .filter(t => t.isActive)
        .map(teacher => {
          const recs = periodAttendance.filter(r => r.teacherId === teacher.id);
          const stats = calcTeacherStats(recs);
          return { teacher, stats };
        })
        .sort((a, b) => b.stats.attendancePercentage - a.stats.attendancePercentage),
    [teachers, periodAttendance],
  );

  // Monthly chart for last 12 months
  const monthlyChart = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(currentYear, currentMonth - (5 - i), 1);
      const dates = getMonthDates(d.getFullYear(), d.getMonth());
      const recs = attendance.filter(r => dates.includes(r.date) && ['present', 'late', 'half-day'].includes(r.status));
      return {
        label: MONTH_NAMES[d.getMonth()],
        value: recs.length,
        color: colors.accent,
      };
    });
  }, [attendance, currentMonth, currentYear, colors.accent]);

  const periodLabels: { key: Period; label: string }[] = [
    { key: 'daily', label: 'Today' },
    { key: 'weekly', label: 'This Week' },
    { key: 'monthly', label: 'This Month' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Reports</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 120 : 60, paddingTop: 16 }}
      >
        {/* Period selector */}
        <View style={[styles.periodRow, { paddingHorizontal: 16 }]}>
          {periodLabels.map(p => (
            <TouchableOpacity
              key={p.key}
              style={[
                styles.periodBtn,
                period === p.key
                  ? { backgroundColor: colors.primary }
                  : { backgroundColor: colors.muted },
              ]}
              onPress={() => setPeriod(p.key)}
            >
              <Text style={[
                styles.periodText,
                { color: period === p.key ? colors.primaryForeground : colors.mutedForeground },
              ]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Summary stats */}
        <Animated.View
          entering={FadeInDown.delay(100).springify()}
          style={[styles.summaryCard, { backgroundColor: colors.card, marginHorizontal: 16 }]}
        >
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Summary</Text>
          <View style={styles.summaryGrid}>
            {[
              { label: 'Present', value: summary.presentDays, color: colors.success },
              { label: 'Late', value: summary.lateDays, color: '#D97706' },
              { label: 'Absent', value: summary.absentDays, color: colors.destructive },
              { label: 'Half Day', value: summary.halfDays, color: '#2563EB' },
              { label: 'On Leave', value: summary.onLeaveDays, color: '#7C3AED' },
              { label: 'Avg Att.', value: `${summary.avgPct}%`, color: colors.accent },
            ].map((s, i) => (
              <View key={i} style={[styles.summaryItem, { borderColor: colors.border }]}>
                <Text style={[styles.summaryValue, { color: s.color }]}>{s.value}</Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Monthly trend chart */}
        <Animated.View
          entering={FadeInDown.delay(200).springify()}
          style={[styles.chartCard, { backgroundColor: colors.card, marginHorizontal: 16 }]}
        >
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>6-Month Attendance Trend</Text>
          <BarChart data={monthlyChart} height={150} />
        </Animated.View>

        {/* Teacher-wise breakdown */}
        <Animated.View entering={FadeInDown.delay(300).springify()} style={{ marginHorizontal: 16, marginTop: 16 }}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Teacher-wise Breakdown</Text>
        </Animated.View>

        {teacherStats.map(({ teacher, stats }, i) => (
          <Animated.View
            key={teacher.id}
            entering={FadeInDown.delay(350 + i * 50).springify()}
            style={[styles.teacherRow, { backgroundColor: colors.card, marginHorizontal: 16, borderColor: colors.border }]}
          >
            <Avatar name={teacher.fullName} photoUri={teacher.photoUri} size={40} />
            <View style={styles.teacherInfo}>
              <Text style={[styles.teacherName, { color: colors.foreground }]} numberOfLines={1}>
                {teacher.fullName}
              </Text>
              <Text style={[styles.teacherSub, { color: colors.mutedForeground }]}>
                P: {stats.presentDays} · L: {stats.lateDays} · A: {stats.absentDays}
              </Text>
              {/* Progress bar */}
              <View style={[styles.barBg, { backgroundColor: colors.muted }]}>
                <View style={[styles.barFill, {
                  width: `${stats.attendancePercentage}%` as any,
                  backgroundColor: stats.attendancePercentage >= 90 ? colors.success
                    : stats.attendancePercentage >= 75 ? '#D97706'
                    : colors.destructive,
                }]} />
              </View>
            </View>
            <Text style={[styles.pct, {
              color: stats.attendancePercentage >= 90 ? colors.success
                : stats.attendancePercentage >= 75 ? '#D97706'
                : colors.destructive,
            }]}>
              {stats.attendancePercentage}%
            </Text>
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  title: { flex: 1, fontSize: 18, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  periodRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  periodBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  periodText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  summaryCard: { borderRadius: 16, padding: 16, marginBottom: 14 },
  sectionTitle: { fontSize: 15, fontFamily: 'Inter_700Bold', marginBottom: 14 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  summaryItem: { width: '33.33%', alignItems: 'center', padding: 10, borderWidth: StyleSheet.hairlineWidth },
  summaryValue: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  summaryLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2, textAlign: 'center' },
  chartCard: { borderRadius: 16, padding: 16, marginBottom: 14 },
  teacherRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, marginBottom: 6, borderWidth: 1 },
  teacherInfo: { flex: 1 },
  teacherName: { fontSize: 14, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  teacherSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginBottom: 6 },
  barBg: { height: 4, borderRadius: 2, width: '100%' },
  barFill: { height: 4, borderRadius: 2 },
  pct: { fontSize: 15, fontFamily: 'Inter_700Bold', minWidth: 42, textAlign: 'right' },
});
