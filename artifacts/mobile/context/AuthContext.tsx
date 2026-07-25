import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authStorage } from '@/utils/storage';
import { AuthUser } from '@/types';

// ─── Demo Credentials ─────────────────────────────────────────────────────────
const DEMO_USERS: (AuthUser & { password: string })[] = [
  {
    id: 'admin-001',
    role: 'admin',
    name: 'Admin User',
    email: 'admin@sankalp.edu',
    password: 'Admin@123',
  },
  {
    id: 'teacher-001',
    role: 'teacher',
    name: 'Priya Sharma',
    email: 'priya.sharma@sankalp.edu',
    teacherId: 'ST-001',
    password: 'Teacher@123',
  },
];

// ─── Context Types ────────────────────────────────────────────────────────────
interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const saved = await authStorage.get();
      setUser(saved);
      setIsLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const found = DEMO_USERS.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
    );
    if (!found) {
      return { success: false, error: 'Invalid email or password' };
    }
    const { password: _pw, ...authUser } = found;
    await authStorage.set(authUser);
    setUser(authUser);
    return { success: true };
  };

  const logout = async () => {
    await authStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, logout, isAdmin: user?.role === 'admin' }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
