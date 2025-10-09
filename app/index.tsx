import React, { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { Platform, LogBox, View, ActivityIndicator } from 'react-native';
import { useSupabaseAuth } from '@/providers/SupabaseAuthProvider';
import { useTheme } from '@/providers/ThemeProvider';

// Enable all logs for debugging
LogBox.ignoreAllLogs(false);

// Error boundary for debugging
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    console.error('[ErrorBoundary] Caught error:', error);
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary] Error details:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      console.error('[ErrorBoundary] Rendering error fallback');
      return null; // Let the app continue
    }
    return this.props.children;
  }
}

export default function Index() {
  const { user, isGuest, loading } = useSupabaseAuth();
  const { colors: g } = useTheme();

  useEffect(() => {
    try {
      console.log('[diag] Landing screen mounted', {
        platform: Platform.OS,
        time: new Date().toISOString(),
        isAuthenticated: !!user,
        isGuest,
        hasUser: !!user,
      });
    } catch (error) {
      console.error('[diag] Landing screen error:', error);
    }
  }, [user, isGuest]);

  // Show loading screen while checking authentication
  if (loading) {
    return (
      <View style={{ 
        flex: 1, 
        alignItems: 'center', 
        justifyContent: 'center', 
        backgroundColor: g.neutral150 
      }}>
        <ActivityIndicator size="large" color={g.primaryBlue} />
      </View>
    );
  }

  // If not authenticated, go to login
  if (!user && !isGuest) {
    return <Redirect href="/(auth)/login" />;
  }

  // If authenticated but no profile (and not guest), go to onboarding
  // For now, skip onboarding and go directly to home
  // if (user && !userProfile && !isGuest) {
  //   return <Redirect href="/(auth)/onboarding" />;
  // }

  // If authenticated with profile or guest, go to app
  return <Redirect href="/(app)/(tabs)/home" />;
}


