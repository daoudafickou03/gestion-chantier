// Design tokens issus du design system (Phase 3 - phase3-design-system.md)
// Toute couleur/texte de l'app doit passer par ces tokens, pas de valeurs
// codées en dur ailleurs, pour rester cohérent sur tous les écrans.

export const colors = {
  accent: '#C1440E',
  accentLight: '#FBE9E1',

  textPrimary: '#1A1A18',
  textSecondary: '#5B5A54',
  textMuted: '#8A897F',

  background: '#F5F3EF',
  surface: '#FFFFFF',
  border: '#DAD7CE',

  success: '#2E7D32',
  successLight: '#E8F5E9',
  warning: '#B8860B',
  warningLight: '#FDF3DC',
  danger: '#B3261E',
  dangerLight: '#FBEAE9',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const typography = {
  h1: { fontSize: 22, fontWeight: '500' as const },
  h2: { fontSize: 18, fontWeight: '500' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  secondary: { fontSize: 13, fontWeight: '400' as const },
  metric: { fontSize: 24, fontWeight: '500' as const },
};

// Hauteur minimale de toute zone tactile (bouton, champ, ligne de liste)
// Règle du design system : lisibilité et confort d'usage en extérieur.
export const MIN_TOUCH_HEIGHT = 48;

export const radius = {
  control: 8,
  card: 12,
  pill: 999,
};
