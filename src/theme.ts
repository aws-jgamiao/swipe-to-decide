import { useColorScheme } from 'react-native';

export type Theme = {
  dark: boolean;
  bg: string;
  ink: string;
  card: string;
  muted: string;
  soft: string;
  coral: string;
  blue: string;
};

const light: Theme = {
  dark: false,
  bg: '#ffc93c',
  ink: '#2b1740',
  card: '#fffaf0',
  muted: '#5c4470',
  soft: '#ffe08a',
  coral: '#ff4f5e',
  blue: '#3a7bff',
};

const dark: Theme = {
  dark: true,
  bg: '#1e1430',
  ink: '#fff1d2',
  card: '#2e2145',
  muted: '#cdb9e6',
  soft: '#3a2a52',
  coral: '#ff4f5e',
  blue: '#5b92ff',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export const fonts = {
  title: 'Fredoka_700Bold',
  titleSemi: 'Fredoka_600SemiBold',
  body: 'Nunito_400Regular',
  bold: 'Nunito_700Bold',
  black: 'Nunito_800ExtraBold',
};
