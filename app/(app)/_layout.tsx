import React, { useEffect } from 'react';
import { Stack } from 'expo-router';

export default function AppLayout() {
  // Initialize profile context when app starts
  useEffect(() => {
    const initializeProfileContext = async () => {
      try {
        console.log('Starting profile context initialization...');
        
        // Import ProfileBridge
        const ProfileBridgeModule = await import('@/lib/ProfileBridge');
        const profileBridge = ProfileBridgeModule.profileBridge;
        console.log('ProfileBridge imported successfully');
        
        // Load profile context
        const profileContext = await profileBridge.refreshProfileContext();
        console.log('Profile context loaded:', profileContext.substring(0, 100) + '...');
        
        // Import NativeModules
        const { NativeModules } = require('react-native');
        console.log('NativeModules imported successfully');
        
        // Send profile context to Swift
        if (NativeModules && NativeModules.SwiftScribeBridge) {
          const SwiftScribeBridge = NativeModules.SwiftScribeBridge;
          console.log('SwiftScribeBridge found:', Object.keys(SwiftScribeBridge));
          
          if (SwiftScribeBridge.setProfileContext) {
            await SwiftScribeBridge.setProfileContext(profileContext);
            console.log('✅ Profile context sent to Swift successfully');
          } else {
            console.error('❌ setProfileContext method not found on SwiftScribeBridge');
          }
        } else {
          console.error('❌ SwiftScribeBridge not found in NativeModules');
        }
      } catch (error) {
        console.error('❌ Failed to initialize profile context on app start:', error);
        console.error('Error details:', error.message, error.stack);
      }
    };
    
    // Add a small delay to ensure everything is loaded
    setTimeout(initializeProfileContext, 1000);
  }, []);

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
      <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
      <Stack.Screen name="settings/index" options={{ animation: 'none' }} />
      <Stack.Screen name="profile/index" options={{ animation: 'none' }} />
      <Stack.Screen name="connections/index" options={{ animation: 'none' }} />
      <Stack.Screen name="visit-recorder" options={{ animation: 'none' }} />
      <Stack.Screen name="visit-summary" options={{ animation: 'none' }} />
      <Stack.Screen name="document-management/index" options={{ animation: 'none' }} />
      <Stack.Screen name="local-test/index" options={{ animation: 'none' }} />
      <Stack.Screen name="apple-health/index" options={{ animation: 'none' }} />
      <Stack.Screen name="ehr-connection/index" options={{ animation: 'none' }} />
      <Stack.Screen name="wearables/index" options={{ animation: 'none' }} />
      <Stack.Screen name="medical-history/index" options={{ animation: 'none' }} />
      <Stack.Screen name="transcripts/index" options={{ animation: 'none' }} />
    </Stack>
  );
}



