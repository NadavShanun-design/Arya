import Constants from 'expo-constants';

// Resolve API base URL from Expo public env or app.json extra
export function getApiBaseUrl(): string {
  const env = process.env.EXPO_PUBLIC_API_URL as string | undefined;
  const extra = (Constants?.expoConfig as any)?.extra?.apiUrl as string | undefined;
  return (env || extra || '').trim();
}



