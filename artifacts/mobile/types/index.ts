// ─── Core Data Types ─────────────────────────────────────────────────────────

export interface Teacher {
  id: string;
  teacherId: string; // Auto-generated e.g. ST-001
  fullName: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth: string; // YYYY-MM-DD
  phone: string;
  email: string;
  address: string;
  emergencyContact: string;
  qualification: string;
  experience: number; // years
  subject: string;
  joiningDate: string; // YYYY-MM-DD
  employmentStatus: 'full-time' | 'part-time' | 'contractual';
  salary?: number;
  notes?: string;
  photoUri?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half-day' | 'on-leave' | 'holiday';

export interface AttendanceRecord {
  id: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  checkIn?: string; // ISO timestamp
  checkOut?: string; // ISO timestamp
  status: AttendanceStatus;
  isLate: boolean;
  isHalfDay: boolean;
  overtimeMinutes: number;
  notes?: string;
  manuallyEdited: boolean;
  editedBy?: string;
  createdAt: string;
}

export type LeaveType = 'casual' | 'sick' | 'emergency' | 'paid' | 'unpaid';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveRequest {
  id: string;
  teacherId: string;
  type: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  status: LeaveStatus;
  approvedBy?: string;
  comments?: string;
  appliedAt: string;
  updatedAt: string;
}

export type HolidayType = 'government' | 'festival' | 'institute' | 'exam' | 'event';

export interface Holiday {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  type: HolidayType;
  isWorkingDay: boolean;
}

export type NotificationType =
  | 'late'
  | 'missed-checkin'
  | 'missed-checkout'
  | 'leave-approved'
  | 'leave-rejected'
  | 'reminder'
  | 'summary';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  teacherId?: string;
}

export interface InstituteSettings {
  name: string;
  logoUri?: string;
  workStartTime: string; // "09:00"
  workEndTime: string; // "17:00"
  lateThresholdMinutes: number;
  halfDayThresholdHours: number;
  workingDays: number[]; // 0=Sun, 1=Mon … 6=Sat
}

export interface AuthUser {
  id: string;
  role: 'admin' | 'teacher';
  name: string;
  email: string;
  teacherId?: string; // only when role === 'teacher'
}

// Stored account (with hashed password) — never put in AuthUser
export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'teacher';
  teacherId?: string;
  createdAt: string;
}

export interface LeaveBalance {
  teacherId: string;
  casual: number;
  sick: number;
  emergency: number;
  paid: number;
  unpaid: number;
}

// ─── Analytics ───────────────────────────────────────────────────────────────

export interface TeacherStats {
  presentDays: number;
  absentDays: number;
  lateDays: number;
  halfDays: number;
  onLeaveDays: number;
  totalWorkingDays: number;
  attendancePercentage: number;
  latePercentage: number;
}

export interface DashboardStats {
  totalStaff: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  onLeaveToday: number;
  attendancePercentage: number;
  pendingLeaves: number;
}
