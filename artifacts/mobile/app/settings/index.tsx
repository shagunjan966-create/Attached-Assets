import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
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
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings, updateSettings } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const [instituteName, setInstituteName] = useState(settings.name);
  const [workStart, setWorkStart] = useState(settings.workStartTime);
  const [workEnd, setWorkEnd] = useState(settings.workEndTime);
  const [lateThreshold, setLateThreshold] = useState(String(settings.lateThresholdMinutes));
  const [halfDayHours, setHalfDayHours] = useState(String(settings.halfDayThresholdHours));
  const [workingDays, setWorkingDays] = useState<number[]>(settings.workingDays);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setInstituteName(settings.name);
    setWorkStart(settings.workStartTime);
    setWorkEnd(settings.workEndTime);
    setLateThreshold(String(settings.lateThresholdMinutes));
    setHalfDayHours(String(settings.halfDayThresholdHours));
    setWorkingDays(settings.workingDays);
  }, [settings]);

  const toggleDay = (day: number) => {
    setWorkingDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort(),
    );
  };

  const handleSave = async () => {
    setSaving(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await updateSettings({
      name: instituteName.trim() || 'Sankalp Tutorials',
      workStartTime: workStart,
      workEndTime: workEnd,
      lateThresholdMinutes: parseInt(lateThreshold) || 15,
      halfDayThresholdHours: parseFloat(halfDayHours) || 4,
      workingDays,
    });
    setSaving(false);
    setSaved(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setSaved(false), 2000);
  };

  const Field = ({
    label,
    value,
    onChange,
    placeholder,
    keyboardType = 'default',
    icon,
    hint,
  }: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    keyboardType?: 'default' | 'numeric';
    icon?: keyof typeof Feather.glyphMap;
    hint?: string;
  }) => (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={[styles.fieldInput, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        {icon && <Feather name={icon} size={16} color={colors.mutedForeground} style={{ marginRight: 8 }} />}
        <TextInput
          style={[styles.input, { color: colors.foreground }]}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          keyboardType={keyboardType}
        />
      </View>
      {hint && <Text style={[styles.hint, { color: colors.mutedForeground }]}>{hint}</Text>}
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: saved ? colors.success : colors.accent }, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator size="small" color="#FFFFFF" />
            : <Text style={styles.saveBtnText}>{saved ? 'Saved!' : 'Save'}</Text>
          }
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 40 }}
      >
        {/* Institute */}
        <Animated.View entering={FadeInDown.delay(100).springify()} style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: '#1B2A4A18' }]}>
              <Feather name="home" size={18} color="#1B2A4A" />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Institute</Text>
          </View>
          <Field
            label="Institute Name"
            value={instituteName}
            onChange={setInstituteName}
            placeholder="e.g. Sankalp Tutorials"
            icon="home"
          />
        </Animated.View>

        {/* Attendance rules */}
        <Animated.View entering={FadeInDown.delay(200).springify()} style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: '#F59E0B18' }]}>
              <Feather name="clock" size={18} color="#F59E0B" />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Attendance Rules</Text>
          </View>
          <Field
            label="Work Start Time"
            value={workStart}
            onChange={setWorkStart}
            placeholder="09:00"
            icon="sunrise"
            hint="Format: HH:MM (24-hour)"
          />
          <Field
            label="Work End Time"
            value={workEnd}
            onChange={setWorkEnd}
            placeholder="17:00"
            icon="sunset"
            hint="Format: HH:MM (24-hour)"
          />
          <Field
            label="Late Arrival Threshold (minutes)"
            value={lateThreshold}
            onChange={setLateThreshold}
            placeholder="15"
            keyboardType="numeric"
            icon="alert-circle"
            hint="Minutes after start time before marking as late"
          />
          <Field
            label="Half Day Threshold (hours)"
            value={halfDayHours}
            onChange={setHalfDayHours}
            placeholder="4"
            keyboardType="numeric"
            icon="thermometer"
            hint="Hours worked to be considered half-day"
          />
        </Animated.View>

        {/* Working days */}
        <Animated.View entering={FadeInDown.delay(300).springify()} style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: '#2563EB18' }]}>
              <Feather name="calendar" size={18} color="#2563EB" />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Working Days</Text>
          </View>
          <View style={styles.dayRow}>
            {DAY_NAMES.map((day, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  styles.dayPill,
                  workingDays.includes(i)
                    ? { backgroundColor: colors.primary }
                    : { backgroundColor: colors.muted },
                ]}
                onPress={() => toggleDay(i)}
              >
                <Text style={[
                  styles.dayText,
                  { color: workingDays.includes(i) ? colors.primaryForeground : colors.mutedForeground },
                ]}>
                  {day}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* App info */}
        <Animated.View entering={FadeInDown.delay(400).springify()} style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: '#64748B18' }]}>
              <Feather name="info" size={18} color="#64748B" />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>About</Text>
          </View>
          {[
            { label: 'App Version', value: '1.0.0' },
            { label: 'Build', value: 'Production' },
            { label: 'Institute', value: instituteName },
          ].map((row, i) => (
            <View key={i} style={[styles.aboutRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.aboutLabel, { color: colors.mutedForeground }]}>{row.label}</Text>
              <Text style={[styles.aboutValue, { color: colors.foreground }]}>{row.value}</Text>
            </View>
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  title: { flex: 1, fontSize: 18, fontFamily: 'Inter_700Bold' },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 10 },
  saveBtnText: { fontSize: 14, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  section: { borderRadius: 16, padding: 16, marginBottom: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  sectionIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  fieldWrap: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 8 },
  fieldInput: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, height: 48 },
  input: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  hint: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 4 },
  dayRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  dayPill: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  dayText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  aboutRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  aboutLabel: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  aboutValue: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
});
