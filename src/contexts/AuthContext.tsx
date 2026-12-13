import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface AdminUser { id: string; email: string }
interface AuthContextType {
  user: AdminUser | null;
  isAdmin: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = async () => {
    try {
      const data = await apiRequest<{ user: AdminUser | null }>('/api/auth/session');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { void refreshSession(); }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const data = await apiRequest<{ user: AdminUser }>('/api/auth/login', {
        method: 'POST', body: JSON.stringify({ email, password }),
      });
      setUser(data.user);
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); }
    finally { setUser(null); }
  };

  return (
    <AuthContext.Provider value={{ user, isAdmin: Boolean(user), isLoading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
