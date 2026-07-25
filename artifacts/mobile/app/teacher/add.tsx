import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Avatar } from '@/components/ui/Avatar';
import { Teacher } from '@/types';
import * as Haptics from 'expo-haptics';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

type Gender = 'male' | 'female' | 'other';
type EmploymentStatus = 'full-time' | 'part-time' | 'contractual';

interface FormState {
  fullName: string;
  gender: Gender;
  dateOfBirth: string;
  phone: string;
  email: string;
  address: string;
  emergencyContact: string;
  qualification: string;
  experience: string;
  subject: string;
  joiningDate: string;
  employmentStatus: EmploymentStatus;
  salary: string;
  notes: string;
  photoUri: string;
  isActive: boolean;
}

const DEFAULT: FormState = {
  fullName: '',
  gender: 'male',
  dateOfBirth: '',
  phone: '',
  email: '',
  address: '',
  emergencyContact: '',
  qualification: '',
  experience: '',
  subject: '',
  joiningDate: new Date().toISOString().split('T')[0],
  employmentStatus: 'full-time',
  salary: '',
  notes: '',
  photoUri: '',
  isActive: true,
};

export default function AddTeacherScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const { teachers, addTeacher, updateTeacher } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const existingTeacher = editId ? teachers.find(t => t.id === editId) : null;
  const [form, setForm] = useState<FormState>(
    existingTeacher
      ? {
          fullName: existingTeacher.fullName,
          gender: existingTeacher.gender,
          dateOfBirth: existingTeacher.dateOfBirth,
          phone: existingTeacher.phone,
          email: existingTeacher.email,
          address: existingTeacher.address,
          emergencyContact: existingTeacher.emergencyContact,
          qualification: existingTeacher.qualification,
          experience: String(existingTeacher.experience),
          subject: existingTeacher.subject,
          joiningDate: existingTeacher.joiningDate,
          employmentStatus: existingTeacher.employmentStatus,
          salary: existingTeacher.salary ? String(existingTeacher.salary) : '',
          notes: existingTeacher.notes ?? '',
          photoUri: existingTeacher.photoUri ?? '',
          isActive: existingTeacher.isActive,
        }
      : DEFAULT,
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const set = (key: keyof FormState) => (value: string | boolean) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const validate = (): boolean => {
    const errs: Partial<Record<keyof FormState, string>> = {};
    if (!form.fullName.trim()) errs.fullName = 'Name is required';
    if (!form.phone.trim()) errs.phone = 'Phone is required';
    if (!form.email.trim()) errs.email = 'Email is required';
    if (!form.subject.trim()) errs.subject = 'Subject is required';
    if (!form.qualification.trim()) errs.qualification = 'Qualification is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      set('photoUri')(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!validate()) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setSaving(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const data = {
      fullName: form.fullName.trim(),
      gender: form.gender,
      dateOfBirth: form.dateOfBirth,
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      emergencyContact: form.emergencyContact.trim(),
      qualification: form.qualification.trim(),
      experience: parseInt(form.experience) || 0,
      subject: form.subject.trim(),
      joiningDate: form.joiningDate,
      employmentStatus: form.employmentStatus,
      salary: form.salary ? parseFloat(form.salary) : undefined,
      notes: form.notes.trim(),
      photoUri: form.photoUri || undefined,
      isActive: form.isActive,
    };
    if (existingTeacher) {
      await updateTeacher({ ...existingTeacher, ...data });
    } else {
      await addTeacher(data);
    }
    setSaving(false);
    router.back();
  };

  const Field = ({
    label,
    field,
    placeholder,
    keyboardType = 'default',
    multiline = false,
  }: {
    label: string;
    field: keyof FormState;
    placeholder?: string;
    keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'numeric';
    multiline?: boolean;
  }) => (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={[
        styles.fieldInput,
        { backgroundColor: colors.muted, borderColor: errors[field] ? colors.destructive : colors.border },
        multiline && { height: 80, alignItems: 'flex-start', paddingTop: 12 },
      ]}>
        <TextInput
          style={[styles.input, { color: colors.foreground }, multiline && { textAlignVertical: 'top' }]}
          value={String(form[field])}
          onChangeText={set(field)}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
        />
      </View>
      {errors[field] ? (
        <Text style={[styles.fieldError, { color: colors.destructive }]}>{errors[field]}</Text>
      ) : null}
    </View>
  );

  const SelectRow = <T extends string>({
    label,
    field,
    options,
  }: {
    label: string;
    field: keyof FormState;
    options: { value: T; label: string }[];
  }) => (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.selectRow}>
        {options.map(opt => (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.selectPill,
              {
                backgroundColor: form[field] === opt.value ? colors.primary : colors.muted,
                borderColor: form[field] === opt.value ? colors.primary : colors.border,
              },
            ]}
            onPress={() => set(field)(opt.value)}
          >
            <Text style={[
              styles.selectText,
              { color: form[field] === opt.value ? colors.primaryForeground : colors.mutedForeground },
            ]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          {existingTeacher ? 'Edit Teacher' : 'Add Teacher'}
        </Text>
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: colors.accent }, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator size="small" color="#FFFFFF" />
            : <Text style={styles.saveBtnText}>Save</Text>
          }
        </TouchableOpacity>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomPad + 40, paddingTop: 16 }}
      >
        {/* Photo */}
        <TouchableOpacity style={styles.photoSection} onPress={pickPhoto}>
          <Avatar name={form.fullName || 'Teacher'} photoUri={form.photoUri} size={80} />
          <Text style={[styles.photoLabel, { color: colors.accent }]}>Change Photo</Text>
        </TouchableOpacity>

        <Field label="Full Name *" field="fullName" placeholder="e.g. Priya Sharma" />
        <Field label="Email *" field="email" placeholder="teacher@sankalp.edu" keyboardType="email-address" />
        <Field label="Phone *" field="phone" placeholder="9876543210" keyboardType="phone-pad" />
        <Field label="Subject *" field="subject" placeholder="e.g. Mathematics" />
        <Field label="Qualification *" field="qualification" placeholder="e.g. M.Sc. Mathematics" />
        <Field label="Experience (years)" field="experience" placeholder="5" keyboardType="numeric" />
        <Field label="Date of Birth" field="dateOfBirth" placeholder="YYYY-MM-DD" />
        <Field label="Joining Date" field="joiningDate" placeholder="YYYY-MM-DD" />
        <Field label="Address" field="address" placeholder="Full address" multiline />
        <Field label="Emergency Contact" field="emergencyContact" placeholder="Phone number" keyboardType="phone-pad" />
        <Field label="Salary (optional)" field="salary" placeholder="Monthly salary" keyboardType="numeric" />
        <Field label="Notes" field="notes" placeholder="Any additional notes..." multiline />

        <SelectRow
          label="Gender"
          field="gender"
          options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
            { value: 'other', label: 'Other' },
          ]}
        />
        <SelectRow
          label="Employment Type"
          field="employmentStatus"
          options={[
            { value: 'full-time', label: 'Full-time' },
            { value: 'part-time', label: 'Part-time' },
            { value: 'contractual', label: 'Contractual' },
          ]}
        />

        {/* Active toggle */}
        <View style={styles.toggleRow}>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Active Status</Text>
          <TouchableOpacity
            style={[styles.toggle, { backgroundColor: form.isActive ? colors.success : colors.muted }]}
            onPress={() => set('isActive')(!form.isActive)}
          >
            <View style={[styles.toggleKnob, form.isActive && styles.toggleKnobOn]} />
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 17, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: 10 },
  saveBtnText: { fontSize: 14, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  photoSection: { alignItems: 'center', gap: 10, marginBottom: 24, paddingVertical: 8 },
  photoLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  fieldWrap: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 7 },
  fieldInput: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, minHeight: 48 },
  input: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular', paddingVertical: 12 },
  fieldError: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 4 },
  selectRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selectPill: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  selectText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  toggle: { width: 48, height: 28, borderRadius: 14, padding: 2 },
  toggleKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' },
  toggleKnobOn: { transform: [{ translateX: 20 }] },
});
