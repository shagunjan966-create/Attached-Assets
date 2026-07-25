import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { Feather } from '@expo/vector-icons';
import { LeaveType } from '@/types';
import * as Haptics from 'expo-haptics';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

const LEAVE_TYPES: { value: LeaveType; label: string; color: string }[] = [
  { value: 'casual', label: 'Casual', color: '#2563EB' },
  { value: 'sick', label: 'Sick', color: '#DC2626' },
  { value: 'emergency', label: 'Emergency', color: '#EA580C' },
  { value: 'paid', label: 'Paid', color: '#059669' },
  { value: 'unpaid', label: 'Unpaid', color: '#64748B' },
];

export default function ApplyLeaveScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { teachers, applyLeave } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const [leaveType, setLeaveType] = useState<LeaveType>('casual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ startDate?: string; endDate?: string; reason?: string }>({});

  const teacher = user?.teacherId
    ? teachers.find(t => t.teacherId === user.teacherId)
    : teachers[0];

  const validate = (): boolean => {
    const errs: typeof errors = {};
    if (!startDate) errs.startDate = 'Start date is required';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) errs.startDate = 'Format: YYYY-MM-DD';
    if (!endDate) errs.endDate = 'End date is required';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) errs.endDate = 'Format: YYYY-MM-DD';
    else if (endDate < startDate) errs.endDate = 'End date must be after start date';
    if (!reason.trim()) errs.reason = 'Reason is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!teacher) return;
    if (!validate()) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setSaving(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await applyLeave({
      teacherId: teacher.id,
      type: leaveType,
      startDate,
      endDate,
      reason: reason.trim(),
    });
    setSaving(false);
    router.back();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="x" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Apply for Leave</Text>
        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: colors.accent }, saving && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator size="small" color="#FFFFFF" />
            : <Text style={styles.submitText}>Submit</Text>
          }
        </TouchableOpacity>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Applicant info */}
        {teacher && (
          <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
            <Feather name="user" size={16} color={colors.mutedForeground} />
            <View>
              <Text style={[styles.infoName, { color: colors.foreground }]}>{teacher.fullName}</Text>
              <Text style={[styles.infoId, { color: colors.mutedForeground }]}>{teacher.subject} · {teacher.teacherId}</Text>
            </View>
          </View>
        )}

        {/* Leave type */}
        <Text style={[styles.label, { color: colors.mutedForeground }]}>Leave Type</Text>
        <View style={styles.typeGrid}>
          {LEAVE_TYPES.map(t => (
            <TouchableOpacity
              key={t.value}
              style={[
                styles.typeCard,
                {
                  backgroundColor: leaveType === t.value ? t.color : colors.muted,
                  borderColor: leaveType === t.value ? t.color : colors.border,
                },
              ]}
              onPress={() => setLeaveType(t.value)}
            >
              <Text style={[
                styles.typeLabel,
                { color: leaveType === t.value ? '#FFFFFF' : colors.mutedForeground },
              ]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Dates */}
        <View style={styles.dateRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Start Date</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: errors.startDate ? colors.destructive : colors.border }]}>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={startDate}
                onChangeText={setStartDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
            {errors.startDate ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.startDate}</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>End Date</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: errors.endDate ? colors.destructive : colors.border }]}>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={endDate}
                onChangeText={setEndDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
            {errors.endDate ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.endDate}</Text> : null}
          </View>
        </View>

        {/* Reason */}
        <Text style={[styles.label, { color: colors.mutedForeground }]}>Reason *</Text>
        <View style={[styles.textareaWrap, { backgroundColor: colors.muted, borderColor: errors.reason ? colors.destructive : colors.border }]}>
          <TextInput
            style={[styles.textarea, { color: colors.foreground }]}
            value={reason}
            onChangeText={setReason}
            placeholder="Provide a reason for your leave request..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
        </View>
        {errors.reason ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.reason}</Text> : null}

        <View style={[styles.note, { backgroundColor: colors.infoLight }]}>
          <Feather name="info" size={14} color={colors.info} />
          <Text style={[styles.noteText, { color: colors.info }]}>
            Leave requests require admin approval. You will be notified once reviewed.
          </Text>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  title: { flex: 1, fontSize: 17, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  submitBtn: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 10 },
  submitText: { fontSize: 14, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  infoCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, marginBottom: 20 },
  infoName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  infoId: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  label: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 8 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  typeCard: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  typeLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  dateRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  inputWrap: { borderRadius: 12, borderWidth: 1, height: 48, paddingHorizontal: 14, justifyContent: 'center' },
  input: { fontSize: 15, fontFamily: 'Inter_400Regular' },
  error: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 4 },
  textareaWrap: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 4, minHeight: 120 },
  textarea: { fontSize: 15, fontFamily: 'Inter_400Regular', lineHeight: 22 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: 12, marginTop: 16 },
  noteText: { fontSize: 13, fontFamily: 'Inter_400Regular', flex: 1, lineHeight: 18 },
});
