// Paleta: base tinta oscura (calma, foco) + azul eléctrico (energía/confianza)
// + menta (logro) + naranja (racha/fuego) + violeta (experiencia/nivel).
export const C = {
  bg: '#090B12',
  surface: '#12151F',
  surface2: '#1A1E2B',
  surface3: '#222738',
  line: '#262B3C',
  text: '#F4F6FB',
  sub: '#9099AF',
  mute: '#566079',
  primary: '#3D9BFF',
  primary2: '#74C4FF',
  mint: '#2EE6A6',
  fire: '#FF8A3D',
  violet: '#8B7BFF',
  danger: '#FF5C6C',
  gold: '#FFC857',
};

// Color de acento: azul por defecto; desde Oro hacia arriba toma el color de tu rango general.
export const DEFAULT_ACCENT = { primary: '#3D9BFF', primary2: '#74C4FF' };
export const RANK_ACCENT: ({ primary: string; primary2: string } | null)[] = [
  null, null, null,
  { primary: '#F5B731', primary2: '#FFE08A' }, // Oro
  { primary: '#2FD1BE', primary2: '#7BF0E0' }, // Platino
  { primary: '#5DB0FF', primary2: '#A9D8FF' }, // Diamante
  { primary: '#9B6BFF', primary2: '#C9A2FF' }, // Maestro
  { primary: '#FF6B6B', primary2: '#FF9A7A' }, // Leyenda
];
/** Cambia el acento en vivo (C es un objeto mutable; la app se vuelve a dibujar con otra key). Devuelve una clave estable. */
export function applyAccent(rankIdx: number | null): string {
  const a = (rankIdx != null && RANK_ACCENT[rankIdx]) || DEFAULT_ACCENT;
  C.primary = a.primary;
  C.primary2 = a.primary2;
  return a.primary;
}

export const RANKS = [
  { name: 'Hierro', c1: '#8E909D', c2: '#4A4C59' },
  { name: 'Bronce', c1: '#E0A070', c2: '#8F5A32' },
  { name: 'Plata', c1: '#F6FAFF', c2: '#A5B8D6' },
  { name: 'Oro', c1: '#FFE08A', c2: '#D9962B' },
  { name: 'Platino', c1: '#7BF0E0', c2: '#1FA79A' },
  { name: 'Diamante', c1: '#8FCBFF', c2: '#2E7DE0' },
  { name: 'Maestro', c1: '#C9A2FF', c2: '#7A45D6' },
  { name: 'Leyenda', c1: '#FF9A7A', c2: '#E0314B' },
];
// score (0-100) mínimo para cada rango
export const RANK_MIN = [0, 12, 25, 40, 55, 70, 83, 94];

// D (gris) → C (celeste) → B (verde) → A (naranja) → S (azul) → SS (violeta) → SSS (rojo) → X (amarillo)
// Cada escalón pide más que el anterior: de Experto (S) a Legendario (X) hay mucho más camino que de Principiante a Novato.
export const TIERS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'X'];
export const TIER_MIN = [0, 12, 25, 40, 55, 70, 84, 96];
export const TIER_COLOR = ['#8A93A8', '#4FC3FF', '#2EE6A6', '#FF8A3D', '#4D7CFF', '#B07BFF', '#FF5C6C', '#FFD23F'];

export const R = { sm: 12, md: 18, lg: 24 };

import { Platform } from 'react-native';
export const SVG_FONT = Platform.OS === 'web' ? 'Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif' : undefined;

export const TIER_TITLE = ['Principiante', 'Novato', 'Intermedio', 'Avanzado', 'Experto', 'Élite', 'Mítico', 'Legendario'];
