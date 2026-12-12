/**
 * Default (dark) palette. Kept as `colors` so existing screens keep working.
 * Every value is chosen for WCAG-friendly contrast on its matching surface.
 */
export const colors = {
  bg: '#07090E',
  bgElevated: '#0C1017',
  card: '#131926',
  cardAlt: '#182033',
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(99,102,241,0.35)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textSoft: '#CBD5E1',
  primary: '#6366F1',
  primary2: '#8B5CF6',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#F43F5E',
  cyan: '#06B6D4',
  white: '#FFFFFF',
  // Brand accents shared with the web app.
  orange: '#F47B35',
  navy: '#10243B',
  cream: '#FFF5E9',
};

/** Light companion theme: navy text on warm cream, no low-contrast greys. */
export const lightColors = {
  bg: '#FFF5E9',
  bgElevated: '#FFFFFF',
  card: '#FFFFFF',
  cardAlt: '#F6E8D8',
  border: 'rgba(16,36,59,0.12)',
  borderStrong: 'rgba(79,70,229,0.35)',
  text: '#10243B',
  textMuted: '#52627A',
  textSoft: '#334A63',
  primary: '#4F46E5',
  primary2: '#7C3AED',
  success: '#047857',
  warning: '#B45309',
  danger: '#BE123C',
  cyan: '#0E7490',
  white: '#FFFFFF',
  orange: '#C2560F',
  navy: '#10243B',
  cream: '#FFF5E9',
};

export type AppColors = typeof colors;
export type ThemeMode = 'dark' | 'light';

export function getColors(mode: ThemeMode): AppColors {
  return mode === 'light' ? lightColors : colors;
}
