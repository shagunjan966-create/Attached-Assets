import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Avatar } from './ui/Avatar';
import { Teacher } from '@/types';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface TeacherCardProps {
  teacher: Teacher;
  onPress: () => void;
  index?: number;
  rightElement?: React.ReactNode;
}

export function TeacherCard({ teacher, onPress, index = 0, rightElement }: TeacherCardProps) {
  const colors = useColors();
  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
        onPress={onPress}
        activeOpacity={0.75}
      >
        <Avatar name={teacher.fullName} photoUri={teacher.photoUri} size={48} />
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
            {teacher.fullName}
          </Text>
          <Text style={[styles.sub, { color: colors.mutedForeground }]} numberOfLines={1}>
            {teacher.subject} · {teacher.teacherId}
          </Text>
        </View>
        {rightElement ?? (
          <View style={styles.arrow}>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </View>
        )}
        {!teacher.isActive && (
          <View style={[styles.inactiveDot, { backgroundColor: colors.destructive }]} />
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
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
  sub: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  arrow: { padding: 4 },
  inactiveDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
