import { Platform } from 'react-native';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'critical';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  component: string;
  message: string;
  data?: any;
  stack?: string;
}

class SwiftScribeLogger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000;

  log(level: LogLevel, component: string, message: string, data?: any) {
    // Generate stack trace more robustly
    let generatedStack: string | undefined;
    if (level === 'error' || level === 'critical') {
      try {
        const errorObj = new Error();
        if (errorObj.stack && typeof errorObj.stack === 'string' && errorObj.stack.length > 10) {
          generatedStack = errorObj.stack;
          console.debug('SwiftScribeLogger', `Generated stack trace (length ${generatedStack.length}):`, generatedStack.substring(0, Math.min(generatedStack.length, 200)) + (generatedStack.length > 200 ? '...' : ''));
        } else {
          // Create a manual stack trace for React Native
          generatedStack = `Manual stack trace:\n  at ${component} (${new Date().toISOString()})\n  at ${message}`;
          console.warn('SwiftScribeLogger', 'new Error().stack returned minimal data, using manual stack trace.');
        }
      } catch (stackError) {
        generatedStack = `Failed to generate stack trace: ${stackError}`;
        console.error('SwiftScribeLogger', 'Error generating stack trace:', stackError);
      }
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      component,
      message,
      data,
      stack: generatedStack,
    };

    this.logs.push(entry);
    
    // Keep only recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Console output with formatting
    const prefix = `[${entry.timestamp}] [${level.toUpperCase()}] [${component}]`;
    const messageWithData = data ? `${message} | Data: ${JSON.stringify(data)}` : message;
    
    switch (level) {
      case 'debug':
        console.log(prefix, messageWithData);
        break;
      case 'info':
        console.info(prefix, messageWithData);
        break;
      case 'warn':
        console.warn(prefix, messageWithData);
        break;
      case 'error':
      case 'critical':
        console.error(prefix, messageWithData);
        if (entry.stack && typeof entry.stack === 'string' && entry.stack.length > 0) {
          console.error('Stack Trace (from entry.stack):', entry.stack);
        } else {
          console.error('Stack Trace (from entry.stack): (Not available or empty)');
          console.debug('SwiftScribeLogger', 'Entry stack was:', entry.stack, 'Type:', typeof entry.stack);
        }
        break;
    }
  }

  debug(component: string, message: string, data?: any) {
    this.log('debug', component, message, data);
  }

  info(component: string, message: string, data?: any) {
    this.log('info', component, message, data);
  }

  warn(component: string, message: string, data?: any) {
    this.log('warn', component, message, data);
  }

  error(component: string, message: string, data?: any) {
    this.log('error', component, message, data);
  }

  critical(component: string, message: string, data?: any) {
    this.log('critical', component, message, data);
  }

  getLogs(level?: LogLevel): LogEntry[] {
    if (level) {
      return this.logs.filter(log => log.level === level);
    }
    return [...this.logs];
  }

  getRecentLogs(count: number = 50): LogEntry[] {
    return this.logs.slice(-count);
  }

  clearLogs() {
    this.logs = [];
  }

  // System diagnostics
  async runSystemDiagnostics() {
    this.info('SystemDiagnostics', 'Starting comprehensive system diagnostics...');

    // Platform check
    this.info('SystemDiagnostics', `Platform: ${Platform.OS}`, { 
      version: Platform.Version,
      isPad: Platform.isPad,
      isTVOS: Platform.isTVOS 
    });

    // Native module availability
    try {
      const { NativeModules } = require('react-native');
      const swiftScribeAvailable = !!NativeModules.SwiftScribeBridge;
      this.info('SystemDiagnostics', `SwiftScribeBridge available: ${swiftScribeAvailable}`);
      
      if (swiftScribeAvailable) {
        this.info('SystemDiagnostics', 'SwiftScribeBridge module details:', NativeModules.SwiftScribeBridge);
      } else {
        this.error('SystemDiagnostics', 'SwiftScribeBridge module not found in NativeModules', {
          availableModules: Object.keys(NativeModules)
        });
      }
    } catch (error) {
      this.error('SystemDiagnostics', 'Error checking native modules', error);
    }

    // API connectivity check
    try {
      const { getApiBaseUrl } = require('./config');
      const apiBase = getApiBaseUrl();
      this.info('SystemDiagnostics', `API Base URL: ${apiBase}`);

      const response = await fetch(`${apiBase}/health`, { 
        method: 'GET',
        timeout: 5000 
      });
      this.info('SystemDiagnostics', `API Health Check: ${response.status} ${response.statusText}`);
    } catch (error) {
      this.error('SystemDiagnostics', 'API connectivity check failed', error);
    }

    // Permissions check
    try {
      const { Audio } = require('expo-av');
      const audioStatus = await Audio.getPermissionsAsync();
      this.info('SystemDiagnostics', 'Audio permissions:', audioStatus);
    } catch (error) {
      this.error('SystemDiagnostics', 'Audio permissions check failed', error);
    }

    this.info('SystemDiagnostics', 'System diagnostics completed');
  }

  // Export logs for debugging
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  // Add method to log crash events
  logCrashEvent(error: Error, context: any = {}) {
    this.critical('CrashDetector', 'Application crash detected', {
      error: error.message,
      stack: error.stack,
      context,
      timestamp: Date.now(),
      platform: Platform.OS,
      version: Platform.Version
    });
  }

  // Enhanced crash detection
  checkCrashIndicators() {
    try {
      // Check if we're in a development environment
      const isDev = __DEV__;
      this.info('SystemDiagnostics', 'Environment check', { isDev, platform: Platform.OS });
      
      // Check for any pending promises or timers that might cause issues
      this.info('SystemDiagnostics', 'Runtime check', {
        timestamp: Date.now(),
        userAgent: Platform.select({ ios: 'iOS', android: 'Android' })
      });
    } catch (error) {
      this.error('SystemDiagnostics', 'Error checking crash indicators', error);
    }
  }
}

export default new SwiftScribeLogger();
