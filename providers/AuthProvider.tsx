import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
// import { ClerkProvider, useAuth, useUser } from '@clerk/clerk-expo';
import { authService, UserProfile } from '@/lib/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Clerk configuration
const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_your-key-here';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: any;
  userProfile: UserProfile | null;
  isGuest: boolean;
  signInAsGuest: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};

// Inner provider that has access to Clerk hooks
const AuthProviderInner: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  // Check if user is in guest mode
  useEffect(() => {
    const checkGuestMode = async () => {
      try {
        const guestMode = await AsyncStorage.getItem('guest_mode');
        setIsGuest(guestMode === 'true');
      } catch (error) {
        console.error('Error checking guest mode:', error);
      }
    };
    checkGuestMode();
  }, []);

  // Load user profile when authenticated
  useEffect(() => {
    const loadUserProfile = async () => {
      if (!isLoaded) return;
      
      setIsLoading(true);
      
      try {
        if (isSignedIn && user) {
          // Check if profile exists in Supabase
          const profileExists = await authService.profileExists(user.id);
          
          if (profileExists) {
            // Load existing profile
            const profile = await authService.getUserProfile(user.id);
            setUserProfile(profile);
          } else {
            // Create new profile with basic info from Clerk
            const newProfile = await authService.createUserProfile(
              user.id,
              user.primaryEmailAddress?.emailAddress || '',
              {
                name: user.fullName || undefined,
              }
            );
            setUserProfile(newProfile);
          }
          
          // Clear guest mode when authenticated
          await AsyncStorage.removeItem('guest_mode');
          setIsGuest(false);
        } else if (!isSignedIn && !isGuest) {
          // User is not authenticated and not in guest mode
          setUserProfile(null);
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserProfile();
  }, [isSignedIn, user, isLoaded, isGuest]);

  const signInAsGuest = async () => {
    try {
      await AsyncStorage.setItem('guest_mode', 'true');
      setIsGuest(true);
      setUserProfile(null);
      console.log('Signed in as guest');
    } catch (error) {
      console.error('Error signing in as guest:', error);
    }
  };

  const signOut = async () => {
    try {
      // Clear guest mode
      await AsyncStorage.removeItem('guest_mode');
      setIsGuest(false);
      setUserProfile(null);
      
      // Note: Clerk signOut is handled by ClerkProvider
      console.log('Signed out');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const refreshUserProfile = async () => {
    if (isSignedIn && user) {
      try {
        const profile = await authService.getUserProfile(user.id);
        setUserProfile(profile);
      } catch (error) {
        console.error('Error refreshing user profile:', error);
      }
    }
  };

  const value: AuthContextType = {
    isAuthenticated: isSignedIn || isGuest,
    isLoading,
    user,
    userProfile,
    isGuest,
    signInAsGuest,
    signOut,
    refreshUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Main AuthProvider that wraps with ClerkProvider
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
      <AuthProviderInner>
        {children}
      </AuthProviderInner>
    </ClerkProvider>
  );
};
