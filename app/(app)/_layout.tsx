import React from 'react';
import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
      <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
      <Stack.Screen name="settings" options={{ animation: 'none' }} />
      <Stack.Screen name="profile" options={{ animation: 'none' }} />
      <Stack.Screen name="connections" options={{ animation: 'none' }} />
      <Stack.Screen name="visit-recorder" options={{ animation: 'none' }} />
      <Stack.Screen name="visit-summary" options={{ animation: 'none' }} />
    </Stack>
  );
}



