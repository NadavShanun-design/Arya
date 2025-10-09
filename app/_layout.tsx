import React from 'react';
import { Stack } from 'expo-router';
import { useFonts, 
  Inter_100Thin,
  Inter_200ExtraLight,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
} from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/query';
import { ActivityIndicator, View, Platform } from 'react-native';
import { ConnectivityOverlay } from '@/components/ConnectivityOverlay';
import { useEffect } from 'react';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { SupabaseAuthProvider } from '@/providers/SupabaseAuthProvider';

// Import push notification fix to prevent NativeEventEmitter errors
import '@/lib/PushNotificationFix';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    InterThin: Inter_100Thin,
    InterExtraLight: Inter_200ExtraLight,
    InterLight: Inter_300Light,
    InterRegular: Inter_400Regular,
    InterMedium: Inter_500Medium,
    InterSemiBold: Inter_600SemiBold,
    InterBold: Inter_700Bold,
    InterExtraBold: Inter_800ExtraBold,
    InterBlack: Inter_900Black,
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9' }}>
        <ActivityIndicator size="large" color="#3B66FD" />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <SupabaseAuthProvider>
        <QueryClientProvider client={queryClient}>
          {/* Connection diagnostics: prints device/platform, Expo URL, and reload hints */}
          <ConnectionDiagnostics />
          <ConnectivityOverlay />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(app)" />
          </Stack>
        </QueryClientProvider>
      </SupabaseAuthProvider>
    </ThemeProvider>
  );
}

function ConnectionDiagnostics() {
  useEffect(() => {
    try {
      // eslint-disable-next-line no-console
      console.log('[diag] App boot', {
        platform: Platform.OS,
        version: Platform.Version,
        expoUrl: typeof window !== 'undefined' ? window.location?.href : undefined,
        time: new Date().toISOString(),
      });
    } catch {}
  }, []);
  return null;
}


