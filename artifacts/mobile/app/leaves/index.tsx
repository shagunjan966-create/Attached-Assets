import React, { useState } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'expo-router';
import { LeaveCard } from '@/components/LeaveCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Feather } from '@expo/vector-icons';
import { LeaveRequest } from '@/types';
import * as Haptics from 'expo-haptics';

type Filter = 'all' | 'pending' | 'approved' | 'rejected';

export default function LeavesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isAdmin, user } = useAuth();
  const { leaves, teachers, approveLeave, rejectLeave } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const displayLeaves = isAdmin
    ? leaves
    : leaves.filter(l => l.teacherId === teachers.find(t => t.teacherId === user?.teacherId)?.id);

  const filtered = filter === 'all' ? displayLeaves : displayLeaves.filter(l => l.status === filter);

  const handleApprove = (leave: LeaveRequest) => {
    Alert.alert('Approve Leave', `Approve ${leave.type} leave?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Approve',
        onPress: async () => {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          await approveLeave(leave.id, user?.name ?? 'Admin');
        },
      },
    ]);
  };

  const handleReject = (leave: LeaveRequest) => {
    Alert.alert('Reject Leave', `Reject ${leave.type} leave?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await rejectLeave(leave.id, user?.name ?? 'Admin');
        },
      },
    ]);
  };

  const filterButtons: { key: Filter; label: string }[] = [
    { key: 'all', label: `All (${displayLeaves.length})` },
    { key: 'pending', label: `Pending (${displayLeaves.filter(l => l.status === 'pending').length})` },
    { key: 'approved', label: `Approved` },
    { key: 'rejected', label: `Rejected` },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()}>
            <Feather name="arrow-left" size={22} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.foreground }]}>Leave Management</Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
            onPress={() => router.push('/leaves/apply')}
          >
            <Feather name="plus" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          {filterButtons.map(f => (
            <TouchableOpacity
              key={f.key}
              style={[
                styles.filterPill,
                filter === f.key
                  ? { backgroundColor: colors.primary }
                  : { backgroundColor: colors.muted },
              ]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[
                styles.filterText,
                { color: filter === f.key ? colors.primaryForeground : colors.mutedForeground },
              ]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList<LeaveRequest>
        data={filtered}
        keyExtractor={l => l.id}
        renderItem={({ item: leave, index }) => {
          const teacher = teachers.find(t => t.id === leave.teacherId);
          return (
            <LeaveCard
              leave={leave}
              teacher={teacher}
              index={index}
              actions={
                isAdmin && leave.status === 'pending' ? (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: colors.successLight }]}
                      onPress={() => handleApprove(leave)}
                    >
                      <Feather name="check" size={14} color={colors.success} />
                      <Text style={[styles.actionText, { color: colors.success }]}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: colors.destructiveLight }]}
                      onPress={() => handleReject(leave)}
                    >
                      <Feather name="x" size={14} color={colors.destructive} />
                      <Text style={[styles.actionText, { color: colors.destructive }]}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                ) : undefined
              }
            />
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="calendar"
            title="No leave requests"
            subtitle={isAdmin ? 'All leave applications will appear here' : 'You have no leave applications'}
            actionLabel="Apply Leave"
            onAction={() => router.push('/leaves/apply')}
          />
        }
        contentContainerStyle={{ paddingTop: 8, paddingBottom: Platform.OS === 'web' ? 120 : 60 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  title: { flex: 1, fontSize: 18, fontFamily: 'Inter_700Bold' },
  addBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  filterRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  filterPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  filterText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  actionRow: { flexDirection: 'row', gap: 8 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  actionText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
});
