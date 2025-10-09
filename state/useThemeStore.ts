import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeMode = 'light' | 'dark';

type ThemeState = {
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  initializeTheme: () => Promise<void>;
};

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'light',
  setTheme: async (t) => {
    set({ theme: t });
    await AsyncStorage.setItem('theme_mode', t);
  },
  toggleTheme: async () => {
    const newTheme = get().theme === 'light' ? 'dark' : 'light';
    set({ theme: newTheme });
    await AsyncStorage.setItem('theme_mode', newTheme);
  },
  initializeTheme: async () => {
    try {
      const storedTheme = await AsyncStorage.getItem('theme_mode');
      if (storedTheme && (storedTheme === 'light' || storedTheme === 'dark')) {
        set({ theme: storedTheme });
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  },
}));



