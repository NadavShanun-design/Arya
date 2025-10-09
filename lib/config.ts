import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Resolve API base URL from Expo public env or app.json extra
export function getApiBaseUrl(): string {
  const env = process.env.EXPO_PUBLIC_API_URL as string | undefined;
  const extra = (Constants?.expoConfig as any)?.extra?.apiUrl as string | undefined;
  
  let baseUrl = (env || extra || '').trim();
  
  // Fix localhost URLs for iOS Simulator
  if (Platform.OS === 'ios' && baseUrl.includes('localhost')) {
    // For iOS Simulator, use the computer's IP address instead of localhost
    // This should be the same IP that Expo is using for the dev server
    const expoUrl = Constants?.expoConfig?.hostUri;
    if (expoUrl) {
      const ipMatch = expoUrl.match(/(\d+\.\d+\.\d+\.\d+)/);
      if (ipMatch) {
        baseUrl = baseUrl.replace('localhost', ipMatch[1]);
      }
    }
  }
  
  console.log('[Config] API Base URL:', baseUrl);
  return baseUrl;
}

// Network configuration
export const NETWORK_CONFIG = {
  timeout: 10000, // 10 seconds
  retryAttempts: 3,
  retryDelay: 1000, // 1 second
};



