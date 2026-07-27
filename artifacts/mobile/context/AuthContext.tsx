import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authStorage, userStorage, hashPassword } from '@/utils/storage';
import { AuthUser, StoredUser } from '@/types';
import { generateId } from '@/utils/helpers';

// ─── Context Types ────────────────────────────────────────────────────────────
interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  hasAccounts: boolean; // false on first launch → go to signup
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAccounts, setHasAccounts] = useState(false);

  useEffect(() => {
    (async () => {
      const [saved, count] = await Promise.all([
        authStorage.get(),
        userStorage.count(),
      ]);
      setUser(saved);
      setHasAccounts(count > 0);
      setIsLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const found = await userStorage.findByEmail(email.trim());
    if (!found) {
      return { success: false, error: 'No account found with this email' };
    }
    if (found.passwordHash !== hashPassword(password)) {
      return { success: false, error: 'Incorrect password' };
    }
    const authUser: AuthUser = {
      id: found.id,
      role: found.role,
      name: found.name,
      email: found.email,
      teacherId: found.teacherId,
    };
    await authStorage.set(authUser);
    setUser(authUser);
    return { success: true };
  };

  const signup = async (name: string, email: string, password: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    const existing = await userStorage.findByEmail(trimmedEmail);
    if (existing) {
      return { success: false, error: 'An account with this email already exists' };
    }

    const count = await userStorage.count();
    // First account ever created becomes the admin
    const role: 'admin' | 'teacher' = count === 0 ? 'admin' : 'teacher';

    const newUser: StoredUser = {
      id: generateId(),
      name: name.trim(),
      email: trimmedEmail,
      passwordHash: hashPassword(password),
      role,
      createdAt: new Date().toISOString(),
    };

    await userStorage.add(newUser);
    setHasAccounts(true);

    // Auto-login after signup
    const authUser: AuthUser = {
      id: newUser.id,
      role: newUser.role,
      name: newUser.name,
      email: newUser.email,
    };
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
      value={{ user, isLoading, hasAccounts, login, signup, logout, isAdmin: user?.role === 'admin' }}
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
