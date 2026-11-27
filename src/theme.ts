/**
 * theme.ts
 * One place for the app's colours, spacing and radii so every screen looks consistent.
 * Palette: "midnight violet" table with mint (good / your turn), amber (attention) and coral (penalties).
 */
export const colors = {
  bg: '#14112B', // app background
  bgDeep: '#0D0B1E',
  table: '#2A2257', // the play area
  tableEdge: '#3B3178',
  surface: '#1F1A42', // cards/panels on the background
  surfaceHigh: '#2C2560',
  border: '#3E3577',
  text: '#F4F1FF',
  textMuted: '#A9A2D6',
  mint: '#3DDC97', // primary action / your turn
  mintDark: '#1FA873',
  amber: '#FFB547', // highlights, Jack suit
  coral: '#FF6B6B', // penalties, danger
  sky: '#6EC1FF',
  cardFace: '#FFFDF7',
  cardRed: '#D7263D',
  cardBlack: '#1B1838',
  cardBack: '#5B47D6',
  cardBackAlt: '#7B68EE',
};

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 };
export const space = (n: number) => n * 4;

/** Avatar colours for the players around the table. */
export const seatColors = ['#3DDC97', '#6EC1FF', '#FFB547', '#FF6B6B', '#C38BFF', '#F78FB3'];
