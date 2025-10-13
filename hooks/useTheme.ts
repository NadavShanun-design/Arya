import { useThemeStore } from '@/state/useThemeStore';
import { lightTheme, darkTheme, g } from '@/theme/style-variables';
import { useEffect } from 'react';

export const useTheme = () => {
  const { theme, initializeTheme } = useThemeStore();

  useEffect(() => {
    initializeTheme();
  }, [initializeTheme]);

  const currentTheme = theme === 'dark' ? darkTheme : lightTheme;
  
  return {
    theme,
    colors: currentTheme,
    // Keep the original g for typography and other utilities
    ...g,
    // Override colors with theme-aware colors
    ...currentTheme,
  };
};

