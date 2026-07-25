import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/ui/Avatar';
import { AttendanceBadge } from '@/components/ui/Badge';
import { BarChart } from '@/components/SimpleChart';
import { EmptyState } from '@/components/ui/EmptyState';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { calcTeacherStats, formatDate, formatTime, getMonthDates, today } from '@/utils/helpers';
import * as Haptics from 'expo-haptics';

export default function TeacherProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { teachers, attendance, leaves, deleteTeacher } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const teacher = teachers.find(t => t.id === id);
  const [activeTab, setActiveTab] = useState<'overview' | 'attendance' | 'leaves'>('overview');

  const teacherAtt = useMemo(
    () => attendance.filter(r => r.teacherId === id).sort((a, b) => b.date.localeCompare(a.date)),
    [attendance, id],
  );
  const teacherLeaves = useMemo(
    () => leaves.filter(l => l.teacherId === id),
    [leaves, id],
  );
  const stats = useMemo(() => calcTeacherStats(teacherAtt), [teacherAtt]);

  // Last 7 days chart
  const last7 = useMemo(() => {
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });
    return dates.map(date => {
      const r = teacherAtt.find(a => a.date === date);
      const dayName = new Date(date).toLocaleDateString('en', { weekday: 'short' });
      const color = r?.status === 'present' ? colors.success
        : r?.status === 'late' ? '#D97706'
        : r?.status === 'absent' ? colors.destructive
        : colors.muted;
      return { label: dayName, value: r ? 1 : 0, color };
    });
  }, [teacherAtt, colors]);

  if (!teacher) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <EmptyState icon="user" title="Teacher not found" />
      </View>
    );
  }

  const handleDelete = () => {
    Alert.alert(
      'Remove Teacher',
      `Are you sure you want to remove ${teacher.fullName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await deleteTeacher(teacher.id);
            router.back();
          },
        },
      ],
    );
  };

  const statItems = [
    { label: 'Present', value: stats.presentDays, color: colors.success },
    { label: 'Late', value: stats.lateDays, color: '#D97706' },
    { label: 'Absent', value: stats.absentDays, color: colors.destructive },
    { label: 'Half Day', value: stats.halfDays, color: '#2563EB' },
    { label: 'On Leave', value: stats.onLeaveDays, color: '#7C3AED' },
    { label: 'Attendance', value: `${stats.attendancePercentage}%`, color: colors.success },
  ];

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'attendance', label: 'Attendance' },
    { key: 'leaves', label: 'Leaves' },
  ] as const;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.heroHeader, { paddingTop: topPad + 8, backgroundColor: '#1B2A4A' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        {isAdmin && (
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerActionBtn}
              onPress={() => router.push({ pathname: '/teacher/add', params: { editId: id } })}
            >
              <Feather name="edit-2" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerActionBtn} onPress={handleDelete}>
              <Feather name="trash-2" size={18} color="#EF4444" />
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.heroProfile}>
          <Avatar name={teacher.fullName} photoUri={teacher.photoUri} size={72} />
          <Text style={styles.heroName}>{teacher.fullName}</Text>
          <Text style={styles.heroSub}>{teacher.subject} · {teacher.teacherId}</Text>
          <View style={[styles.statusPill, { backgroundColor: teacher.isActive ? '#10B981' : '#EF4444' }]}>
            <Text style={styles.statusPillText}>{teacher.isActive ? 'Active' : 'Inactive'}</Text>
          </View>
        </View>
      </View>

      {/* Tabs */}
      <View style={[styles.tabRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        {tabs.map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, activeTab === t.key && { borderBottomColor: colors.accent, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab(t.key)}
          >
            <Text style={[styles.tabText, { color: activeTab === t.key ? colors.accent : colors.mutedForeground }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 16 }}
      >
        {activeTab === 'overview' && (
          <View style={{ paddingHorizontal: 16, gap: 14 }}>
            {/* Stats grid */}
            <View style={[styles.statsGrid, { backgroundColor: colors.card }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Performance Stats</Text>
              <View style={styles.statItems}>
                {statItems.map((s, i) => (
                  <View key={i} style={[styles.statItem, { borderColor: colors.border }]}>
                    <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                    <Text style={[styles.statLabel2, { color: colors.mutedForeground }]}>{s.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Last 7 days chart */}
            <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Last 7 Days</Text>
              <BarChart data={last7} height={120} showValues={false} />
            </View>

            {/* Info card */}
            <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Personal Details</Text>
              {[
                { icon: 'phone' as const, label: 'Phone', value: teacher.phone },
                { icon: 'mail' as const, label: 'Email', value: teacher.email },
                { icon: 'book' as const, label: 'Qualification', value: teacher.qualification },
                { icon: 'briefcase' as const, label: 'Experience', value: `${teacher.experience} years` },
                { icon: 'calendar' as const, label: 'Joined', value: formatDate(teacher.joiningDate) },
                { icon: 'user-check' as const, label: 'Status', value: teacher.employmentStatus },
                { icon: 'map-pin' as const, label: 'Address', value: teacher.address },
              ].map((row, i) => (
                <View key={i} style={[styles.infoRow, { borderBottomColor: colors.border }]}>
                  <Feather name={row.icon} size={14} color={colors.mutedForeground} />
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{row.label}</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]} numberOfLines={2}>{row.value}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {activeTab === 'attendance' && (
          <View style={{ paddingHorizontal: 16 }}>
            {teacherAtt.length === 0 ? (
              <EmptyState icon="clock" title="No attendance records" />
            ) : (
              teacherAtt.slice(0, 30).map(r => (
                <View
                  key={r.id}
                  style={[styles.attRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.attDate, { color: colors.foreground }]}>{formatDate(r.date)}</Text>
                    <View style={styles.attTimes}>
                      {r.checkIn && (
                        <Text style={[styles.attTime, { color: colors.success }]}>
                          In: {formatTime(r.checkIn)}
                        </Text>
                      )}
                      {r.checkOut && (
                        <Text style={[styles.attTime, { color: colors.mutedForeground }]}>
                          Out: {formatTime(r.checkOut)}
                        </Text>
                      )}
                    </View>
                  </View>
                  <AttendanceBadge status={r.status} size="sm" />
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'leaves' && (
          <View style={{ paddingHorizontal: 16 }}>
            {teacherLeaves.length === 0 ? (
              <EmptyState icon="calendar" title="No leave records" />
            ) : (
              teacherLeaves.map(l => (
                <View key={l.id} style={[styles.leaveRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.leaveType, { color: colors.foreground }]}>{l.type.toUpperCase()}</Text>
                    <Text style={[styles.leaveDates, { color: colors.mutedForeground }]}>
                      {formatDate(l.startDate)} – {formatDate(l.endDate)}
                    </Text>
                    <Text style={[styles.leaveReason, { color: colors.mutedForeground }]} numberOfLines={2}>
                      {l.reason}
                    </Text>
                  </View>
                  <View style={[styles.leaveStatus, {
                    backgroundColor: l.status === 'approved' ? colors.successLight
                      : l.status === 'rejected' ? colors.destructiveLight
                      : '#FEF3C7',
                  }]}>
                    <Text style={{ fontSize: 11, fontFamily: 'Inter_600SemiBold',
                      color: l.status === 'approved' ? colors.success
                        : l.status === 'rejected' ? colors.destructive
                        : '#D97706',
                    }}>
                      {l.status}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  heroHeader: { paddingBottom: 24, paddingHorizontal: 16 },
  backBtn: { padding: 4, marginBottom: 12 },
  headerActions: { position: 'absolute', right: 16, top: 0, flexDirection: 'row', gap: 12 },
  headerActionBtn: { padding: 8 },
  heroProfile: { alignItems: 'center', gap: 6 },
  heroName: { fontSize: 20, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  heroSub: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.65)' },
  statusPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginTop: 4 },
  statusPillText: { fontSize: 12, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  tabRow: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  tabText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  statsGrid: { borderRadius: 16, padding: 16 },
  cardTitle: { fontSize: 15, fontFamily: 'Inter_700Bold', marginBottom: 14 },
  statItems: { flexDirection: 'row', flexWrap: 'wrap' },
  statItem: { width: '33.33%', alignItems: 'center', padding: 12, borderWidth: StyleSheet.hairlineWidth },
  statValue: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  statLabel2: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2, textAlign: 'center' },
  chartCard: { borderRadius: 16, padding: 16 },
  infoCard: { borderRadius: 16, padding: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  infoLabel: { fontSize: 13, fontFamily: 'Inter_500Medium', width: 90 },
  infoValue: { fontSize: 13, fontFamily: 'Inter_400Regular', flex: 1 },
  attRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, marginBottom: 6, borderWidth: 1 },
  attDate: { fontSize: 14, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  attTimes: { flexDirection: 'row', gap: 12 },
  attTime: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  leaveRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, marginBottom: 6, borderWidth: 1, gap: 10 },
  leaveType: { fontSize: 13, fontFamily: 'Inter_700Bold', marginBottom: 2 },
  leaveDates: { fontSize: 12, fontFamily: 'Inter_400Regular', marginBottom: 2 },
  leaveReason: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  leaveStatus: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
});
