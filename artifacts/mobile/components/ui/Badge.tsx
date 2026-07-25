import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AttendanceStatus, LeaveStatus } from '@/types';
import { statusColor, capitalize } from '@/utils/helpers';

// ─── Leaf status color helper (avoids circular imports) ──────────────────────
function leaveStatusColorLocal(status: LeaveStatus): { bg: string; text: string } {
  switch (status) {
    case 'pending': return { bg: '#FEF3C7', text: '#D97706' };
    case 'approved': return { bg: '#D1FAE5', text: '#059669' };
    case 'rejected': return { bg: '#FEE2E2', text: '#DC2626' };
  }
}

function leaveTypeColorLocal(type: string): { bg: string; text: string } {
  switch (type) {
    case 'casual': return { bg: '#DBEAFE', text: '#2563EB' };
    case 'sick': return { bg: '#FEE2E2', text: '#DC2626' };
    case 'emergency': return { bg: '#FFEDD5', text: '#EA580C' };
    case 'paid': return { bg: '#D1FAE5', text: '#059669' };
    case 'unpaid': return { bg: '#F1F5F9', text: '#64748B' };
    default: return { bg: '#F1F5F9', text: '#64748B' };
  }
}

// ─── Base Badge ───────────────────────────────────────────────────────────────
interface BadgeProps {
  label: string;
  bg: string;
  color: string;
  size?: 'sm' | 'md';
}

export function Badge({ label, bg, color, size = 'md' }: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }, size === 'sm' && styles.sm]}>
      <Text style={[styles.label, { color }, size === 'sm' && styles.smLabel]}>{label}</Text>
    </View>
  );
}

// ─── Specialized Badges ───────────────────────────────────────────────────────
export function AttendanceBadge({ status, size }: { status: AttendanceStatus; size?: 'sm' | 'md' }) {
  const c = statusColor(status);
  return <Badge label={c.label} bg={c.bg} color={c.text} size={size} />;
}

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  const c = leaveStatusColorLocal(status);
  return <Badge label={capitalize(status)} bg={c.bg} color={c.text} />;
}

export function LeaveTypeBadge({ type }: { type: string }) {
  const c = leaveTypeColorLocal(type);
  return <Badge label={capitalize(type)} bg={c.bg} color={c.text} size="sm" />;
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  sm: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  label: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  smLabel: {
    fontSize: 11,
  },
});
