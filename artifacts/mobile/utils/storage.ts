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
import { generateId, generateTeacherId, today } from './helpers';

// ─── Keys ─────────────────────────────────────────────────────────────────────
const KEYS = {
  AUTH_USER: '@sankalp/auth_user',
  TEACHERS: '@sankalp/teachers',
  ATTENDANCE: '@sankalp/attendance',
  LEAVES: '@sankalp/leaves',
  HOLIDAYS: '@sankalp/holidays',
  NOTIFICATIONS: '@sankalp/notifications',
  SETTINGS: '@sankalp/settings',
  SEEDED: '@sankalp/seeded',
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

// ─── Seed Data ────────────────────────────────────────────────────────────────
export async function seedDataIfNeeded(): Promise<void> {
  const seeded = await AsyncStorage.getItem(KEYS.SEEDED);
  if (seeded) return;

  const now = new Date().toISOString();
  const teachers: Teacher[] = [
    {
      id: generateId(),
      teacherId: 'ST-001',
      fullName: 'Priya Sharma',
      gender: 'female',
      dateOfBirth: '1988-03-15',
      phone: '9876543210',
      email: 'priya.sharma@sankalp.edu',
      address: '12, Laxmi Nagar, Pune',
      emergencyContact: '9876500001',
      qualification: 'M.Sc. Mathematics',
      experience: 8,
      subject: 'Mathematics',
      joiningDate: '2019-06-01',
      employmentStatus: 'full-time',
      salary: 45000,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      teacherId: 'ST-002',
      fullName: 'Rajesh Kulkarni',
      gender: 'male',
      dateOfBirth: '1985-07-20',
      phone: '9876543211',
      email: 'rajesh.kulkarni@sankalp.edu',
      address: '45, Shivaji Nagar, Pune',
      emergencyContact: '9876500002',
      qualification: 'M.Sc. Physics',
      experience: 12,
      subject: 'Physics',
      joiningDate: '2017-08-15',
      employmentStatus: 'full-time',
      salary: 52000,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      teacherId: 'ST-003',
      fullName: 'Sunita Desai',
      gender: 'female',
      dateOfBirth: '1990-11-05',
      phone: '9876543212',
      email: 'sunita.desai@sankalp.edu',
      address: '78, Kothrud, Pune',
      emergencyContact: '9876500003',
      qualification: 'M.Sc. Chemistry',
      experience: 6,
      subject: 'Chemistry',
      joiningDate: '2021-01-10',
      employmentStatus: 'full-time',
      salary: 40000,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      teacherId: 'ST-004',
      fullName: 'Amit Joshi',
      gender: 'male',
      dateOfBirth: '1992-04-18',
      phone: '9876543213',
      email: 'amit.joshi@sankalp.edu',
      address: '34, Hadapsar, Pune',
      emergencyContact: '9876500004',
      qualification: 'B.E. Computer Science',
      experience: 4,
      subject: 'Computer Science',
      joiningDate: '2022-07-01',
      employmentStatus: 'full-time',
      salary: 38000,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      teacherId: 'ST-005',
      fullName: 'Meena Patil',
      gender: 'female',
      dateOfBirth: '1987-09-25',
      phone: '9876543214',
      email: 'meena.patil@sankalp.edu',
      address: '56, Baner, Pune',
      emergencyContact: '9876500005',
      qualification: 'M.A. English',
      experience: 10,
      subject: 'English',
      joiningDate: '2018-03-15',
      employmentStatus: 'full-time',
      salary: 42000,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      teacherId: 'ST-006',
      fullName: 'Vikram Singh',
      gender: 'male',
      dateOfBirth: '1983-12-10',
      phone: '9876543215',
      email: 'vikram.singh@sankalp.edu',
      address: '23, Wakad, Pune',
      emergencyContact: '9876500006',
      qualification: 'M.A. History',
      experience: 15,
      subject: 'Social Studies',
      joiningDate: '2015-06-01',
      employmentStatus: 'part-time',
      salary: 28000,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  await teacherStorage.save(teachers);

  // Seed attendance for last 30 days
  const attendance: AttendanceRecord[] = [];
  const statuses: AttendanceStatus[] = ['present', 'present', 'present', 'late', 'present', 'absent'];

  for (const teacher of teachers) {
    for (let d = 29; d >= 0; d--) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      const dayOfWeek = date.getDay();
      if (dayOfWeek === 0) continue; // Skip Sunday

      const dateStr = date.toISOString().split('T')[0];
      const isToday = d === 0;
      const statusIdx = Math.floor(Math.random() * statuses.length);
      const status = statuses[statusIdx] as AttendanceStatus;

      if (status === 'absent') {
        attendance.push({
          id: generateId(),
          teacherId: teacher.id,
          date: dateStr,
          status: 'absent',
          isLate: false,
          isHalfDay: false,
          overtimeMinutes: 0,
          manuallyEdited: false,
          createdAt: now,
        });
      } else if (!isToday) {
        const checkInH = status === 'late' ? 9 + Math.floor(Math.random() * 2) : 9;
        const checkInM = status === 'late' ? 20 + Math.floor(Math.random() * 30) : Math.floor(Math.random() * 10);
        const checkInDate = new Date(dateStr);
        checkInDate.setHours(checkInH, checkInM, 0, 0);
        const checkOutDate = new Date(dateStr);
        checkOutDate.setHours(17, Math.floor(Math.random() * 30), 0, 0);

        attendance.push({
          id: generateId(),
          teacherId: teacher.id,
          date: dateStr,
          checkIn: checkInDate.toISOString(),
          checkOut: checkOutDate.toISOString(),
          status,
          isLate: status === 'late',
          isHalfDay: false,
          overtimeMinutes: Math.floor(Math.random() * 30),
          manuallyEdited: false,
          createdAt: now,
        });
      }
    }
  }

  await attendanceStorage.save(attendance);

  // Seed leaves
  const leaves: LeaveRequest[] = [
    {
      id: generateId(),
      teacherId: teachers[0].id,
      type: 'sick',
      startDate: '2025-07-10',
      endDate: '2025-07-11',
      reason: 'Fever and cold',
      status: 'approved',
      approvedBy: 'Admin',
      appliedAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      teacherId: teachers[1].id,
      type: 'casual',
      startDate: '2025-07-28',
      endDate: '2025-07-28',
      reason: 'Personal work',
      status: 'pending',
      appliedAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      teacherId: teachers[2].id,
      type: 'casual',
      startDate: '2025-07-20',
      endDate: '2025-07-21',
      reason: 'Family function',
      status: 'approved',
      approvedBy: 'Admin',
      appliedAt: now,
      updatedAt: now,
    },
  ];

  await leaveStorage.save(leaves);

  // Seed holidays
  const holidays: Holiday[] = [
    { id: generateId(), name: 'Independence Day', date: '2025-08-15', type: 'government', isWorkingDay: false },
    { id: generateId(), name: 'Ganesh Chaturthi', date: '2025-08-27', type: 'festival', isWorkingDay: false },
    { id: generateId(), name: 'Gandhi Jayanti', date: '2025-10-02', type: 'government', isWorkingDay: false },
    { id: generateId(), name: 'Diwali', date: '2025-10-20', type: 'festival', isWorkingDay: false },
    { id: generateId(), name: 'Diwali', date: '2025-10-21', type: 'festival', isWorkingDay: false },
    { id: generateId(), name: 'Annual Exam', date: '2025-09-15', type: 'exam', isWorkingDay: true },
    { id: generateId(), name: 'Annual Exam', date: '2025-09-16', type: 'exam', isWorkingDay: true },
    { id: generateId(), name: 'Annual Sports Day', date: '2025-09-05', type: 'event', isWorkingDay: true },
  ];

  await holidayStorage.save(holidays);

  // Seed notifications
  const notifications: AppNotification[] = [
    {
      id: generateId(),
      title: 'Late Arrival',
      message: 'Rajesh Kulkarni checked in at 9:35 AM today.',
      type: 'late',
      isRead: false,
      createdAt: now,
      teacherId: teachers[1].id,
    },
    {
      id: generateId(),
      title: 'Leave Request',
      message: 'Rajesh Kulkarni has applied for casual leave on July 28.',
      type: 'reminder',
      isRead: false,
      createdAt: now,
      teacherId: teachers[1].id,
    },
    {
      id: generateId(),
      title: 'Daily Summary',
      message: '5 out of 6 teachers present today. 1 on leave.',
      type: 'summary',
      isRead: true,
      createdAt: now,
    },
  ];

  await notificationStorage.save(notifications);

  await AsyncStorage.setItem(KEYS.SEEDED, 'true');
}

