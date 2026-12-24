export type MealSlot = 'desayuno' | 'almuerzo' | 'merienda' | 'cena';
export const SLOTS: { id: MealSlot; name: string; emoji: string; hint: string }[] = [
  { id: 'desayuno', name: 'Desayuno', emoji: '🌅', hint: 'Arrancá con energía' },
  { id: 'almuerzo', name: 'Almuerzo', emoji: '🍽️', hint: 'La comida más completa' },
  { id: 'merienda', name: 'Merienda', emoji: '🥪', hint: 'Combustible de la tarde' },
  { id: 'cena', name: 'Cena', emoji: '🌙', hint: 'Liviana y con proteína' },
];

export type Food = {
  id: string;
  name: string;
  kind: 'comida' | 'bebida' | 'postre';
  alsoPostre?: boolean; // también aparece en la pestaña Postre (té, café, fruta)
  unit: string; // porción de referencia
  kcal: number;
  p: number;
  c: number;
  f: number;
  ml?: number; // volumen (bebidas)
  hyd?: boolean; // cuenta para hidratación
  emoji: string;
};

const F = (
  id: string, name: string, kind: 'comida' | 'bebida' | 'postre', unit: string,
  kcal: number, p: number, c: number, f: number, emoji: string, ml?: number, hyd = false, alsoPostre = false,
): Food => ({ id, name, kind, unit, kcal, p, c, f, emoji, ml, hyd, alsoPostre });

