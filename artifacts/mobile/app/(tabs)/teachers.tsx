import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'expo-router';
import { TeacherCard } from '@/components/TeacherCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Feather } from '@expo/vector-icons';
import { Teacher } from '@/types';

type FilterType = 'all' | 'active' | 'inactive';

export default function TeachersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { teachers } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const filtered = useMemo(() => {
    let list = teachers;
    if (filter === 'active') list = list.filter(t => t.isActive);
    if (filter === 'inactive') list = list.filter(t => !t.isActive);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        t =>
          t.fullName.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.teacherId.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q),
      );
    }
    return list;
  }, [teachers, search, filter]);

  const filters: { key: FilterType; label: string }[] = [
    { key: 'all', label: `All (${teachers.length})` },
    { key: 'active', label: `Active (${teachers.filter(t => t.isActive).length})` },
    { key: 'inactive', label: `Inactive (${teachers.filter(t => !t.isActive).length})` },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.foreground }]}>Staff Directory</Text>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
            onPress={() => router.push('/teacher/add')}
            activeOpacity={0.85}
          >
            <Feather name="plus" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={[styles.searchWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, subject, ID..."
            placeholderTextColor={colors.mutedForeground}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Filter pills */}
        <View style={styles.filterRow}>
          {filters.map(f => (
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
              <Text
                style={[
                  styles.filterText,
                  { color: filter === f.key ? colors.primaryForeground : colors.mutedForeground },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList<Teacher>
        data={filtered}
        keyExtractor={t => t.id}
        renderItem={({ item, index }) => (
          <TeacherCard
            teacher={item}
            index={index}
            onPress={() => router.push(`/teacher/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="users"
            title={search ? 'No results found' : 'No teachers yet'}
            subtitle={search ? 'Try a different search term' : 'Add your first teacher to get started'}
            actionLabel={!search ? 'Add Teacher' : undefined}
            onAction={!search ? () => router.push('/teacher/add') : undefined}
          />
        }
        contentContainerStyle={{ paddingTop: 8, paddingBottom: Platform.OS === 'web' ? 120 : 100 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  addBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 44,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular' },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  filterText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
});
