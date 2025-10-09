import { Platform, NativeModules } from 'react-native';
import SwiftScribeLogger from './SwiftScribeLogger';

export interface DebugInfo {
  timestamp: string;
  platform: string;
  nativeModules: string[];
  swiftScribeBridge: any;
  permissions: any;
  apiStatus: any;
  systemInfo: any;
  swiftScribeBridgeTestResults?: any;
}

class SwiftScribeDebugger {
  private debugHistory: DebugInfo[] = [];
  private maxHistorySize = 100;

  async runFullDiagnostics(): Promise<DebugInfo> {
    SwiftScribeLogger.info('SwiftScribeDebugger', 'Starting full system diagnostics...');
    
    const debugInfo: DebugInfo = {
      timestamp: new Date().toISOString(),
      platform: Platform.OS,
      nativeModules: [],
      swiftScribeBridge: null,
      permissions: null,
      apiStatus: null,
      systemInfo: null
    };

    try {
      // Check native modules
      debugInfo.nativeModules = Object.keys(NativeModules);
      SwiftScribeLogger.info('SwiftScribeDebugger', 'Available native modules:', debugInfo.nativeModules);
      
      // Check SwiftScribeBridge specifically
      debugInfo.swiftScribeBridge = NativeModules.SwiftScribeBridge;
      if (debugInfo.swiftScribeBridge) {
        SwiftScribeLogger.info('SwiftScribeDebugger', 'SwiftScribeBridge found:', {
          methods: Object.keys(debugInfo.swiftScribeBridge),
          type: typeof debugInfo.swiftScribeBridge
        });
      } else {
        SwiftScribeLogger.error('SwiftScribeDebugger', 'SwiftScribeBridge NOT FOUND in NativeModules');
      }

      // Check permissions
      try {
        const { Audio } = require('expo-av');
        debugInfo.permissions = await Audio.getPermissionsAsync();
        SwiftScribeLogger.info('SwiftScribeDebugger', 'Audio permissions:', debugInfo.permissions);
      } catch (error) {
        SwiftScribeLogger.error('SwiftScribeDebugger', 'Failed to check audio permissions:', error);
        debugInfo.permissions = { error: error.message };
      }

      // Check API connectivity
      try {
        const { getApiBaseUrl } = require('./config');
        const apiBase = getApiBaseUrl();
        debugInfo.apiStatus = { baseUrl: apiBase };
        
        // Test multiple API endpoints with appropriate methods
        const endpoints = [
          { path: '/api/health', method: 'GET', expectSuccess: true },
          { path: '/api/transcribe', method: 'GET', expectSuccess: false, expectedStatus: 405 }, // POST-only endpoint
          { path: '/api/ai', method: 'GET', expectSuccess: false, expectedStatus: 405 } // POST-only endpoint
        ];
        const apiTests = {};
        
        for (const endpoint of endpoints) {
          try {
            const startTime = Date.now();
            const response = await fetch(`${apiBase}${endpoint.path}`, { 
              method: endpoint.method,
              timeout: 5000,
              headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'Arya-iOS-App/1.0.0'
              }
            });
            const endTime = Date.now();
            
            const isExpectedResponse = endpoint.expectedStatus ? 
              response.status === endpoint.expectedStatus : 
              response.ok;
            
            apiTests[endpoint.path] = {
              status: response.status,
              statusText: response.statusText,
              ok: response.ok,
              expectedStatus: endpoint.expectedStatus,
              isExpectedResponse,
              responseTime: endTime - startTime,
              headers: Object.fromEntries(response.headers.entries())
            };
            
            // Try to get response body for health endpoint
            if (endpoint.path === '/api/health' && response.ok) {
              try {
                const body = await response.json();
                apiTests[endpoint.path].body = body;
              } catch (parseError) {
                apiTests[endpoint.path].parseError = parseError.message;
              }
            }
          } catch (endpointError) {
            apiTests[endpoint.path] = {
              error: endpointError.message,
              errorType: endpointError.constructor.name
            };
          }
        }
        
        debugInfo.apiStatus.response = apiTests;
        SwiftScribeLogger.info('SwiftScribeDebugger', 'API status:', debugInfo.apiStatus);
      } catch (error) {
        SwiftScribeLogger.error('SwiftScribeDebugger', 'API connectivity check failed:', error);
        debugInfo.apiStatus = { 
          error: error.message,
          errorType: error.constructor.name,
          stack: error.stack
        };
      }

      // Test SwiftScribeBridge methods
      if (debugInfo.swiftScribeBridge) {
        try {
          debugInfo.swiftScribeBridgeTestResults = await this.testSwiftScribeBridge();
          SwiftScribeLogger.info('SwiftScribeDebugger', 'SwiftScribeBridge test results:', debugInfo.swiftScribeBridgeTestResults);
        } catch (error) {
          SwiftScribeLogger.error('SwiftScribeDebugger', 'Failed to run SwiftScribeBridge tests:', error);
          debugInfo.swiftScribeBridgeTestResults = { error: error.message || 'Unknown error' };
        }
      }

      // System information
      debugInfo.systemInfo = {
        platform: Platform.OS,
        version: Platform.Version,
        isPad: Platform.isPad,
        isTVOS: Platform.isTVOS,
        userAgent: Platform.select({
          web: navigator?.userAgent,
          default: 'React Native'
        })
      };

      SwiftScribeLogger.info('SwiftScribeDebugger', 'System info:', debugInfo.systemInfo);

    } catch (error) {
      SwiftScribeLogger.error('SwiftScribeDebugger', 'Error during diagnostics:', error);
    }

