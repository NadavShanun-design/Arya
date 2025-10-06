export const g = {
  primaryBlue: '#3B66FD',
  secondaryBlue: '#2154FF',
  tertiaryBlue: '#093EFE',
  white: '#ffffff',
  black: '#020617',
  neutral150: '#f1f5f9',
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

export type Theme = typeof g;



