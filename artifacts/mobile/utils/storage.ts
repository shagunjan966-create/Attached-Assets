import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Teacher,
  AttendanceRecord,
  LeaveRequest,
  Holiday,
  AppNotification,
  InstituteSettings,
  AuthUser,
} from '@/types';
import { today } from './helpers';

// ─── Keys ─────────────────────────────────────────────────────────────────────
const KEYS = {
  AUTH_USER: '@sankalp/auth_user',
  TEACHERS: '@sankalp/teachers',
  ATTENDANCE: '@sankalp/attendance',
  LEAVES: '@sankalp/leaves',
  HOLIDAYS: '@sankalp/holidays',
  NOTIFICATIONS: '@sankalp/notifications',
  SETTINGS: '@sankalp/settings',
  SEEDED: '@sankalp/seeded_v2', // bumped to wipe old mock data
};

// ─── Generic helpers ──────────────────────────────────────────────────────────
async function getItem<T>(key: string): Promise<T | null> {
  try {
    const v = await AsyncStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}

async function setItem<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authStorage = {
  get: () => getItem<AuthUser>(KEYS.AUTH_USER),
  set: (user: AuthUser) => setItem(KEYS.AUTH_USER, user),
  clear: () => AsyncStorage.removeItem(KEYS.AUTH_USER),
};

// ─── Teachers ─────────────────────────────────────────────────────────────────
export const teacherStorage = {
  getAll: async (): Promise<Teacher[]> => (await getItem<Teacher[]>(KEYS.TEACHERS)) ?? [],
  save: async (teachers: Teacher[]): Promise<void> => setItem(KEYS.TEACHERS, teachers),
  add: async (teacher: Teacher): Promise<void> => {
    const all = await teacherStorage.getAll();
    await teacherStorage.save([...all, teacher]);
  },
  update: async (updated: Teacher): Promise<void> => {
    const all = await teacherStorage.getAll();
    await teacherStorage.save(all.map(t => (t.id === updated.id ? updated : t)));
  },
  delete: async (id: string): Promise<void> => {
    const all = await teacherStorage.getAll();
    await teacherStorage.save(all.filter(t => t.id !== id));
  },
};

// ─── Attendance ───────────────────────────────────────────────────────────────
export const attendanceStorage = {
  getAll: async (): Promise<AttendanceRecord[]> =>
    (await getItem<AttendanceRecord[]>(KEYS.ATTENDANCE)) ?? [],
  save: async (records: AttendanceRecord[]): Promise<void> => setItem(KEYS.ATTENDANCE, records),
  add: async (record: AttendanceRecord): Promise<void> => {
    const all = await attendanceStorage.getAll();
    await attendanceStorage.save([...all, record]);
  },
  update: async (updated: AttendanceRecord): Promise<void> => {
    const all = await attendanceStorage.getAll();
    await attendanceStorage.save(all.map(r => (r.id === updated.id ? updated : r)));
  },
  getByTeacher: async (teacherId: string): Promise<AttendanceRecord[]> => {
    const all = await attendanceStorage.getAll();
    return all.filter(r => r.teacherId === teacherId);
  },
  getByDate: async (date: string): Promise<AttendanceRecord[]> => {
    const all = await attendanceStorage.getAll();
    return all.filter(r => r.date === date);
  },
  getTodayRecord: async (teacherId: string): Promise<AttendanceRecord | null> => {
    const all = await attendanceStorage.getAll();
    return all.find(r => r.teacherId === teacherId && r.date === today()) ?? null;
  },
};

// ─── Leaves ───────────────────────────────────────────────────────────────────
export const leaveStorage = {
  getAll: async (): Promise<LeaveRequest[]> =>
    (await getItem<LeaveRequest[]>(KEYS.LEAVES)) ?? [],
  save: async (leaves: LeaveRequest[]): Promise<void> => setItem(KEYS.LEAVES, leaves),
  add: async (leave: LeaveRequest): Promise<void> => {
    const all = await leaveStorage.getAll();
    await leaveStorage.save([...all, leave]);
  },
  update: async (updated: LeaveRequest): Promise<void> => {
    const all = await leaveStorage.getAll();
    await leaveStorage.save(all.map(l => (l.id === updated.id ? updated : l)));
  },
  getByTeacher: async (teacherId: string): Promise<LeaveRequest[]> => {
    const all = await leaveStorage.getAll();
    return all.filter(l => l.teacherId === teacherId);
  },
};

// ─── Holidays ─────────────────────────────────────────────────────────────────
export const holidayStorage = {
  getAll: async (): Promise<Holiday[]> => (await getItem<Holiday[]>(KEYS.HOLIDAYS)) ?? [],
  save: async (holidays: Holiday[]): Promise<void> => setItem(KEYS.HOLIDAYS, holidays),
  add: async (holiday: Holiday): Promise<void> => {
    const all = await holidayStorage.getAll();
    await holidayStorage.save([...all, holiday]);
  },
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const notificationStorage = {
  getAll: async (): Promise<AppNotification[]> =>
    (await getItem<AppNotification[]>(KEYS.NOTIFICATIONS)) ?? [],
  save: async (notifications: AppNotification[]): Promise<void> =>
    setItem(KEYS.NOTIFICATIONS, notifications),
  add: async (n: AppNotification): Promise<void> => {
    const all = await notificationStorage.getAll();
    await notificationStorage.save([n, ...all]);
  },
  markRead: async (id: string): Promise<void> => {
    const all = await notificationStorage.getAll();
    await notificationStorage.save(all.map(n => (n.id === id ? { ...n, isRead: true } : n)));
  },
  markAllRead: async (): Promise<void> => {
    const all = await notificationStorage.getAll();
    await notificationStorage.save(all.map(n => ({ ...n, isRead: true })));
  },
};

// ─── Settings ─────────────────────────────────────────────────────────────────
const DEFAULT_SETTINGS: InstituteSettings = {
  name: 'Sankalp Tutorials',
  workStartTime: '09:00',
  workEndTime: '17:00',
  lateThresholdMinutes: 15,
  halfDayThresholdHours: 4,
  workingDays: [1, 2, 3, 4, 5, 6], // Mon–Sat
};

export const settingsStorage = {
  get: async (): Promise<InstituteSettings> =>
    (await getItem<InstituteSettings>(KEYS.SETTINGS)) ?? DEFAULT_SETTINGS,
  set: async (settings: InstituteSettings): Promise<void> => setItem(KEYS.SETTINGS, settings),
};

// ─── Initialise ───────────────────────────────────────────────────────────────
// Clears any old mock/seed data and starts with a clean slate.
// Re-runs whenever the SEEDED key version is bumped.
export async function seedDataIfNeeded(): Promise<void> {
  const initialised = await AsyncStorage.getItem(KEYS.SEEDED);
  if (initialised) return;

  // Wipe any stale data from previous versions
  await teacherStorage.save([]);
  await attendanceStorage.save([]);
  await leaveStorage.save([]);
  await holidayStorage.save([]);
  await notificationStorage.save([]);

  // Apply default settings (no-op if already set)
  const existing = await getItem<InstituteSettings>(KEYS.SETTINGS);
  if (!existing) {
    await settingsStorage.set({
      name: 'Sankalp Tutorials',
      workStartTime: '09:00',
      workEndTime: '17:00',
      lateThresholdMinutes: 15,
      halfDayThresholdHours: 4,
      workingDays: [1, 2, 3, 4, 5, 6],
    });
  }

  await AsyncStorage.setItem(KEYS.SEEDED, 'true');
}

