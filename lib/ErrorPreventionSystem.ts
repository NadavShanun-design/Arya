/**
 * Comprehensive Error Prevention System
 * Monitors app health and prevents crashes
 */
import { Platform } from 'react-native';

export interface ErrorReport {
  timestamp: number;
  component: string;
  error: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  context?: any;
}

export interface HealthCheck {
  component: string;
  status: 'healthy' | 'warning' | 'error' | 'unknown';
  lastCheck: number;
  message?: string;
}

class ErrorPreventionSystem {
  private errorHistory: ErrorReport[] = [];
  private healthChecks: Map<string, HealthCheck> = new Map();
  private maxErrors = 100;
  private isMonitoring = false;

  constructor() {
    this.setupGlobalErrorHandlers();
    this.startHealthMonitoring();
  }

  private setupGlobalErrorHandlers() {
    // React Native doesn't have window object, so we skip global error handlers
    // In React Native, errors are handled differently through the Metro bundler
    console.log('[ErrorPreventionSystem] Global error handlers skipped for React Native');
    
    // However, we can still catch unhandled promise rejections
    if (typeof process !== 'undefined' && process.on) {
      process.on('unhandledRejection', (reason, promise) => {
        console.error('[ErrorPreventionSystem] Unhandled Promise Rejection:', reason);
        this.reportError('Global', `Unhandled Promise Rejection: ${reason}`, 'critical');
      });
      
      process.on('uncaughtException', (error) => {
        console.error('[ErrorPreventionSystem] Uncaught Exception:', error);
        this.reportError('Global', `Uncaught Exception: ${error.message}`, 'critical', error.stack);
      });
    }
  }

  private startHealthMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    
    // Check health every 30 seconds
    setInterval(() => {
      this.performHealthChecks();
    }, 30000);