// Valores aproximados por porción estándar (tablas nutricionales de referencia).
export const FOODS: Food[] = [
  // Desayuno / merienda
  F('tostadas_queso', 'Tostadas con queso untable', 'comida', '2 tostadas', 230, 8, 30, 8, '🍞'),
  F('tostadas_dulce', 'Tostadas con dulce de leche', 'comida', '2 tostadas', 260, 5, 46, 6, '🍯'),
  F('tostada_palta', 'Tostada con palta y huevo', 'comida', '1 tostada', 320, 13, 26, 19, '🥑'),
  F('medialunas', 'Medialunas de manteca', 'comida', '2 unidades', 360, 7, 42, 18, '🥐'),
  F('avena', 'Avena con leche y banana', 'comida', '1 bowl', 340, 13, 58, 6, '🥣'),
  F('yogur_granola', 'Yogur natural con granola', 'comida', '1 pote', 250, 10, 35, 7, '🥛'),
  F('huevos_rev', 'Huevos revueltos', 'comida', '2 huevos', 190, 13, 2, 14, '🍳'),
  F('budin', 'Budín', 'postre', '1 porción', 300, 4, 42, 13, '🍰'),
  F('galletitas', 'Galletitas de agua', 'comida', '6 unidades', 130, 3, 22, 3, '🍘'),
  F('barra_cereal', 'Barra de cereal', 'comida', '1 barra', 120, 2, 22, 3, '🍫'),
  F('alfajor', 'Alfajor', 'postre', '1 unidad', 250, 3, 36, 11, '🍪'),
  F('banana', 'Banana', 'comida', '1 mediana', 105, 1, 27, 0, '🍌', undefined, false, true),
  F('manzana', 'Manzana', 'comida', '1 mediana', 95, 0, 25, 0, '🍎', undefined, false, true),
  F('frutos_secos', 'Frutos secos', 'comida', '30 g', 180, 6, 6, 16, '🥜'),
  F('queso_fresco', 'Queso fresco', 'comida', '50 g', 130, 9, 1, 10, '🧀'),
  // Almuerzo / cena
  F('milanesa_horno', 'Milanesa de pollo al horno', 'comida', '1 unidad', 280, 32, 12, 10, '🍗'),
  F('milanesa_napo', 'Milanesa napolitana', 'comida', '1 unidad', 520, 38, 28, 28, '🍖'),
  F('bife', 'Bife a la plancha', 'comida', '200 g', 430, 46, 0, 27, '🥩'),
  F('pollo', 'Pechuga grillada', 'comida', '200 g', 330, 62, 0, 7, '🍗'),
  F('merluza', 'Merluza al horno', 'comida', '200 g', 200, 40, 0, 3, '🐟'),
  F('hamburguesa', 'Hamburguesa casera con pan', 'comida', '1 unidad', 560, 32, 40, 28, '🍔'),
  F('arroz', 'Arroz blanco', 'comida', '1 taza', 205, 4, 45, 0.4, '🍚'),
  F('fideos_tuco', 'Fideos con tuco', 'comida', '1 plato', 480, 16, 82, 9, '🍝'),
  F('ravioles', 'Ravioles con salsa', 'comida', '1 plato', 520, 20, 70, 17, '🥟'),
  F('pure', 'Puré de papas', 'comida', '1 plato', 220, 4, 35, 8, '🥔'),
  F('papas_fritas', 'Papas fritas', 'comida', '1 porción', 360, 4, 48, 17, '🍟'),
  F('lentejas', 'Guiso de lentejas', 'comida', '1 plato', 380, 20, 55, 8, '🥘'),
  F('empanada', 'Empanada de carne', 'comida', '1 unidad', 280, 10, 24, 16, '🥟'),
  F('pizza', 'Pizza de muzzarella', 'comida', '1 porción', 290, 12, 33, 12, '🍕'),
  F('tarta', 'Tarta de verduras', 'comida', '1 porción', 260, 9, 22, 15, '🥧'),
  F('ensalada', 'Ensalada mixta', 'comida', '1 plato', 80, 2, 10, 4, '🥗'),
  F('verduras', 'Verduras salteadas', 'comida', '1 plato', 120, 3, 14, 6, '🥦'),
  F('atun', 'Atún al natural', 'comida', '1 lata', 120, 26, 0, 1, '🐟'),
  F('huevos_duros', 'Huevos duros', 'comida', '2 huevos', 150, 12, 1, 10, '🥚'),
  F('helado', 'Helado', 'postre', '2 bochas', 280, 5, 34, 14, '🍨'),
  F('flan', 'Flan con dulce de leche', 'postre', '1 porción', 250, 6, 38, 8, '🍮'),
  // Ingredientes sueltos (para armar tu plato como quieras)
  F('milanesa_carne', 'Milanesa de carne (frita)', 'comida', '1 milanesa', 330, 25, 18, 17, '🍖'),
  F('milanesa_carne_horno', 'Milanesa de carne (al horno)', 'comida', '1 milanesa', 260, 28, 14, 10, '🍖'),
  F('milanesa_pollo', 'Milanesa de pollo (frita)', 'comida', '1 milanesa', 300, 26, 17, 14, '🍗'),
  F('ravioles_solos', 'Ravioles (sin salsa)', 'comida', '1 plato', 400, 17, 55, 13, '🥟'),
  F('fideos_solos', 'Fideos o pastas (sin salsa)', 'comida', '1 plato', 330, 12, 66, 2, '🍝'),
  F('noquis_solos', 'Ñoquis (sin salsa)', 'comida', '1 plato', 300, 8, 62, 1, '🥔'),
  F('queso_rallado', 'Queso rallado', 'comida', '1 cucharada', 25, 2, 0, 2, '🧀'),
  F('tuco', 'Salsa de tomate o tuco', 'comida', '1 porción', 80, 2, 10, 4, '🍅'),
  F('salsa_blanca', 'Salsa blanca o crema', 'comida', '1 porción', 150, 3, 6, 12, '🥣'),
  F('manteca', 'Manteca', 'comida', '1 cucharadita', 36, 0, 0, 4, '🧈'),
  F('aceite', 'Aceite (cocinar o aderezar)', 'comida', '1 cucharada', 120, 0, 0, 14, '🫒'),
  F('tomate', 'Tomate', 'comida', '1 mediano', 22, 1, 5, 0.2, '🍅'),
  F('lechuga', 'Lechuga', 'comida', '1 plato', 10, 1, 2, 0.1, '🥬'),
  F('zanahoria', 'Zanahoria', 'comida', '1 mediana', 25, 0.6, 6, 0.1, '🥕'),
  F('cebolla', 'Cebolla', 'comida', '1 mediana', 40, 1, 9, 0.1, '🧅'),
  F('pepino', 'Pepino', 'comida', '1 mediano', 30, 1, 7, 0.2, '🥒'),
  F('palta', 'Palta', 'comida', '1 mediana', 240, 3, 13, 22, '🥑'),
  F('papa_hervida', 'Papa hervida', 'comida', '1 mediana', 130, 3, 30, 0.2, '🥔'),
  F('batata', 'Batata', 'comida', '1 mediana', 110, 2, 26, 0.2, '🍠'),
  F('pan', 'Pan', 'comida', '1 miñón', 140, 4.5, 28, 1, '🥖'),
  F('huevo', 'Huevo (hervido o poché)', 'comida', '1 huevo', 75, 6, 0.5, 5, '🥚'),
  F('huevo_frito', 'Huevo frito', 'comida', '1 huevo', 100, 6, 0.5, 8, '🍳'),
  F('jamon', 'Jamón cocido', 'comida', '2 fetas', 60, 9, 1, 2, '🍖'),
  F('queso_feta', 'Queso (feta)', 'comida', '1 feta', 70, 5, 0.5, 5, '🧀'),
  F('whey', 'Proteína whey', 'comida', '1 scoop', 120, 24, 3, 1.5, '💪'),
  // Postres
  F('ensalada_fruta', 'Ensalada de frutas', 'postre', '1 bowl', 130, 2, 32, 0.5, '🍓'),
  F('masitas', 'Masitas', 'postre', '4 unidades', 190, 2, 28, 8, '🍪'),
  F('naranja', 'Naranja', 'postre', '1 mediana', 62, 1, 15, 0, '🍊'),
  F('mandarina', 'Mandarinas', 'postre', '2 unidades', 80, 1, 20, 0.4, '🍊'),
  F('uvas', 'Uvas', 'postre', '1 puñado', 70, 0.7, 18, 0.2, '🍇'),
  F('frutillas', 'Frutillas', 'postre', '1 taza', 50, 1, 12, 0.5, '🍓'),
  F('durazno', 'Durazno', 'postre', '1 mediano', 60, 1.4, 14, 0.4, '🍑'),
  F('pera', 'Pera', 'postre', '1 mediana', 100, 0.6, 27, 0.2, '🍐'),
  F('gelatina', 'Gelatina', 'postre', '1 pote', 70, 1.5, 16, 0, '🍮'),
  F('yogur_fruta', 'Yogur con frutas', 'postre', '1 pote', 150, 6, 24, 3, '🥛'),
  F('brownie', 'Brownie', 'postre', '1 porción', 330, 4, 40, 18, '🍫'),
  F('torta', 'Torta con relleno', 'postre', '1 porción', 390, 5, 52, 18, '🎂'),
  F('chocolate', 'Chocolate', 'postre', '3 cuadraditos', 90, 1, 10, 5.5, '🍫'),
  F('dulce_leche', 'Dulce de leche', 'postre', '1 cucharada', 65, 1.5, 11, 1.5, '🍯'),
  F('vigilante', 'Queso y dulce (vigilante)', 'postre', '1 porción', 240, 9, 28, 10, '🧀'),
  F('panqueque', 'Panqueque con dulce de leche', 'postre', '2 unidades', 340, 8, 52, 11, '🥞'),
  F('facturas', 'Factura / medialuna dulce', 'postre', '1 unidad', 220, 3, 28, 11, '🥐'),
  F('helado_agua', 'Helado de agua', 'postre', '1 unidad', 90, 0, 22, 0, '🍧'),
  F('torta_fritas', 'Tortas fritas', 'postre', '2 unidades', 300, 5, 36, 15, '🍩'),
  // Bebidas
  F('agua', 'Agua', 'bebida', '1 vaso', 0, 0, 0, 0, '💧', 250, true),
  F('mate', 'Mate cebado sin azúcar', 'bebida', '500 ml', 5, 0, 1, 0, '🧉', 500, true),
  F('te', 'Té o mate cocido', 'bebida', '1 taza', 2, 0, 0, 0, '🍵', 250, true, true),
  F('cafe', 'Café solo', 'bebida', '1 taza', 5, 0, 1, 0, '☕', 150, true, true),
  F('cafe_leche', 'Café con leche', 'bebida', '1 taza', 90, 4.5, 8, 4, '☕', 250, true, true),
  F('leche', 'Leche entera', 'bebida', '1 vaso', 120, 6, 9, 6.5, '🥛', 250, true),
  F('licuado', 'Licuado de banana con leche', 'bebida', '1 vaso', 220, 8, 38, 5, '🥤', 300, true),
  F('batido_whey', 'Batido de proteína con agua', 'bebida', '1 shaker', 120, 24, 3, 1.5, '🥤', 350, true),
  F('jugo_naranja', 'Jugo de naranja exprimido', 'bebida', '1 vaso', 110, 2, 26, 0, '🍊', 250, true),
  F('isotonica', 'Bebida isotónica', 'bebida', '500 ml', 110, 0, 28, 0, '🧃', 500, true),
  F('gaseosa', 'Gaseosa común', 'bebida', '500 ml', 210, 0, 53, 0, '🥤', 500, false),
  F('gaseosa_cero', 'Gaseosa cero', 'bebida', '500 ml', 2, 0, 0, 0, '🥤', 500, true),
  F('cerveza', 'Cerveza', 'bebida', '1 lata', 200, 2, 16, 0, '🍺', 473, false),
  F('vino', 'Vino', 'bebida', '1 copa', 125, 0, 4, 0, '🍷', 150, false),
  F('fernet', 'Fernet con cola', 'bebida', '1 vaso', 220, 0, 28, 0, '🥃', 300, false),
];
const UNKNOWN: Food = { id: '?', name: 'Comida borrada', kind: 'comida', unit: '1 porción', kcal: 0, p: 0, c: 0, f: 0, emoji: '❔' };
export const foodById = (id: string): Food => FOODS.find((f) => f.id === id) ?? UNKNOWN;

