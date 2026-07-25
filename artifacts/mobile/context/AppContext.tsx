import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import {
  Teacher,
  AttendanceRecord,
  LeaveRequest,
  Holiday,
  AppNotification,
  InstituteSettings,
} from '@/types';
import {
  teacherStorage,
  attendanceStorage,
  leaveStorage,
  holidayStorage,
  notificationStorage,
  settingsStorage,
  seedDataIfNeeded,
} from '@/utils/storage';
import { generateId, today } from '@/utils/helpers';

interface AppContextType {
  teachers: Teacher[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  holidays: Holiday[];
  notifications: AppNotification[];
  settings: InstituteSettings;
  isLoading: boolean;

  // Teachers
  addTeacher: (t: Omit<Teacher, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTeacher: (t: Teacher) => Promise<void>;
  deleteTeacher: (id: string) => Promise<void>;

  // Attendance
  checkIn: (teacherId: string) => Promise<void>;
  checkOut: (teacherId: string) => Promise<void>;
  updateAttendance: (record: AttendanceRecord) => Promise<void>;
  todayRecord: (teacherId: string) => AttendanceRecord | undefined;

  // Leaves
  applyLeave: (l: Omit<LeaveRequest, 'id' | 'appliedAt' | 'updatedAt' | 'status'>) => Promise<void>;
  updateLeave: (l: LeaveRequest) => Promise<void>;
  approveLeave: (id: string, by: string) => Promise<void>;
  rejectLeave: (id: string, by: string, comments?: string) => Promise<void>;

  // Holidays
  addHoliday: (h: Omit<Holiday, 'id'>) => Promise<void>;

  // Notifications
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  unreadCount: number;

  // Settings
  updateSettings: (s: InstituteSettings) => Promise<void>;

  // Refresh
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [settings, setSettings] = useState<InstituteSettings>({
    name: 'Sankalp Tutorials',
    workStartTime: '09:00',
    workEndTime: '17:00',
    lateThresholdMinutes: 15,
    halfDayThresholdHours: 4,
    workingDays: [1, 2, 3, 4, 5, 6],
  });
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    await seedDataIfNeeded();
    const [t, a, l, h, n, s] = await Promise.all([
      teacherStorage.getAll(),
      attendanceStorage.getAll(),
      leaveStorage.getAll(),
      holidayStorage.getAll(),
      notificationStorage.getAll(),
      settingsStorage.get(),
    ]);
    setTeachers(t);
    setAttendance(a);
    setLeaves(l);
    setHolidays(h);
    setNotifications(n);
    setSettings(s);
    setIsLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const refresh = useCallback(async () => {
    const [t, a, l, h, n] = await Promise.all([
      teacherStorage.getAll(),
      attendanceStorage.getAll(),
      leaveStorage.getAll(),
      holidayStorage.getAll(),
      notificationStorage.getAll(),
    ]);
    setTeachers(t);
    setAttendance(a);
    setLeaves(l);
    setHolidays(h);
    setNotifications(n);
  }, []);

  // ── Teachers ──────────────────────────────────────────────────────────────
  const addTeacher = async (data: Omit<Teacher, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const teacherId = `ST-${String(teachers.length + 1).padStart(3, '0')}`;
    const t: Teacher = { ...data, id: generateId(), teacherId, createdAt: now, updatedAt: now };
    await teacherStorage.add(t);
    setTeachers(prev => [...prev, t]);
  };

  const updateTeacher = async (t: Teacher) => {
    const updated = { ...t, updatedAt: new Date().toISOString() };
    await teacherStorage.update(updated);
    setTeachers(prev => prev.map(x => x.id === t.id ? updated : x));
  };

  const deleteTeacher = async (id: string) => {
    await teacherStorage.delete(id);
    setTeachers(prev => prev.filter(t => t.id !== id));
  };

  // ── Attendance ────────────────────────────────────────────────────────────
  const todayRecord = (teacherId: string) =>
    attendance.find(r => r.teacherId === teacherId && r.date === today());

  const checkIn = async (teacherId: string) => {
    const existing = todayRecord(teacherId);
    if (existing) return;
    const now = new Date();
    const checkInIso = now.toISOString();
    const workStart = settings.workStartTime.split(':').map(Number);
    const startMinutes = workStart[0] * 60 + workStart[1];
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const isLate = currentMinutes > startMinutes + settings.lateThresholdMinutes;
    const record: AttendanceRecord = {
      id: generateId(),
      teacherId,
      date: today(),
      checkIn: checkInIso,
      status: isLate ? 'late' : 'present',
      isLate,
      isHalfDay: false,
      overtimeMinutes: 0,
      manuallyEdited: false,
      createdAt: checkInIso,
    };
    await attendanceStorage.add(record);
    setAttendance(prev => [...prev, record]);

    if (isLate) {
      const teacher = teachers.find(t => t.id === teacherId);
      const notif: AppNotification = {
        id: generateId(),
        title: 'Late Arrival',
        message: `${teacher?.fullName ?? 'A teacher'} checked in late.`,
        type: 'late',
        isRead: false,
        createdAt: checkInIso,
        teacherId,
      };
      await notificationStorage.add(notif);
      setNotifications(prev => [notif, ...prev]);
    }
  };

  const checkOut = async (teacherId: string) => {
    const record = todayRecord(teacherId);
    if (!record || record.checkOut) return;
    const now = new Date();
    const checkOutIso = now.toISOString();
    const workEnd = settings.workEndTime.split(':').map(Number);
    const endMinutes = workEnd[0] * 60 + workEnd[1];
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const overtimeMinutes = Math.max(0, currentMinutes - endMinutes);

    let workedHours = 0;
    if (record.checkIn) {
      const inTime = new Date(record.checkIn).getTime();
      workedHours = (now.getTime() - inTime) / (1000 * 60 * 60);
    }
    const isHalfDay = workedHours < settings.halfDayThresholdHours;

    const updated: AttendanceRecord = {
      ...record,
      checkOut: checkOutIso,
      overtimeMinutes,
      isHalfDay,
      status: isHalfDay ? 'half-day' : record.status,
    };
    await attendanceStorage.update(updated);
    setAttendance(prev => prev.map(r => r.id === updated.id ? updated : r));
  };

  const updateAttendance = async (record: AttendanceRecord) => {
    const updated = { ...record, manuallyEdited: true };
    await attendanceStorage.update(updated);
    setAttendance(prev => prev.map(r => r.id === updated.id ? updated : r));
  };

  // ── Leaves ────────────────────────────────────────────────────────────────
  const applyLeave = async (data: Omit<LeaveRequest, 'id' | 'appliedAt' | 'updatedAt' | 'status'>) => {
    const now = new Date().toISOString();
    const leave: LeaveRequest = { ...data, id: generateId(), status: 'pending', appliedAt: now, updatedAt: now };
    await leaveStorage.add(leave);
    setLeaves(prev => [...prev, leave]);

    const teacher = teachers.find(t => t.id === data.teacherId);
    const notif: AppNotification = {
      id: generateId(),
      title: 'Leave Application',
      message: `${teacher?.fullName ?? 'A teacher'} has applied for ${data.type} leave.`,
      type: 'reminder',
      isRead: false,
      createdAt: now,
      teacherId: data.teacherId,
    };
    await notificationStorage.add(notif);
    setNotifications(prev => [notif, ...prev]);
  };

  const updateLeave = async (leave: LeaveRequest) => {
    const updated = { ...leave, updatedAt: new Date().toISOString() };
    await leaveStorage.update(updated);
    setLeaves(prev => prev.map(l => l.id === leave.id ? updated : l));
  };

  const approveLeave = async (id: string, by: string) => {
    const leave = leaves.find(l => l.id === id);
    if (!leave) return;
    const updated: LeaveRequest = { ...leave, status: 'approved', approvedBy: by, updatedAt: new Date().toISOString() };
    await leaveStorage.update(updated);
    setLeaves(prev => prev.map(l => l.id === id ? updated : l));

    const teacher = teachers.find(t => t.id === leave.teacherId);
    const notif: AppNotification = {
      id: generateId(),
      title: 'Leave Approved',
      message: `Leave for ${teacher?.fullName ?? 'teacher'} has been approved.`,
      type: 'leave-approved',
      isRead: false,
      createdAt: new Date().toISOString(),
      teacherId: leave.teacherId,
    };
    await notificationStorage.add(notif);
    setNotifications(prev => [notif, ...prev]);
  };

  const rejectLeave = async (id: string, by: string, comments?: string) => {
    const leave = leaves.find(l => l.id === id);
    if (!leave) return;
    const updated: LeaveRequest = { ...leave, status: 'rejected', approvedBy: by, comments, updatedAt: new Date().toISOString() };
    await leaveStorage.update(updated);
    setLeaves(prev => prev.map(l => l.id === id ? updated : l));

    const teacher = teachers.find(t => t.id === leave.teacherId);
    const notif: AppNotification = {
      id: generateId(),
      title: 'Leave Rejected',
      message: `Leave for ${teacher?.fullName ?? 'teacher'} has been rejected.`,
      type: 'leave-rejected',
      isRead: false,
      createdAt: new Date().toISOString(),
      teacherId: leave.teacherId,
    };
    await notificationStorage.add(notif);
    setNotifications(prev => [notif, ...prev]);
  };

  // ── Holidays ──────────────────────────────────────────────────────────────
  const addHoliday = async (data: Omit<Holiday, 'id'>) => {
    const h: Holiday = { ...data, id: generateId() };
    await holidayStorage.add(h);
    setHolidays(prev => [...prev, h]);
  };

  // ── Notifications ─────────────────────────────────────────────────────────
  const markNotificationRead = async (id: string) => {
    await notificationStorage.markRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const markAllNotificationsRead = async () => {
    await notificationStorage.markAllRead();
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  // ── Settings ──────────────────────────────────────────────────────────────
  const updateSettings = async (s: InstituteSettings) => {
    await settingsStorage.set(s);
    setSettings(s);
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <AppContext.Provider
      value={{
        teachers, attendance, leaves, holidays, notifications, settings, isLoading,
        addTeacher, updateTeacher, deleteTeacher,
        checkIn, checkOut, updateAttendance, todayRecord,
        applyLeave, updateLeave, approveLeave, rejectLeave,
        addHoliday,
        markNotificationRead, markAllNotificationsRead, unreadCount,
        updateSettings,
        refresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
