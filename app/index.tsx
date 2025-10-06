import React, { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { Platform, LogBox } from 'react-native';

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
  useEffect(() => {
    try {
      console.log('[diag] Landing screen mounted', {
        platform: Platform.OS,
        time: new Date().toISOString(),
      });
    } catch (error) {
      console.error('[diag] Landing screen error:', error);
    }
  }, []);
  
  return (
    <ErrorBoundary>
      <Redirect href="/(app)/(tabs)/home" />
    </ErrorBoundary>
  );
}


