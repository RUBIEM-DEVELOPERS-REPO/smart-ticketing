'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { createClientAuth, AuthUser, AuthError } from '@/lib/auth';

// Demo credentials for testing
const DEMO_USERS = {
  'admin@aia.com': { password: 'Password123', fullName: 'Admin User', userType: 'admin' as const },
  'attendee@aia.com': { password: 'Attendee123', fullName: 'Attendee User', userType: 'attendee' as const },
};

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, fullName: string, userType: 'admin' | 'attendee') => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientAuth();

  // Check if user is already logged in on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session?.user) {
            // Fetch user profile from database
            const { data: profile } = await supabase
              .from('auth_users')
              .select('*')
              .eq('id', data.session.user.id)
              .single();

            if (profile) {
              setUser({
                id: profile.id,
                email: profile.email,
                user_type: profile.user_type,
                full_name: profile.full_name,
                created_at: profile.created_at,
              });
            }
          }
        }

        // Check localStorage fallback
        const stored = localStorage.getItem('auth_session');
        if (stored && !user) {
          const session = JSON.parse(stored);
          setUser(session);
        }
      } catch (err) {
        console.error('Session check failed:', err);
        // Try localStorage fallback
        const stored = localStorage.getItem('auth_session');
        if (stored) {
          const session = JSON.parse(stored);
          setUser(session);
        }
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    // Subscribe to auth changes
    if (supabase) {
      const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          const { data: profile } = await supabase
            .from('auth_users')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profile) {
            setUser({
              id: profile.id,
              email: profile.email,
              user_type: profile.user_type,
              full_name: profile.full_name,
              created_at: profile.created_at,
            });
          }
        } else {
          setUser(null);
        }
      });

      return () => {
        authListener?.subscription.unsubscribe();
      };
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setError(null);
      setLoading(true);

      // Try Supabase first if configured
      if (supabase) {
        try {
          const { data, error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (!authError && data.user) {
            const { data: profile, error: profileError } = await supabase
              .from('auth_users')
              .select('*')
              .eq('id', data.user.id)
              .single();

            if (!profileError && profile) {
              const authUser: AuthUser = {
                id: profile.id,
                email: profile.email,
                user_type: profile.user_type,
                full_name: profile.full_name,
                created_at: profile.created_at,
              };

              setUser(authUser);
              localStorage.setItem('auth_session', JSON.stringify(authUser));
              return;
            }
          }
        } catch (supabaseErr) {
          console.warn('Supabase login failed, trying fallback:', supabaseErr);
        }
      }

      // Fallback: Demo credentials authentication
      const demoUser = DEMO_USERS[email as keyof typeof DEMO_USERS];
      if (!demoUser) {
        throw new AuthError('Invalid email address', 'invalid_email');
      }

      if (demoUser.password !== password) {
        throw new AuthError('Invalid password', 'invalid_password');
      }

      // Create demo user session
      const authUser: AuthUser = {
        id: `demo-${email.split('@')[0]}-${Date.now()}`,
        email,
        user_type: demoUser.userType,
        full_name: demoUser.fullName,
        created_at: new Date().toISOString(),
      };

      setUser(authUser);
      localStorage.setItem('auth_session', JSON.stringify(authUser));
    } catch (err) {
      const message = err instanceof AuthError ? err.message : 'Login failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (email: string, password: string, fullName: string, userType: 'admin' | 'attendee') => {
    try {
      setError(null);
      setLoading(true);

      if (supabase) {
        try {
          const { data, error: signupError } = await supabase.auth.signUp({
            email,
            password,
          });

          if (!signupError && data.user) {
            // Create user profile
            const { data: profile, error: profileError } = await supabase
              .from('auth_users')
              .insert({
                id: data.user.id,
                email,
                full_name: fullName,
                user_type: userType,
              })
              .select()
              .single();

            if (!profileError && profile) {
              const authUser: AuthUser = {
                id: profile.id,
                email: profile.email,
                user_type: profile.user_type,
                full_name: profile.full_name,
                created_at: profile.created_at,
              };

              setUser(authUser);
              localStorage.setItem('auth_session', JSON.stringify(authUser));
              return;
            }
          }
        } catch (supabaseErr) {
          console.warn('Supabase signup failed, using fallback:', supabaseErr);
        }
      }

      // Fallback: Demo signup (just create a session)
      const authUser: AuthUser = {
        id: `demo-user-${Date.now()}`,
        email,
        user_type: userType,
        full_name: fullName,
        created_at: new Date().toISOString(),
      };

      setUser(authUser);
      localStorage.setItem('auth_session', JSON.stringify(authUser));
    } catch (err) {
      const message = err instanceof AuthError ? err.message : 'Signup failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setError(null);
      if (supabase) {
        await supabase.auth.signOut();
      }
      setUser(null);
      localStorage.removeItem('auth_session');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Logout failed';
      setError(message);
      throw err;
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    error,
    login,
    signup,
    logout,
    isAuthenticated: !!user,
    isAdmin: user?.user_type === 'admin',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