    // Store in history
    this.debugHistory.push(debugInfo);
    if (this.debugHistory.length > this.maxHistorySize) {
      this.debugHistory = this.debugHistory.slice(-this.maxHistorySize);
    }

    SwiftScribeLogger.info('SwiftScribeDebugger', 'Full diagnostics completed');
    return debugInfo;
  }

  // Test SwiftScribeBridge methods
  async testSwiftScribeBridge(): Promise<any> {
    SwiftScribeLogger.info('SwiftScribeDebugger', 'Testing SwiftScribeBridge methods...');
    
    const results: any = {};
    const { SwiftScribeBridge } = NativeModules;

    if (!SwiftScribeBridge) {
      SwiftScribeLogger.error('SwiftScribeDebugger', 'SwiftScribeBridge not available for testing');
      return { error: 'SwiftScribeBridge not available' };
    }

    try {
      // Test checkPermissions
      if (SwiftScribeBridge.checkPermissions) {
        try {
          results.permissions = await SwiftScribeBridge.checkPermissions();
          SwiftScribeLogger.info('SwiftScribeDebugger', 'checkPermissions result:', results.permissions);
        } catch (error) {
          SwiftScribeLogger.error('SwiftScribeDebugger', 'checkPermissions failed:', error);
          results.permissionsError = error.message;
        }
      } else {
        SwiftScribeLogger.warn('SwiftScribeDebugger', 'checkPermissions method not found');
      }

      // Test requestPermissions
      if (SwiftScribeBridge.requestPermissions) {
        try {
          results.requestPermissions = await SwiftScribeBridge.requestPermissions();
          SwiftScribeLogger.info('SwiftScribeDebugger', 'requestPermissions result:', results.requestPermissions);
        } catch (error) {
          SwiftScribeLogger.error('SwiftScribeDebugger', 'requestPermissions failed:', error);
          results.requestPermissionsError = error.message;
        }
      } else {
        SwiftScribeLogger.warn('SwiftScribeDebugger', 'requestPermissions method not found');
      }

    } catch (error) {
      SwiftScribeLogger.error('SwiftScribeDebugger', 'Error testing SwiftScribeBridge:', error);
      results.error = error.message;
    }

    return results;
  }

  // Get debug history
  getDebugHistory(): DebugInfo[] {
    return [...this.debugHistory];
  }

  // Get latest debug info
  getLatestDebugInfo(): DebugInfo | null {
    return this.debugHistory.length > 0 ? this.debugHistory[this.debugHistory.length - 1] : null;
  }

  // Export all debug data
  exportDebugData(): string {
    return JSON.stringify({
      history: this.debugHistory,
      timestamp: new Date().toISOString()
    }, null, 2);
  }

  // Clear debug history
  clearDebugHistory() {
    this.debugHistory = [];
    SwiftScribeLogger.info('SwiftScribeDebugger', 'Debug history cleared');
  }
}

export default new SwiftScribeDebugger();
