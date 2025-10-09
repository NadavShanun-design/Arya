// Light Theme (Blue and White)
const lightTheme = {
  primaryBlue: '#3B66FD',
  secondaryBlue: '#2154FF',
  tertiaryBlue: '#093EFE',
  white: '#ffffff',
  black: '#020617',
  neutral150: '#f1f5f9',
  neutral200: '#e2e8f0',
  neutral300: '#cbd5e1',
  neutral400: '#94a3b8',
  neutral500: '#64748b',
  neutral600: '#475569',
  neutral700: '#334155',
  neutral800: '#1e293b',
  neutral900: '#0f172a',
  error: '#DF3C3C30',
  severityRed: '#FF0000',
  severityYellow: '#FF8F00',
  severityGreen: '#008000',
  editGreen: '#41CC79',
  buttonShadow: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    shadowColor: '#0f172a',
    elevation: 4,
  },
  cardShadow: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    shadowColor: '#94a3b8',
    elevation: 1,
  },
} as const;

// Dark Theme (Professional Black and Blue)
const darkTheme = {
  // Enhanced blue palette with better contrast
  primaryBlue: '#4F7CFF', // Brighter blue for better visibility
  secondaryBlue: '#3B66FD', // Original blue as secondary
  tertiaryBlue: '#2563EB', // Deeper blue for accents
  
  // Core colors - no pure white/black
  white: '#0A0A0B', // Deep charcoal instead of pure black
  black: '#F8FAFC', // Soft white instead of pure white
  
  // Sophisticated neutral palette
  neutral150: '#0F1419', // Darkest background (main app background)
  neutral200: '#1A1F26', // Card backgrounds and elevated surfaces
  neutral300: '#2D3748', // Borders and dividers
  neutral400: '#4A5568', // Disabled text and icons
  neutral500: '#718096', // Secondary text
  neutral600: '#A0AEC0', // Primary text (high contrast)
  neutral700: '#E2E8F0', // Headings and important text
  neutral800: '#F7FAFC', // Highest contrast text
  neutral900: '#FFFFFF', // Only for critical text
  
  // Enhanced status colors for dark mode
  error: '#FF6B6B', // Softer red for dark backgrounds
  severityRed: '#FF5252', // Material Design red
  severityYellow: '#FFB74D', // Softer yellow
  severityGreen: '#66BB6A', // Softer green
  editGreen: '#4CAF50', // Material Design green
  
  // Enhanced shadows for dark mode
  buttonShadow: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowColor: '#000000',
    elevation: 6,
  },
  cardShadow: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowColor: '#000000',
    elevation: 3,
  },
  
  // Additional dark mode specific colors
  accentBlue: '#60A5FA', // Light blue for highlights
  accentPurple: '#A78BFA', // Purple accent for special elements
  successGreen: '#10B981', // Success states
  warningOrange: '#F59E0B', // Warning states
  infoBlue: '#3B82F6', // Info states
  
  // Gradient backgrounds
  gradientPrimary: ['#1E3A8A', '#3B82F6'], // Blue gradient
  gradientSecondary: ['#0F172A', '#1E293B'], // Dark gradient
  gradientAccent: ['#4F7CFF', '#60A5FA'], // Light blue gradient
} as const;

// Default export (light theme for backward compatibility)
export const g = {
  ...lightTheme,
  // responsive scale helpers
  ws: (n: number) => n,
  hs: (n: number) => n,
  ms: (n: number) => n,
  // typography (Inter)
  titleLarge: { fontFamily: 'InterExtraBold', fontSize: 32, lineHeight: 36 },
  titleXSmall: { fontFamily: 'InterBold', fontSize: 12 },
  bodyLarge: { fontFamily: 'InterRegular', fontSize: 18, lineHeight: 24 },
  bodyMedium: { fontFamily: 'InterRegular', fontSize: 16, lineHeight: 22 },
  bodySmall: { fontFamily: 'InterLight', fontSize: 12 },
  labelMedium: { fontFamily: 'InterMedium', fontSize: 16 },
  transparent: 'transparent' as const,
} as const;

// Export themes for theme provider
export { lightTheme, darkTheme };

export type Theme = typeof g;



