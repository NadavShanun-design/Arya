/**
 * Fix for PushNotificationIOS NativeEventEmitter error in React Native 0.73+
 * Based on open-source solutions from React Native community
 */

import { NativeModules, Platform } from 'react-native';

// Safely handle PushNotificationIOS import to prevent NativeEventEmitter errors
export const safePushNotificationIOS = () => {
  if (Platform.OS !== 'ios') {
    return null;
  }

  try {
    // Check if PushNotificationIOS native module exists
    const PushNotificationIOSModule = NativeModules.PushNotificationIOS;
    
    if (!PushNotificationIOSModule) {
      console.warn('PushNotificationIOS: Native module not available');
      return null;
    }

    // Only import if native module is properly linked
    const PushNotificationIOS = require('react-native').PushNotificationIOS;
    return PushNotificationIOS;
  } catch (error) {
    console.warn('PushNotificationIOS: Failed to import, using fallback:', error);
    return null;
  }
};

// Create a mock PushNotificationIOS to prevent crashes
export const createMockPushNotificationIOS = () => {
  return {
    requestPermissions: () => Promise.resolve({ alert: false, badge: false, sound: false }),
    addEventListener: () => ({ remove: () => {} }),
    removeEventListener: () => {},
    presentLocalNotification: () => {},
    scheduleLocalNotification: () => {},
    cancelLocalNotifications: () => {},
    cancelAllLocalNotifications: () => {},
    removeAllPendingNotificationRequests: () => {},
    getDeliveredNotifications: () => Promise.resolve([]),
    removeDeliveredNotifications: () => {},
    getInitialNotification: () => Promise.resolve(null),
    setApplicationIconBadgeNumber: () => {},
    getApplicationIconBadgeNumber: () => Promise.resolve(0),
    checkPermissions: () => Promise.resolve({ alert: false, badge: false, sound: false }),
  };
};

// Initialize push notifications safely
export const initializePushNotifications = () => {
  try {
    const PushNotificationIOS = safePushNotificationIOS();
    
    if (!PushNotificationIOS) {
      console.log('PushNotificationIOS: Using mock implementation');
      return createMockPushNotificationIOS();
    }

    return PushNotificationIOS;
  } catch (error) {
    console.error('PushNotificationIOS: Initialization failed, using mock:', error);
    return createMockPushNotificationIOS();
  }
};

// Export the safe instance
export const pushNotificationIOS = initializePushNotifications();

