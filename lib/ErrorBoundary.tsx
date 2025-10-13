import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { g } from '@/theme/style-variables';
import SwiftScribeLogger from './SwiftScribeLogger';
import ErrorPreventionSystem from './ErrorPreventionSystem';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error);
    console.error('[ErrorBoundary] Error info:', errorInfo);

    // Log to our custom logger
    SwiftScribeLogger.critical('ErrorBoundary', 'React Error Boundary caught an error', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });

    // Report to error prevention system
    ErrorPreventionSystem.reportError(
      'ErrorBoundary',
      `React Error: ${error.message}`,
      'critical',
      error.stack
    );

    // Update state with error info
    this.setState({
      error,
      errorInfo,
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleRetry = () => {
    console.log('[ErrorBoundary] Retrying...');
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <View style={{ 
          flex: 1, 
          backgroundColor: g.neutral150, 
          padding: 16,
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <View style={{ 
            backgroundColor: g.white, 
            borderRadius: 12, 
            padding: 20, 
            maxWidth: '100%',
            ...g.cardShadow 
          }}>
            <Text style={[g.h3, { color: '#ef4444', marginBottom: 12, textAlign: 'center' }]}>
              🚨 App Error
            </Text>
            
            <Text style={[g.body, { color: g.neutral700, marginBottom: 16, textAlign: 'center' }]}>
              Something went wrong. The app has encountered an unexpected error.
            </Text>

            {__DEV__ && this.state.error && (
              <ScrollView style={{ 
                maxHeight: 200, 
                backgroundColor: g.neutral100, 
                borderRadius: 8, 
                padding: 12,
                marginBottom: 16
              }}>
                <Text style={[g.bodySmall, { color: '#ef4444', fontFamily: 'monospace' }]}>
                  {this.state.error.message}
                </Text>
                {this.state.error.stack && (
                  <Text style={[g.bodySmall, { color: g.neutral600, fontFamily: 'monospace', marginTop: 8 }]}>
                    {this.state.error.stack}
                  </Text>
                )}
              </ScrollView>
            )}

            <Pressable
              onPress={this.handleRetry}
              style={({ pressed }) => ({
                backgroundColor: pressed ? g.primary600 : g.primary500,
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 8,
                alignItems: 'center',
              })}
            >
              <Text style={[g.body, { color: g.white, fontWeight: '600' }]}>
                Try Again
              </Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;


