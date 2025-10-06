import { Stack } from 'expo-router';

// NO MORE EXPO TABS - Using Stack now, will add custom nav bar to each screen
export default function TabsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'none',
      }}
    >
      <Stack.Screen name="home/index" options={{ animation: 'none' }} />
      <Stack.Screen name="record/index" options={{ animation: 'none' }} />
      <Stack.Screen name="settings/index" options={{ animation: 'none' }} />
      <Stack.Screen name="ai-doctor" options={{ animation: 'none' }} />
    </Stack>
  );
}