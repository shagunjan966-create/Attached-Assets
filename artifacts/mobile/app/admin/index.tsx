import React, { useMemo } from 'react';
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
import { Feather } from '@expo/vector-icons';
import { calcTeacherStats, today, formatDate } from '@/utils/helpers';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Avatar } from '@/components/ui/Avatar';

export default function AdminScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { teachers, attendance, leaves, notifications } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const todayStr = today();

  const stats = useMemo(() => {
    const active = teachers.filter(t => t.isActive).length;
    const inactive = teachers.filter(t => !t.isActive).length;
    const todayAtt = attendance.filter(r => r.date === todayStr);
    const present = todayAtt.filter(r => ['present', 'late', 'half-day'].includes(r.status)).length;
    const pendingLeaves = leaves.filter(l => l.status === 'pending').length;
    const unread = notifications.filter(n => !n.isRead).length;
    return { active, inactive, present, pendingLeaves, unread };
  }, [teachers, attendance, leaves, notifications, todayStr]);

  const topPerformers = useMemo(() => {
    return teachers
      .filter(t => t.isActive)
      .map(t => {
        const recs = attendance.filter(r => r.teacherId === t.id);
        const s = calcTeacherStats(recs);
        return { teacher: t, pct: s.attendancePercentage };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 3);
  }, [teachers, attendance]);

  const adminSections = [
    {
      title: 'Staff',
      color: '#1B2A4A',
      icon: 'users' as const,
      items: [
        { label: 'All Teachers', sublabel: `${teachers.length} total`, route: '/(tabs)/teachers', icon: 'users' as const },
        { label: 'Add Teacher', sublabel: 'Register new staff', route: '/teacher/add', icon: 'user-plus' as const },
      ],
    },
    {
      title: 'Attendance',
      color: '#059669',
      icon: 'check-circle' as const,
      items: [
        { label: 'Mark Attendance', sublabel: 'Today\'s attendance', route: '/(tabs)/attendance', icon: 'check-circle' as const },
        { label: 'Reports', sublabel: 'View reports & analytics', route: '/reports', icon: 'bar-chart-2' as const },
      ],
    },
    {
      title: 'Leave',
      color: '#7C3AED',
      icon: 'calendar' as const,
      items: [
        { label: 'Leave Requests', sublabel: `${stats.pendingLeaves} pending`, route: '/leaves', icon: 'calendar' as const },
      ],
    },
    {
      title: 'System',
      color: '#64748B',
      icon: 'settings' as const,
      items: [
        { label: 'Settings', sublabel: 'Institute configuration', route: '/settings', icon: 'settings' as const },
        { label: 'Notifications', sublabel: `${stats.unread} unread`, route: '/notifications', icon: 'bell' as const },
      ],
    },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient colors={['#1B2A4A', '#243B68']} style={[styles.hero, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.heroTitle}>Admin Panel</Text>
        <Text style={styles.heroSub}>Sankalp Tutorials Management</Text>

        <View style={styles.heroStats}>
          {[
            { label: 'Active Staff', value: stats.active, color: '#10B981' },
            { label: 'Present Today', value: stats.present, color: '#F59E0B' },
            { label: 'Pending Leaves', value: stats.pendingLeaves, color: '#EF4444' },
          ].map((s, i) => (
            <View key={i} style={styles.heroStatItem}>
              <Text style={[styles.heroStatValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.heroStatLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 120 : 60, paddingTop: 16 }}
      >
        {/* Top performers */}
        {topPerformers.length > 0 && (
          <Animated.View entering={FadeInDown.delay(100).springify()} style={{ marginHorizontal: 16, marginBottom: 16 }}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Top Performers</Text>
            <View style={[styles.performerCard, { backgroundColor: colors.card }]}>
              {topPerformers.map(({ teacher, pct }, i) => (
                <TouchableOpacity
                  key={teacher.id}
                  style={[styles.performerRow, i < topPerformers.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
                  onPress={() => router.push(`/teacher/${teacher.id}`)}
                >
                  <Text style={[styles.rank, { color: i === 0 ? '#F59E0B' : i === 1 ? '#94A3B8' : '#CD7F32' }]}>
                    #{i + 1}
                  </Text>
                  <Avatar name={teacher.fullName} photoUri={teacher.photoUri} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.performerName, { color: colors.foreground }]}>{teacher.fullName}</Text>
                    <Text style={[styles.performerSub, { color: colors.mutedForeground }]}>{teacher.subject}</Text>
                  </View>
                  <Text style={[styles.performerPct, { color: pct >= 90 ? colors.success : '#D97706' }]}>
                    {pct}%
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        )}

        {/* Admin sections */}
        {adminSections.map((section, si) => (
          <Animated.View
            key={section.title}
            entering={FadeInDown.delay(200 + si * 80).springify()}
            style={{ marginHorizontal: 16, marginBottom: 14 }}
          >
            <View style={styles.secHeader}>
              <View style={[styles.secIcon, { backgroundColor: section.color + '18' }]}>
                <Feather name={section.icon} size={16} color={section.color} />
              </View>
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>
                {section.title}
              </Text>
            </View>
            <View style={[styles.menuCard, { backgroundColor: colors.card }]}>
              {section.items.map((item, ii) => (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    styles.menuRow,
                    ii < section.items.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
                  ]}
                  onPress={() => router.push(item.route as any)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.menuIcon, { backgroundColor: section.color + '12' }]}>
                    <Feather name={item.icon} size={18} color={section.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.menuLabel, { color: colors.foreground }]}>{item.label}</Text>
                    <Text style={[styles.menuSub, { color: colors.mutedForeground }]}>{item.sublabel}</Text>
                  </View>
                  <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { paddingHorizontal: 16, paddingBottom: 24 },
  backBtn: { padding: 4, marginBottom: 12 },
  heroTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: '#FFFFFF', marginBottom: 4 },
  heroSub: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.6)', marginBottom: 20 },
  heroStats: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 16 },
  heroStatItem: { flex: 1, alignItems: 'center' },
  heroStatValue: { fontSize: 24, fontFamily: 'Inter_700Bold' },
  heroStatLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.6)', marginTop: 2, textAlign: 'center' },
  sectionTitle: { fontSize: 15, fontFamily: 'Inter_700Bold', marginBottom: 10 },
  performerCard: { borderRadius: 16, overflow: 'hidden' },
  performerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rank: { fontSize: 16, fontFamily: 'Inter_700Bold', width: 28 },
  performerName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  performerSub: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  performerPct: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  secHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  secIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  menuCard: { borderRadius: 16, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  menuSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
});
