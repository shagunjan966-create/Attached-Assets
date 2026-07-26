import React from 'react';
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
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Avatar } from '@/components/ui/Avatar';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface MenuItemProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  sublabel?: string;
  color: string;
  badge?: number;
  onPress: () => void;
  index: number;
}

function MenuItem({ icon, label, sublabel, color, badge, onPress, index }: MenuItemProps) {
  const colors = useColors();
  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <TouchableOpacity
        style={[styles.menuItem, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
        onPress={async () => { await Haptics.selectionAsync(); onPress(); }}
        activeOpacity={0.75}
      >
        <View style={[styles.menuIcon, { backgroundColor: color + '18' }]}>
          <Feather name={icon} size={20} color={color} />
        </View>
        <View style={styles.menuInfo}>
          <Text style={[styles.menuLabel, { color: colors.foreground }]}>{label}</Text>
          {sublabel && <Text style={[styles.menuSub, { color: colors.mutedForeground }]}>{sublabel}</Text>}
        </View>
        {badge ? (
          <View style={[styles.badge, { backgroundColor: color }]}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
        <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function MoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout, isAdmin } = useAuth();
  const { teachers, leaves, unreadCount } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const teacher = user?.teacherId
    ? teachers.find(t => t.teacherId === user.teacherId)
    : null;

  const pendingLeaves = leaves.filter(l => l.status === 'pending').length;
  const myLeaves = teacher
    ? leaves.filter(l => l.teacherId === teacher.id && l.status === 'pending').length
    : 0;

  // Admin gets full menu; teacher only sees their own leaves + notifications
  const sections = isAdmin
    ? [
        {
          title: 'Management',
          items: [
            {
              icon: 'shield' as const,
              label: 'Admin Panel',
              sublabel: 'Manage staff, roles & institute',
              color: '#1B2A4A',
              onPress: () => router.push('/admin'),
            },
            {
              icon: 'calendar' as const,
              label: 'Leave Management',
              sublabel: 'Approve & track leave requests',
              color: '#7C3AED',
              badge: pendingLeaves || undefined,
              onPress: () => router.push('/leaves'),
            },
            {
              icon: 'bar-chart-2' as const,
              label: 'Reports',
              sublabel: 'Daily, weekly & monthly reports',
              color: '#2563EB',
              onPress: () => router.push('/reports'),
            },
          ],
        },
        {
          title: 'Tools',
          items: [
            {
              icon: 'cpu' as const,
              label: 'AI Assistant',
              sublabel: 'Intelligent attendance insights',
              color: '#F59E0B',
              onPress: () => router.push('/ai'),
            },
            {
              icon: 'bell' as const,
              label: 'Notifications',
              sublabel: 'Alerts and reminders',
              color: '#DC2626',
              badge: unreadCount || undefined,
              onPress: () => router.push('/notifications'),
            },
          ],
        },
        {
          title: 'Configuration',
          items: [
            {
              icon: 'settings' as const,
              label: 'Settings',
              sublabel: 'Institute rules & attendance config',
              color: '#64748B',
              onPress: () => router.push('/settings'),
            },
          ],
        },
      ]
    : [
        // Teacher sees only their own leave + notifications
        {
          title: 'My Account',
          items: [
            {
              icon: 'calendar' as const,
              label: 'My Leaves',
              sublabel: 'View & apply for leave',
              color: '#7C3AED',
              badge: myLeaves || undefined,
              onPress: () => router.push('/leaves'),
            },
            {
              icon: 'bell' as const,
              label: 'Notifications',
              sublabel: 'Your alerts and reminders',
              color: '#DC2626',
              badge: unreadCount || undefined,
              onPress: () => router.push('/notifications'),
            },
          ],
        },
      ];

  let itemIndex = 0;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 120 : 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile card */}
      <Animated.View
        entering={FadeInDown.delay(50).springify()}
        style={[styles.profileCard, { marginTop: Platform.OS === 'web' ? 67 : topPad + 8 }]}
      >
        <Avatar name={user?.name ?? 'User'} photoUri={teacher?.photoUri} size={56} />
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{user?.name}</Text>
          <Text style={styles.profileEmail}>{user?.email}</Text>
          <View style={[styles.rolePill, { backgroundColor: isAdmin ? '#F59E0B' : '#10B981' }]}>
            <Text style={styles.roleText}>{isAdmin ? 'Administrator' : 'Teacher'}</Text>
          </View>
        </View>
        {isAdmin && (
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => teacher ? router.push(`/teacher/${teacher.id}`) : null}
          >
            <Feather name="edit-2" size={16} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        )}
      </Animated.View>

      {sections.map(section => (
        <View key={section.title} style={styles.section}>
          <Animated.Text
            entering={FadeInDown.delay(itemIndex * 60).springify()}
            style={[styles.sectionTitle, { color: colors.mutedForeground }]}
          >
            {section.title.toUpperCase()}
          </Animated.Text>
          {section.items.map(item => {
            const el = (
              <MenuItem
                key={item.label}
                icon={item.icon}
                label={item.label}
                sublabel={item.sublabel}
                color={item.color}
                badge={item.badge}
                onPress={item.onPress}
                index={itemIndex}
              />
            );
            itemIndex++;
            return el;
          })}
        </View>
      ))}

      {/* Sign out */}
      <Animated.View
        entering={FadeInDown.delay(itemIndex * 60).springify()}
        style={{ marginHorizontal: 16, marginTop: 8 }}
      >
        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: colors.destructiveLight, borderColor: colors.destructive + '40' }]}
          onPress={() => logout()}
          activeOpacity={0.8}
        >
          <Feather name="log-out" size={18} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive }]}>Sign Out</Text>
        </TouchableOpacity>
      </Animated.View>

      <Text style={[styles.version, { color: colors.mutedForeground }]}>
        Sankalp Tutorials SMS v1.0.0
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  profileCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 8,
    backgroundColor: '#1B2A4A',
  },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 17, fontFamily: 'Inter_700Bold', color: '#FFFFFF', marginBottom: 2 },
  profileEmail: { fontSize: 12, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.6)', marginBottom: 8 },
  rolePill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  roleText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  editBtn: { padding: 8 },
  section: { marginHorizontal: 16, marginTop: 20 },
  sectionTitle: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.8, marginBottom: 10 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    marginBottom: 6,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    gap: 12,
  },
  menuIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  menuInfo: { flex: 1 },
  menuLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  menuSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  badge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  badgeText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16, borderRadius: 14, borderWidth: 1 },
  logoutText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  version: { fontSize: 11, fontFamily: 'Inter_400Regular', textAlign: 'center', marginTop: 20 },
});
