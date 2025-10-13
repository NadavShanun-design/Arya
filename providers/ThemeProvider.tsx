import React, { createContext, useContext, useEffect } from 'react';
import { useThemeStore } from '@/state/useThemeStore';
import { lightTheme, darkTheme } from '@/theme/style-variables';

type ThemeContextType = {
  theme: 'light' | 'dark';
  colors: typeof lightTheme;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme, setTheme, toggleTheme, initializeTheme } = useThemeStore();

  useEffect(() => {
    initializeTheme();
  }, [initializeTheme]);

  const colors = theme === 'dark' ? darkTheme : lightTheme;

  const contextValue: ThemeContextType = {
    theme,
    colors,
    setTheme,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

