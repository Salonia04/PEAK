import { GroupId } from '../data/exercises';

/**
 * Geometría del cuerpo (viewBox 200 x 400). Todo está dibujado para la mitad izquierda (x < 100)
 * y la derecha se obtiene espejando, así el cuerpo es siempre simétrico.
 */
export type Shape = { g: GroupId | null; d: string; /** línea de detalle (fibras, separaciones) */ fx?: string };

// contorno de todo el cuerpo (mitad izquierda, cerrado por el eje central)
export const OUTLINE =
  'M100 43 L93 44 C92 50 92 55 91 58 C84 61 75 63 67 67 C57 65 48 71 45 83 C44 95 43 112 43 130 C41 148 37 170 33 192 ' +
  'C29 201 28 210 30 217 C34 222 41 216 42 207 C43 197 44 190 46 180 C49 164 52 150 54 138 C56 124 58 111 62 100 ' +
  'C63 116 68 132 75 150 C77 158 76 168 74 178 C70 200 70 226 72 248 C73 258 73 264 74 270 C70 290 71 314 77 336 ' +
  'C78 344 79 350 78 356 C76 362 84 365 93 362 C96 358 94 350 94 340 C94 322 95 300 96 282 C97 268 97 258 97 246 ' +
  'C98 226 99 206 100 188 Z';

export const HEAD = { cx: 100, cy: 28, rx: 13.5, ry: 16.5 };
export const HANDS = [{ cx: 36, cy: 205, rx: 6.5, ry: 11, rot: 8 }];
export const FEET = [{ cx: 86, cy: 358, rx: 11, ry: 7 }];

export const FRONT: Shape[] = [
  // pelvis (decorativo, no cuenta como músculo)
  { g: null, d: 'M99 166 C92 170 85 168 81 162 C78 168 76 174 76 183 C84 178 92 180 99 183 Z' },
  // trapecio visto de frente
  { g: 'espalda', d: 'M93 46 C93 52 92 56 91 59 C84 61 77 63 70 66 C72 64 74 62 76 60 C83 56 89 51 93 46 Z' },
  // dorsal ancho visto de frente (costado)
  { g: 'espalda', d: 'M65 100 C63 114 67 130 74 148 C77 140 77 124 75 112 C72 106 69 102 65 100 Z' },
  // hombro (deltoides)
  { g: 'hombros', d: 'M67 67 C57 65 48 71 45 83 C43 92 46 100 52 103 C58 99 63 91 66 82 C68 76 69 71 67 67 Z', fx: 'M52 76 C50 84 51 92 54 98' },
  // pecho
  { g: 'pecho', d: 'M99 69 L99 109 C92 114 80 113 72 106 C65 99 63 88 67 78 C75 71 88 67 99 69 Z', fx: 'M70 102 C80 109 90 109 99 106' },
  // bíceps
  { g: 'biceps', d: 'M52 104 C47 114 44 128 46 140 L55 141 C57 128 59 114 61 102 C58 101 55 102 52 104 Z', fx: 'M51 112 C49 122 50 130 52 137' },
  // antebrazo
  { g: 'antebrazos', d: 'M46 145 C42 160 38 176 35 192 L43 195 C47 180 51 162 54 146 C51 144 48 144 46 145 Z', fx: 'M45 152 C43 166 41 178 40 188' },
  // abdomen + oblicuos
  { g: 'abdomen', d: 'M99 113 L99 170 C92 172 85 168 82 160 C80 146 80 128 83 116 C89 117 95 116 99 113 Z', fx: 'M99 128 L83 126 M99 143 L82 142 M99 157 L83 156' },
  { g: 'abdomen', d: 'M80 117 C76 130 75 146 77 160 C79 166 82 168 83 162 C81 148 81 130 83 119 C82 118 81 117 80 117 Z' },
  // cuádriceps
  { g: 'cuadriceps', d: 'M99 180 C91 177 81 179 76 185 C71 203 70 227 73 250 C76 262 84 266 91 262 C97 255 99 238 99 218 Z', fx: 'M90 190 C86 212 86 236 90 256 M78 200 C76 220 77 238 80 254' },
  // gemelos / tibial (frente)
  { g: 'gemelos', d: 'M79 274 C76 300 77 326 80 344 L90 345 C92 322 93 298 92 273 C88 277 83 277 79 274 Z', fx: 'M85 282 C84 304 85 326 86 340' },
];

export const BACK: Shape[] = [
  // trapecio + dorsales + lumbar → "espalda"
  { g: 'espalda', d: 'M100 46 C94 53 86 59 76 64 C73 69 70 72 69 75 C77 88 89 98 100 103 Z', fx: 'M100 52 L100 100' },
  { g: 'espalda', d: 'M99 106 C88 102 77 94 70 84 C64 100 65 124 74 148 C82 154 91 154 99 150 Z', fx: 'M92 118 C84 114 78 108 74 100' },
  { g: 'espalda', d: 'M99 154 L99 175 L82 175 C79 167 81 158 86 154 C91 156 95 156 99 154 Z' },
  // hombro (deltoides posterior)
  { g: 'hombros', d: 'M67 67 C57 65 48 71 45 83 C43 92 46 100 52 103 C58 99 63 91 66 82 C68 76 69 71 67 67 Z', fx: 'M52 76 C50 84 51 92 54 98' },
  // tríceps
  { g: 'triceps', d: 'M52 104 C47 114 44 128 46 140 L55 141 C57 128 59 114 61 102 C58 101 55 102 52 104 Z', fx: 'M53 108 C51 120 51 130 52 138' },
  { g: 'antebrazos', d: 'M46 145 C42 160 38 176 35 192 L43 195 C47 180 51 162 54 146 C51 144 48 144 46 145 Z', fx: 'M45 152 C43 166 41 178 40 188' },
  // glúteo
  { g: 'gluteos', d: 'M99 176 C90 173 80 175 75 182 C71 194 74 207 82 213 C91 216 97 211 99 205 Z', fx: 'M92 184 C86 192 85 203 88 211' },
  // isquios
  { g: 'isquios', d: 'M99 211 C94 217 85 217 78 213 C72 230 71 248 74 264 C82 270 92 268 99 261 C101 244 101 226 99 211 Z', fx: 'M90 222 C87 238 88 252 90 264' },
  // gemelos
  { g: 'gemelos', d: 'M80 271 C74 292 75 316 80 338 L91 339 C97 318 98 294 95 271 C90 277 85 277 80 271 Z', fx: 'M87 280 C86 300 87 320 88 334' },
];
