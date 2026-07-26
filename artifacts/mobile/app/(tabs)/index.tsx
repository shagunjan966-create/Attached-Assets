import React, { useMemo } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { StatCard } from '@/components/ui/StatCard';
import { BarChart } from '@/components/SimpleChart';
import { DashboardSkeleton } from '@/components/ui/SkeletonLoader';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { today, formatDate, getWeekDates, formatDateShort, calcTeacherStats } from '@/utils/helpers';
import { AttendanceBadge } from '@/components/ui/Badge';
import Animated, { FadeInDown } from 'react-native-reanimated';

// ─── Admin Dashboard ───────────────────────────────────────────────────────────
function AdminDashboard() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { teachers, attendance, leaves, notifications, isLoading, refresh } = useApp();
  const [refreshing, setRefreshing] = React.useState(false);
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const todayDate = today();
  const todayAttendance = attendance.filter(r => r.date === todayDate);

  const stats = useMemo(() => {
    const activeTeachers = teachers.filter(t => t.isActive);
    const present = todayAttendance.filter(r => r.status === 'present').length;
    const late = todayAttendance.filter(r => r.status === 'late').length;
    const absent = todayAttendance.filter(r => r.status === 'absent').length;
    const halfDay = todayAttendance.filter(r => r.status === 'half-day').length;
    const onLeave = todayAttendance.filter(r => r.status === 'on-leave').length;
    const total = activeTeachers.length;
    const attended = present + late + halfDay;
    const pendingLeaves = leaves.filter(l => l.status === 'pending').length;
    return { total, present, late, absent, onLeave, halfDay, pendingLeaves, attended };
  }, [teachers, todayAttendance, leaves]);

  const weekDates = getWeekDates();
  const weekChartData = useMemo(() =>
    weekDates.map(date => {
      const recs = attendance.filter(r => r.date === date);
      const present = recs.filter(r => ['present', 'late', 'half-day'].includes(r.status)).length;
      return { label: formatDateShort(date).split(' ')[0], value: present, color: colors.accent };
    }),
    [attendance, weekDates, colors.accent],
  );

  const unread = notifications.filter(n => !n.isRead).slice(0, 3);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (isLoading) return <DashboardSkeleton />;

  const attPct = stats.total > 0 ? Math.round((stats.attended / stats.total) * 100) : 0;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 120 : 100 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Hero */}
      <LinearGradient colors={['#1B2A4A', '#243B68']} style={[styles.hero, { paddingTop: topPad + 12 }]}>
        <View style={styles.heroRow}>
          <View>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.userName}>{user?.name?.split(' ')[0] ?? 'Admin'} 👋</Text>
          </View>
          <TouchableOpacity style={styles.notifBtn} onPress={() => router.push('/notifications')}>
            <Feather name="bell" size={22} color="#FFFFFF" />
            {unread.length > 0 && (
              <View style={styles.notifDot}>
                <Text style={styles.notifDotText}>{unread.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.dateText}>{formatDate(todayDate)}</Text>

        {stats.total > 0 && (
          <View style={styles.attPill}>
            <View style={[styles.attBar, { width: `${attPct}%` as any, backgroundColor: '#F59E0B' }]} />
            <Text style={styles.attPillText}>
              {stats.attended}/{stats.total} present today · {attPct}%
            </Text>
          </View>
        )}
      </LinearGradient>

      <View style={styles.content}>
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Today's Overview</Text>
        </Animated.View>
        <View style={styles.statsRow}>
          <StatCard label="Total Staff" value={stats.total} accentColor={colors.primary} index={0}
            icon={<Feather name="users" size={18} color={colors.primary} />} />
          <StatCard label="Present" value={stats.present} accentColor={colors.success} index={1}
            icon={<Feather name="check-circle" size={18} color={colors.success} />} />
        </View>
        <View style={[styles.statsRow, { marginTop: 8 }]}>
          <StatCard label="Late" value={stats.late} accentColor="#D97706" index={2}
            icon={<Feather name="clock" size={18} color="#D97706" />} />
          <StatCard label="Absent" value={stats.absent} accentColor={colors.destructive} index={3}
            icon={<Feather name="x-circle" size={18} color={colors.destructive} />} />
        </View>
        <View style={[styles.statsRow, { marginTop: 8 }]}>
          <StatCard label="On Leave" value={stats.onLeave} accentColor="#7C3AED" index={4}
            icon={<Feather name="calendar" size={18} color="#7C3AED" />} />
          <StatCard label="Pending Leaves" value={stats.pendingLeaves} accentColor="#2563EB" index={5}
            icon={<Feather name="inbox" size={18} color="#2563EB" />} />
        </View>

        {/* Weekly Chart */}
        <Animated.View
          entering={FadeInDown.delay(400).springify()}
          style={[styles.chartCard, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
        >
          <Text style={[styles.chartTitle, { color: colors.foreground }]}>Weekly Attendance</Text>
          <Text style={[styles.chartSub, { color: colors.mutedForeground }]}>This week</Text>
          <View style={{ marginTop: 12 }}>
            <BarChart data={weekChartData} height={140} />
          </View>
        </Animated.View>

        {/* Quick Actions — admin only */}
        <Animated.View entering={FadeInDown.delay(500).springify()}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Quick Actions</Text>
        </Animated.View>
        <View style={styles.actionsRow}>
          {[
            { icon: 'check-circle' as const, label: 'Attendance', route: '/(tabs)/attendance', color: colors.success },
            { icon: 'user-plus' as const, label: 'Add Teacher', route: '/teacher/add', color: '#2563EB' },
            { icon: 'file-text' as const, label: 'Reports', route: '/reports', color: '#7C3AED' },
            { icon: 'cpu' as const, label: 'AI Assist', route: '/ai', color: '#F59E0B' },
          ].map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.actionBtn, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
              onPress={() => router.push(action.route as any)}
              activeOpacity={0.75}
            >
              <View style={[styles.actionIcon, { backgroundColor: action.color + '20' }]}>
                <Feather name={action.icon} size={20} color={action.color} />
              </View>
              <Text style={[styles.actionLabel, { color: colors.foreground }]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent notifications */}
        {unread.length > 0 && (
          <>
            <Animated.View entering={FadeInDown.delay(600).springify()}>
              <View style={styles.sectionRow}>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Notifications</Text>
                <TouchableOpacity onPress={() => router.push('/notifications')}>
                  <Text style={[styles.seeAll, { color: colors.accent }]}>See all</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
            {unread.map((n, i) => (
              <Animated.View
                key={n.id}
                entering={FadeInDown.delay(650 + i * 50).springify()}
                style={[styles.notifItem, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.notifDotSmall, { backgroundColor: colors.accent }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.notifTitle, { color: colors.foreground }]}>{n.title}</Text>
                  <Text style={[styles.notifMsg, { color: colors.mutedForeground }]} numberOfLines={2}>
                    {n.message}
                  </Text>
                </View>
              </Animated.View>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}

// ─── Teacher Dashboard (own data only) ────────────────────────────────────────
function TeacherDashboard() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { teachers, attendance, leaves, notifications, isLoading, refresh } = useApp();
  const [refreshing, setRefreshing] = React.useState(false);
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const teacher = teachers.find(t => t.teacherId === user?.teacherId);
  const todayDate = today();

  // Own records only
  const myAttendance = teacher
    ? attendance.filter(r => r.teacherId === teacher.id)
    : [];
  const myLeaves = teacher
    ? leaves.filter(l => l.teacherId === teacher.id)
    : [];
  const todayRecord = myAttendance.find(r => r.date === todayDate);
  const unread = notifications.filter(n => !n.isRead && (!n.teacherId || n.teacherId === teacher?.id)).slice(0, 3);

  const myStats = useMemo(() => calcTeacherStats(myAttendance), [myAttendance]);
  const pendingMyLeaves = myLeaves.filter(l => l.status === 'pending').length;

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (isLoading) return <DashboardSkeleton />;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 120 : 100 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Hero */}
      <LinearGradient colors={['#1B2A4A', '#243B68']} style={[styles.hero, { paddingTop: topPad + 12 }]}>
        <View style={styles.heroRow}>
          <View>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.userName}>{user?.name?.split(' ')[0] ?? 'Teacher'} 👋</Text>
          </View>
          <TouchableOpacity style={styles.notifBtn} onPress={() => router.push('/notifications')}>
            <Feather name="bell" size={22} color="#FFFFFF" />
            {unread.length > 0 && (
              <View style={styles.notifDot}>
                <Text style={styles.notifDotText}>{unread.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.dateText}>{formatDate(todayDate)}</Text>

        {/* Today's own status */}
        <View style={[styles.todayStatus, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
          <Feather name="calendar" size={14} color="rgba(255,255,255,0.7)" />
          <Text style={styles.todayStatusText}>
            Today: {todayRecord ? todayRecord.status.replace('-', ' ') : 'Not marked'}
          </Text>
          {todayRecord && <AttendanceBadge status={todayRecord.status} size="sm" />}
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {/* Own attendance stats */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>My Attendance</Text>
        </Animated.View>
        <View style={styles.statsRow}>
          <StatCard label="Present" value={myStats.presentDays} accentColor={colors.success} index={0}
            icon={<Feather name="check-circle" size={18} color={colors.success} />} />
          <StatCard label="Late" value={myStats.lateDays} accentColor="#D97706" index={1}
            icon={<Feather name="clock" size={18} color="#D97706" />} />
        </View>
        <View style={[styles.statsRow, { marginTop: 8 }]}>
          <StatCard label="Absent" value={myStats.absentDays} accentColor={colors.destructive} index={2}
            icon={<Feather name="x-circle" size={18} color={colors.destructive} />} />
          <StatCard label="Attendance %" value={`${myStats.attendancePercentage}%`} accentColor={colors.accent} index={3}
            icon={<Feather name="trending-up" size={18} color={colors.accent} />} />
        </View>
        <View style={[styles.statsRow, { marginTop: 8 }]}>
          <StatCard label="On Leave" value={myStats.onLeaveDays} accentColor="#7C3AED" index={4}
            icon={<Feather name="umbrella" size={18} color="#7C3AED" />} />
          <StatCard label="Pending Leaves" value={pendingMyLeaves} accentColor="#2563EB" index={5}
            icon={<Feather name="inbox" size={18} color="#2563EB" />} />
        </View>

        {/* Quick actions for teacher */}
        <Animated.View entering={FadeInDown.delay(400).springify()}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Quick Actions</Text>
        </Animated.View>
        <View style={styles.actionsRow}>
          {[
            { icon: 'calendar' as const, label: 'Apply Leave', route: '/leaves/apply', color: '#7C3AED' },
            { icon: 'list' as const, label: 'My Leaves', route: '/leaves', color: '#2563EB' },
            { icon: 'bell' as const, label: 'Notifications', route: '/notifications', color: '#DC2626' },
          ].map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.actionBtn, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
              onPress={() => router.push(action.route as any)}
              activeOpacity={0.75}
            >
              <View style={[styles.actionIcon, { backgroundColor: action.color + '20' }]}>
                <Feather name={action.icon} size={20} color={action.color} />
              </View>
              <Text style={[styles.actionLabel, { color: colors.foreground }]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent notifications */}
        {unread.length > 0 && (
          <>
            <Animated.View entering={FadeInDown.delay(500).springify()}>
              <View style={styles.sectionRow}>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Notifications</Text>
                <TouchableOpacity onPress={() => router.push('/notifications')}>
                  <Text style={[styles.seeAll, { color: colors.accent }]}>See all</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
            {unread.map((n, i) => (
              <Animated.View
                key={n.id}
                entering={FadeInDown.delay(550 + i * 50).springify()}
                style={[styles.notifItem, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.notifDotSmall, { backgroundColor: colors.accent }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.notifTitle, { color: colors.foreground }]}>{n.title}</Text>
                  <Text style={[styles.notifMsg, { color: colors.mutedForeground }]} numberOfLines={2}>
                    {n.message}
                  </Text>
                </View>
              </Animated.View>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function DashboardScreen() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminDashboard /> : <TeacherDashboard />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { paddingHorizontal: 20, paddingBottom: 28 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  greeting: { fontSize: 14, color: 'rgba(255,255,255,0.65)', fontFamily: 'Inter_400Regular' },
  userName: { fontSize: 22, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
  dateText: { fontSize: 13, color: 'rgba(255,255,255,0.55)', fontFamily: 'Inter_400Regular', marginBottom: 14 },
  notifBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  notifDot: { position: 'absolute', top: 6, right: 6, width: 16, height: 16, borderRadius: 8, backgroundColor: '#F59E0B', alignItems: 'center', justifyContent: 'center' },
  notifDotText: { fontSize: 9, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
  attPill: { height: 32, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 10, overflow: 'hidden', justifyContent: 'center', paddingHorizontal: 14 },
  attBar: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 10 },
  attPillText: { fontSize: 12, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', zIndex: 1 },
  todayStatus: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  todayStatusText: { fontSize: 13, color: '#FFFFFF', fontFamily: 'Inter_500Medium', flex: 1, textTransform: 'capitalize' },
  content: { paddingHorizontal: 12, paddingTop: 20 },
  statsRow: { flexDirection: 'row', marginHorizontal: 4 },
  sectionTitle: { fontSize: 16, fontFamily: 'Inter_700Bold', marginBottom: 12, marginTop: 8, paddingHorizontal: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  seeAll: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  chartCard: { borderRadius: 16, padding: 18, marginHorizontal: 4, marginTop: 16, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  chartTitle: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  chartSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 4, gap: 10, marginBottom: 8 },
  actionBtn: { width: '47%', borderRadius: 14, padding: 16, alignItems: 'center', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  actionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  actionLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  notifItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, marginHorizontal: 4, marginBottom: 6, borderRadius: 14, borderWidth: 1 },
  notifDotSmall: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  notifTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  notifMsg: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
});
