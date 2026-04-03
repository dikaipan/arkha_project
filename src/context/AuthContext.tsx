/**
 * ARKHA Offline Authentication
 * Local PIN-based authentication - No internet required
 */

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { db, createUser, authenticateUser, getFirstUser, getAllUsers, User } from '../lib/db';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isFirstRun: boolean;
  login: (displayName: string, pin: string) => Promise<void>;
  setupFirstUser: (displayName: string, pin: string) => Promise<void>;
  logout: () => Promise<void>;
  changePin: (oldPin: string, newPin: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFirstRun, setIsFirstRun] = useState(false);

  // Check for existing user on mount
  useEffect(() => {
    async function checkAuth() {
      try {
        const existingUser = await getFirstUser();
        if (existingUser) {
          // Check if there's a logged-in session
          const sessionData = localStorage.getItem('arkha_session');
          if (sessionData) {
            const session = JSON.parse(sessionData);
            // Verify session is still valid (within 24 hours)
            if (session.userId && Date.now() - session.timestamp < 24 * 60 * 60 * 1000) {
              const allUsers = await getAllUsers();
              const sessionUser = allUsers.find(u => u.id === session.userId);
              if (sessionUser) {
                setUser(sessionUser);
              }
            }
          }
          setIsFirstRun(false);
        } else {
          setIsFirstRun(true);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        setIsFirstRun(true);
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, []);

  const setupFirstUser = async (displayName: string, pin: string): Promise<void> => {
    try {
      const newUser = await createUser(displayName, pin, 'admin');
      setUser(newUser);
      setIsFirstRun(false);
      // Save session
      localStorage.setItem('arkha_session', JSON.stringify({
        userId: newUser.id,
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error('Failed to create user:', error);
      throw error;
    }
  };

  const login = async (displayName: string, pin: string): Promise<void> => {
    try {
      const authenticatedUser = await authenticateUser(displayName, pin);
      if (!authenticatedUser) {
        throw new Error('Invalid credentials');
      }
      setUser(authenticatedUser);
      // Save session
      localStorage.setItem('arkha_session', JSON.stringify({
        userId: authenticatedUser.id,
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const logout = async (): Promise<void> => {
    setUser(null);
    localStorage.removeItem('arkha_session');
  };

  const changePin = async (oldPin: string, newPin: string): Promise<boolean> => {
    if (!user) return false;

    try {
      // Verify old PIN
      const authenticated = await authenticateUser(user.displayName, oldPin);
      if (!authenticated) {
        return false;
      }

      // Hash and store new PIN
      const { hashPin } = await import('../lib/db');
      const newPinHash = await hashPin(newPin);
      await db.users.update(user.id, { pinHash: newPinHash });
      return true;
    } catch (error) {
      console.error('Failed to change PIN:', error);
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isFirstRun,
      login,
      setupFirstUser,
      logout,
      changePin
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}