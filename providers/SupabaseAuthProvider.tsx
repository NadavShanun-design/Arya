import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase, authHelpers, isSupabaseReady } from '@/lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Types
interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isGuest: boolean;
  signIn: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signUp: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<void>;
  signInAsGuest: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ data: any; error: any }>;
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Guest user ID constant
const GUEST_USER_ID = 'guest-user-12345';

// AuthProvider component
export const SupabaseAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  // Initialize auth state
  useEffect(() => {
    initializeAuth();
    
    // Only set up auth listener if Supabase is configured
    if (isSupabaseReady) {
      // Listen for auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, session) => {
          console.log('Auth state changed:', event, session?.user?.email);
          
          if (session?.user) {
            setUser(session.user);
            setSession(session);
            setIsGuest(false);
            // Store auth state
            await AsyncStorage.setItem('auth_user', JSON.stringify(session.user));
            await AsyncStorage.setItem('auth_session', JSON.stringify(session));
            await AsyncStorage.removeItem('guest_mode');
          } else {
            setUser(null);
            setSession(null);
            setIsGuest(false);
            // Clear auth state
            await AsyncStorage.removeItem('auth_user');
            await AsyncStorage.removeItem('auth_session');
            await AsyncStorage.removeItem('guest_mode');
          }
          
          setLoading(false);
        }
      );

      return () => subscription.unsubscribe();
    } else {
      // If Supabase is not configured, just finish loading
      setLoading(false);
    }
  }, []);

  const initializeAuth = async () => {
    try {
      // Check if user is in guest mode
      const guestMode = await AsyncStorage.getItem('guest_mode');
      if (guestMode === 'true') {
        setIsGuest(true);
        setLoading(false);
        return;
      }

      // Check for existing session
      const { data, error } = await authHelpers.getSession();
      if (error) {
        console.error('Error getting session:', error);
      } else if (data.session) {
        setUser(data.session.user);
        setSession(data.session);
        setIsGuest(false);
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      if (!isSupabaseReady) {
        return { data: null, error: { message: 'Authentication is not configured. Please use Guest Sign-in.' } };
      }
      const result = await authHelpers.signIn(email, password);
      return result;
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string) => {
    setLoading(true);
    try {
      if (!isSupabaseReady) {
        return { data: null, error: { message: 'Authentication is not configured. Please use Guest Sign-in.' } };
      }
      const result = await authHelpers.signUp(email, password);
      return result;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
      await authHelpers.signOut();
      setUser(null);
      setSession(null);
      setIsGuest(false);
      // Clear all stored data
      await AsyncStorage.multiRemove([
        'auth_user',
        'auth_session',
        'guest_mode',
        'user_profile',
      ]);
    } catch (error) {
      console.error('Error signing out:', error);
    } finally {
      setLoading(false);
    }
  };

  const signInAsGuest = async () => {
    setLoading(true);
    try {
      // Create a mock guest user object
      const guestUser: User = {
        id: GUEST_USER_ID,
        email: 'guest@example.com',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        aud: 'authenticated',
        role: 'authenticated',
        app_metadata: {},
        user_metadata: {},
      };

      setUser(guestUser);
      setSession(null); // No real session for guest
      setIsGuest(true);
      
      // Store guest mode
      await AsyncStorage.setItem('guest_mode', 'true');
      await AsyncStorage.setItem('auth_user', JSON.stringify(guestUser));
      await AsyncStorage.removeItem('auth_session');
      
      console.log('Signed in as guest user');
    } catch (error) {
      console.error('Error signing in as guest:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    return await authHelpers.resetPassword(email);
  };

  const value: AuthContextType = {
    user,
    session,
    loading,
    isGuest,
    signIn,
    signUp,
    signOut,
    signInAsGuest,
    resetPassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useSupabaseAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useSupabaseAuth must be used within a SupabaseAuthProvider');
  }
  return context;
};

export default SupabaseAuthProvider;