    // Initial health check
    setTimeout(() => {
      this.performHealthChecks();
    }, 5000);
  }

  reportError(component: string, error: string, severity: 'low' | 'medium' | 'high' | 'critical' = 'medium', context?: any) {
    const errorReport: ErrorReport = {
      timestamp: Date.now(),
      component,
      error,
      severity,
      context
    };

    this.errorHistory.push(errorReport);
    
    // Keep only the last maxErrors
    if (this.errorHistory.length > this.maxErrors) {
      this.errorHistory = this.errorHistory.slice(-this.maxErrors);
    }

    // Log based on severity
    switch (severity) {
      case 'critical':
        console.error(`[ErrorPrevention] CRITICAL ERROR in ${component}: ${error}`, context);
        break;
      case 'high':
        console.error(`[ErrorPrevention] HIGH ERROR in ${component}: ${error}`, context);
        break;
      case 'medium':
        console.warn(`[ErrorPrevention] MEDIUM ERROR in ${component}: ${error}`, context);
        break;
      case 'low':
        console.info(`[ErrorPrevention] LOW ERROR in ${component}: ${error}`, context);
        break;
    }

    // Update health status
    this.updateHealthStatus(component, severity === 'critical' || severity === 'high' ? 'error' : 'warning', error);
  }

  updateHealthStatus(component: string, status: HealthCheck['status'], message?: string) {
    this.healthChecks.set(component, {
      component,
      status,
      lastCheck: Date.now(),
      message
    });
  }

  private async performHealthChecks() {
    try {
      // Check native module availability
      await this.checkNativeModules();
      
      // Check API connectivity
      await this.checkAPIConnectivity();
      
      // Check memory usage
      this.checkMemoryUsage();
      
      // Check for error patterns
      this.checkErrorPatterns();
      
    } catch (error) {
      this.reportError('ErrorPreventionSystem', `Health check failed: ${error}`, 'medium');
    }
  }

  private async checkNativeModules() {
    try {
      // Check if SwiftScribe is available
      const { NativeModules } = require('react-native');
      const { SwiftScribeBridge } = NativeModules;
      
      if (SwiftScribeBridge) {
        this.updateHealthStatus('SwiftScribeBridge', 'healthy', 'Native module available');
      } else {
        this.updateHealthStatus('SwiftScribeBridge', 'error', 'Native module not available');
      }
    } catch (error) {
      this.updateHealthStatus('SwiftScribeBridge', 'error', `Check failed: ${error}`);
    }
  }

  private async checkAPIConnectivity() {
    try {
      const { getApiBaseUrl } = require('./config');
      const apiBase = getApiBaseUrl();
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const base = typeof apiBase === 'string' ? apiBase.replace(/\/$/, '') : String(apiBase);
      const response = await fetch(`${base}/api/health`, { 
        method: 'GET',
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        this.updateHealthStatus('API', 'healthy', 'API accessible');
      } else {
        this.updateHealthStatus('API', 'warning', `API returned ${response.status}`);
      }
    } catch (error) {
      this.updateHealthStatus('API', 'error', `API unreachable: ${error}`);
    }
  }

  private checkMemoryUsage() {
    try {
      // React Native doesn't have performance.memory, so we skip memory checks
      this.updateHealthStatus('Memory', 'unknown', 'Memory monitoring not available in React Native');
    } catch (error) {
      this.updateHealthStatus('Memory', 'unknown', 'Memory check unavailable');
    }
  }

  private checkErrorPatterns() {
    const recentErrors = this.errorHistory.filter(
      error => Date.now() - error.timestamp < 60000 // Last minute
    );

    // Check for error spikes
    if (recentErrors.length > 10) {
      this.reportError('ErrorPreventionSystem', `High error rate: ${recentErrors.length} errors in last minute`, 'high');
    }

    // Check for repeated errors
    const errorCounts = new Map<string, number>();
    recentErrors.forEach(error => {
      const key = `${error.component}:${error.error}`;
      errorCounts.set(key, (errorCounts.get(key) || 0) + 1);
    });

    errorCounts.forEach((count, key) => {
      if (count > 5) {
        this.reportError('ErrorPreventionSystem', `Repeated error: ${key} (${count} times)`, 'medium');
      }
    });
  }

  getHealthStatus(): Map<string, HealthCheck> {
    return new Map(this.healthChecks);
  }

  getErrorHistory(): ErrorReport[] {
    return [...this.errorHistory];
  }

  getSystemHealth(): 'healthy' | 'warning' | 'error' | 'critical' {
    const healthChecks = Array.from(this.healthChecks.values());
    
    if (healthChecks.some(check => check.status === 'error')) {
      return 'error';
    }
    
    if (healthChecks.some(check => check.status === 'warning')) {
      return 'warning';
    }
    
    if (healthChecks.some(check => check.status === 'unknown')) {
      return 'warning';
    }
    
    return 'healthy';
  }

  clearErrors() {
    this.errorHistory = [];
    console.log('[ErrorPreventionSystem] Error history cleared');
  }

  generateHealthReport(): string {
    const systemHealth = this.getSystemHealth();
    const healthChecks = Array.from(this.healthChecks.values());
    const recentErrors = this.errorHistory.filter(
      error => Date.now() - error.timestamp < 300000 // Last 5 minutes
    );

    let report = `=== System Health Report ===\n`;
    report += `Overall Status: ${systemHealth.toUpperCase()}\n`;
    report += `Timestamp: ${new Date().toISOString()}\n\n`;
    
    report += `=== Component Health ===\n`;
    healthChecks.forEach(check => {
      report += `${check.component}: ${check.status.toUpperCase()}`;
      if (check.message) {
        report += ` - ${check.message}`;
      }
      report += `\n`;
    });
    
    report += `\n=== Recent Errors (${recentErrors.length}) ===\n`;
    recentErrors.forEach(error => {
      report += `[${error.severity.toUpperCase()}] ${error.component}: ${error.error}\n`;
    });

    return report;
  }

  // Export comprehensive debug information
  exportDebugInfo() {
    return {
      timestamp: new Date().toISOString(),
      health: Object.fromEntries(this.healthChecks),
      errorHistory: this.errorHistory,
      isMonitoring: this.isMonitoring,
      platform: Platform.OS,
      systemInfo: {
        version: Platform.Version,
        isDev: __DEV__
      }
    };
  }
}

// Export singleton instance
export default new ErrorPreventionSystem();
