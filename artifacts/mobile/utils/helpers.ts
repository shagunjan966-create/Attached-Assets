import { AttendanceRecord, AttendanceStatus, TeacherStats, LeaveStatus } from '@/types';

// ─── ID Generation ────────────────────────────────────────────────────────────

export function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function generateTeacherId(count: number): string {
  return `ST-${String(count).padStart(3, '0')}`;
}

// ─── Date Helpers ─────────────────────────────────────────────────────────────

export function today(): string {
  return new Date().toISOString().split('T')[0];
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatTime(isoStr?: string): string {
  if (!isoStr) return '--:--';
  const d = new Date(isoStr);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function formatMonthYear(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function getDayName(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { weekday: 'long' });
}

export function getMonthDates(year: number, month: number): string[] {
  const dates: string[] = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    dates.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return dates;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

export function isSameDay(a: string, b: string): boolean {
  return a.slice(0, 10) === b.slice(0, 10);
}

export function isToday(dateStr: string): boolean {
  return dateStr.slice(0, 10) === today();
}

export function isPastDate(dateStr: string): boolean {
  return dateStr < today();
}

export function getWeekDates(offset = 0): string[] {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - day + 1 + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toISOString().split('T')[0];
  });
}

export function dateDiffDays(start: string, end: string): number {
  const s = new Date(start);
  const e = new Date(end);
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ─── Attendance Helpers ────────────────────────────────────────────────────────

const WORK_START = '09:00';
const WORK_END = '17:00';
const LATE_THRESHOLD = 15; // minutes
const HALF_DAY_HOURS = 4;

export function detectLate(checkInIso?: string): boolean {
  if (!checkInIso) return false;
  const d = new Date(checkInIso);
  const minutes = d.getHours() * 60 + d.getMinutes();
  return minutes > timeToMinutes(WORK_START) + LATE_THRESHOLD;
}

export function detectHalfDay(checkInIso?: string, checkOutIso?: string): boolean {
  if (!checkInIso || !checkOutIso) return false;
  const inTime = new Date(checkInIso).getTime();
  const outTime = new Date(checkOutIso).getTime();
  const hoursWorked = (outTime - inTime) / (1000 * 60 * 60);
  return hoursWorked < HALF_DAY_HOURS;
}

export function calcOvertime(checkOutIso?: string): number {
  if (!checkOutIso) return 0;
  const d = new Date(checkOutIso);
  const minutes = d.getHours() * 60 + d.getMinutes();
  const endMinutes = timeToMinutes(WORK_END);
  return Math.max(0, minutes - endMinutes);
}

export function determineStatus(
  checkIn?: string,
  checkOut?: string,
  isOnLeave = false,
  isHoliday = false,
): AttendanceStatus {
  if (isHoliday) return 'holiday';
  if (isOnLeave) return 'on-leave';
  if (!checkIn) return 'absent';
  const isLate = detectLate(checkIn);
  const isHalfDay = detectHalfDay(checkIn, checkOut);
  if (isHalfDay) return 'half-day';
  if (isLate) return 'late';
  return 'present';
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export function calcTeacherStats(records: AttendanceRecord[]): TeacherStats {
  const presentDays = records.filter(r => r.status === 'present').length;
  const absentDays = records.filter(r => r.status === 'absent').length;
  const lateDays = records.filter(r => r.status === 'late').length;
  const halfDays = records.filter(r => r.status === 'half-day').length;
  const onLeaveDays = records.filter(r => r.status === 'on-leave').length;
  const totalWorkingDays = records.filter(r => r.status !== 'holiday').length;
  const attendedDays = presentDays + lateDays + halfDays;
  return {
    presentDays,
    absentDays,
    lateDays,
    halfDays,
    onLeaveDays,
    totalWorkingDays,
    attendancePercentage: totalWorkingDays > 0 ? Math.round((attendedDays / totalWorkingDays) * 100) : 0,
    latePercentage: attendedDays > 0 ? Math.round((lateDays / attendedDays) * 100) : 0,
  };
}

// ─── UI Helpers ───────────────────────────────────────────────────────────────

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function getAvatarColor(name: string): string {
  const colors = ['#1B2A4A', '#7C3AED', '#059669', '#DC2626', '#D97706', '#2563EB', '#0891B2', '#BE185D'];
  let hash = 0;
  for (const ch of name) hash = ch.charCodeAt(0) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

export function statusColor(status: AttendanceStatus): {
  bg: string;
  text: string;
  label: string;
} {
  switch (status) {
    case 'present': return { bg: '#D1FAE5', text: '#059669', label: 'Present' };
    case 'late': return { bg: '#FEF3C7', text: '#D97706', label: 'Late' };
    case 'absent': return { bg: '#FEE2E2', text: '#DC2626', label: 'Absent' };
    case 'half-day': return { bg: '#DBEAFE', text: '#2563EB', label: 'Half Day' };
    case 'on-leave': return { bg: '#EDE9FE', text: '#7C3AED', label: 'On Leave' };
    case 'holiday': return { bg: '#F1F5F9', text: '#64748B', label: 'Holiday' };
  }
}

export function leaveTypeColor(type: string): { bg: string; text: string } {
  switch (type) {
    case 'casual': return { bg: '#DBEAFE', text: '#2563EB' };
    case 'sick': return { bg: '#FEE2E2', text: '#DC2626' };
    case 'emergency': return { bg: '#FFEDD5', text: '#EA580C' };
    case 'paid': return { bg: '#D1FAE5', text: '#059669' };
    case 'unpaid': return { bg: '#F1F5F9', text: '#64748B' };
    default: return { bg: '#F1F5F9', text: '#64748B' };
  }
}

export function leaveStatusColor(status: LeaveStatus): { bg: string; text: string } {
  switch (status) {
    case 'pending': return { bg: '#FEF3C7', text: '#D97706' };
    case 'approved': return { bg: '#D1FAE5', text: '#059669' };
    case 'rejected': return { bg: '#FEE2E2', text: '#DC2626' };
  }
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function pluralize(count: number, word: string): string {
  return `${count} ${count === 1 ? word : word + 's'}`;
}
