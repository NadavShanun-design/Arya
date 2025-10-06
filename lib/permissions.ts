import { Platform } from 'react-native';
import { Audio } from 'expo-av';

export async function requestMicrophonePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const res = await Audio.requestPermissionsAsync();
  return res.status === 'granted';
}