/** agrega al catálogo las comidas que creó el usuario (idempotente) */
export function registerCustom(list: Food[] | undefined) {
  for (const c of list ?? []) if (!FOODS.some((f) => f.id === c.id)) FOODS.push(c);
}

// ---- Porciones: ½, 1, 1½, 2 … con el nombre natural ("media milanesa", "1½ platos") ----
const POR: Record<string, [string, string]> = {
  milanesa_horno: ['milanesa', 'milanesas'], milanesa_napo: ['milanesa', 'milanesas'], milanesa_carne: ['milanesa', 'milanesas'], milanesa_carne_horno: ['milanesa', 'milanesas'], milanesa_pollo: ['milanesa', 'milanesas'],
  ravioles: ['plato', 'platos'], ravioles_solos: ['plato', 'platos'], fideos_solos: ['plato', 'platos'], noquis_solos: ['plato', 'platos'], fideos_tuco: ['plato', 'platos'],
  pure: ['plato', 'platos'], lentejas: ['plato', 'platos'], ensalada: ['plato', 'platos'], verduras: ['plato', 'platos'], lechuga: ['plato', 'platos'],
  arroz: ['taza', 'tazas'], tomate: ['tomate', 'tomates'], zanahoria: ['zanahoria', 'zanahorias'], cebolla: ['cebolla', 'cebollas'], pepino: ['pepino', 'pepinos'], palta: ['palta', 'paltas'],
  papa_hervida: ['papa', 'papas'], batata: ['batata', 'batatas'], pan: ['miñón', 'miñones'], huevo: ['huevo', 'huevos'], huevo_frito: ['huevo', 'huevos'],
  queso_rallado: ['cucharada', 'cucharadas'], aceite: ['cucharada', 'cucharadas'], manteca: ['cucharadita', 'cucharaditas'], tuco: ['porción', 'porciones'], salsa_blanca: ['porción', 'porciones'],
  queso_feta: ['feta', 'fetas'], empanada: ['empanada', 'empanadas'], hamburguesa: ['hamburguesa', 'hamburguesas'], pizza: ['porción', 'porciones'], tarta: ['porción', 'porciones'],
  banana: ['banana', 'bananas'], manzana: ['manzana', 'manzanas'], naranja: ['naranja', 'naranjas'], alfajor: ['alfajor', 'alfajores'],
};
export const fracStr = (q: number) => { const w = Math.floor(q); const h = q - w >= 0.25; return w === 0 ? (h ? '½' : '0') : `${w}${h ? '½' : ''}`; };
/** "½ plato", "1 milanesa", "1½ milanesas"… (si el alimento no tiene nombre de porción: "1½ × 200 g") */
export function portionLabel(f: Food, q: number) {
  const por = POR[f.id];
  if (por) return `${fracStr(q)} ${q <= 1 ? por[0] : por[1]}`;
  return q === 1 ? f.unit : `${fracStr(q)} × ${f.unit}`;
}
