export type GroupId =
  | 'pecho' | 'espalda' | 'hombros' | 'biceps' | 'triceps' | 'antebrazos'
  | 'abdomen' | 'cuadriceps' | 'isquios' | 'gluteos' | 'gemelos';

export const GROUPS: { id: GroupId; name: string; weight: number }[] = [
  { id: 'pecho', name: 'Pecho', weight: 1 },
  { id: 'espalda', name: 'Espalda', weight: 1 },
  { id: 'hombros', name: 'Hombros', weight: 1 },
  { id: 'biceps', name: 'Bíceps', weight: 1 },
  { id: 'triceps', name: 'Tríceps', weight: 1 },
  { id: 'antebrazos', name: 'Antebrazos', weight: 0.5 },
  { id: 'abdomen', name: 'Abdomen', weight: 0.8 },
  { id: 'cuadriceps', name: 'Cuádriceps', weight: 1 },
  { id: 'isquios', name: 'Isquios', weight: 1 },
  { id: 'gluteos', name: 'Glúteos', weight: 1 },
  { id: 'gemelos', name: 'Gemelos', weight: 0.7 },
];
export const groupName = (id: GroupId) => GROUPS.find((g) => g.id === id)!.name;

export type StatId = 'fuerza' | 'potencia' | 'salto' | 'agilidad' | 'velocidad' | 'resistencia';
export const STATS: { id: StatId; name: string; color: string }[] = [
  { id: 'fuerza', name: 'Fuerza', color: '#FF6B6B' },
  { id: 'potencia', name: 'Potencia', color: '#FFC857' },
  { id: 'salto', name: 'Salto', color: '#2EE6A6' },
  { id: 'agilidad', name: 'Agilidad', color: '#3D9BFF' },
  { id: 'velocidad', name: 'Velocidad', color: '#B07BFF' },
  { id: 'resistencia', name: 'Resistencia', color: '#FF8A3D' },
];

export type Equip = 'barra' | 'mancuerna' | 'maquina' | 'polea' | 'corporal' | 'kettlebell' | 'implemento';
export const EQUIP_LABEL: Record<Equip, string> = { barra: 'Barra', mancuerna: 'Mancuerna', maquina: 'Máquina', polea: 'Polea', corporal: 'Peso corporal', kettlebell: 'Kettlebell', implemento: 'Trineo / otros' };
/** Cuánta carga se mueve respecto de una barra libre (las mancuernas se cuentan por mano, las máquinas guían el recorrido). */
export const EQ_MULT: Record<Equip, number> = { barra: 1, mancuerna: 0.5, maquina: 1.15, polea: 0.9, corporal: 1, kettlebell: 0.5, implemento: 1 };
export const uniMult = (eq: Equip, uni: boolean) => (!uni ? 1 : eq === 'mancuerna' || eq === 'kettlebell' ? 0.95 : 0.6);

export type WeightEx = {
  kind: 'weight';
  id: string;
  name: string;
  group: GroupId;
  /** múltiplo del peso corporal (1RM / PC) que equivale a 100 puntos para el equipo por defecto (hombre) */
  std: number;
  /** equipos posibles; el primero es el equipo por defecto */
  eq: Equip[];
  /** el ejercicio se hace unilateral por defecto */
  uni?: boolean;
  /** ejercicio con peso corporal: el peso extra se suma al peso del usuario */
  bw?: boolean;
  /** aviso que se muestra en el ejercicio (por ejemplo, el peso de la barra del Smith) */
  note?: string;
};
export type PlyoEx = {
  kind: 'plyo';
  id: string;
  name: string;
  /** estadística que alimenta (salto, agilidad, velocidad, resistencia). Sin estadística = es un aguante que suma al músculo */
  stat?: Exclude<StatId, 'fuerza' | 'potencia'>;
  /** si tiene grupo, es un ejercicio de aguante (plancha, colgarse...) que cuenta para el rango de ese músculo */
  group?: GroupId;
  unit: 'cm' | 's' | 'reps' | 'm';
  /** valor que equivale a 0 puntos y a 100 puntos (si lo<hi es "más es mejor", si lo>hi es "menos es mejor") */
  lo: number;
  hi: number;
  hint: string;
};
export type Exercise = WeightEx | PlyoEx;
/** test de rendimiento (salto, velocidad, agilidad...): no es de un músculo */
export const isTest = (e: Exercise): e is PlyoEx => e.kind === 'plyo' && !e.group;
/** grupo muscular al que suma un ejercicio (de pesas o de aguante), si tiene */
export const groupOfEx = (e: Exercise): GroupId | undefined => e.group;

export type Cfg = { eq?: Equip; uni?: boolean };
export const cfgOf = (ex: WeightEx, c?: Cfg) => ({ eq: (c?.eq && ex.eq.includes(c.eq) ? c.eq : ex.eq[0]) as Equip, uni: ex.bw ? false : c?.uni ?? ex.uni ?? false });
/** Multiplicador del estándar según equipo/unilateral elegidos, relativo a la configuración por defecto del ejercicio. */
export function cfgMult(ex: WeightEx, c?: Cfg) {
  if (ex.bw) return 1;
  const sel = cfgOf(ex, c);
  const def = cfgOf(ex, undefined);
  return (EQ_MULT[sel.eq] * uniMult(sel.eq, sel.uni)) / (EQ_MULT[def.eq] * uniMult(def.eq, def.uni));
}

const SMITH = 'En el Smith cargá solo las placas. El peso de la barra no se cuenta (suele ser 10–20 kg): si lo sabés, sumalo.';
const w = (id: string, name: string, group: GroupId, std: number, eq: Equip[], extra: Partial<WeightEx> = {}): WeightEx => ({
  kind: 'weight', id, name, group, std, eq, ...extra,
});

const BASE: Exercise[] = [
  // Pecho
  w('press_banca', 'Press de banca', 'pecho', 1.92, ['barra', 'maquina']),
  w('press_inclinado', 'Press inclinado', 'pecho', 1.68, ['barra', 'mancuerna', 'maquina']),
  w('press_mancuernas', 'Press plano con mancuernas', 'pecho', 0.86, ['mancuerna']),
  w('fondos_pecho', 'Fondos en paralelas (pecho)', 'pecho', 2.1, ['corporal'], { bw: true }),
  w('aperturas', 'Aperturas', 'pecho', 0.4, ['mancuerna', 'polea', 'maquina']),
  w('pec_deck', 'Pec deck', 'pecho', 1.72, ['maquina']),
  w('press_pecho_maquina', 'Press de pecho en máquina', 'pecho', 1.84, ['maquina']),
  w('press_smith', 'Press banca en Smith', 'pecho', 1.92, ['maquina'], { note: SMITH }),
  w('press_declinado', 'Press declinado', 'pecho', 1.92, ['barra', 'mancuerna', 'maquina']),
  w('cruce_poleas', 'Cruce de poleas', 'pecho', 0.69, ['polea']),
  w('flexiones', 'Flexiones', 'pecho', 2.4, ['corporal'], { bw: true }),
  // Espalda
  w('peso_muerto', 'Peso muerto', 'espalda', 3.0, ['barra']),
  w('dominadas', 'Dominadas', 'espalda', 2.1, ['corporal'], { bw: true }),
  w('remo_barra', 'Remo con barra', 'espalda', 1.8, ['barra']),
  w('remo_t', 'Remo en T', 'espalda', 1.84, ['barra', 'maquina']),
  w('jalon', 'Jalón al pecho', 'espalda', 1.7, ['polea', 'maquina']),
  w('remo_mancuerna', 'Remo con mancuerna', 'espalda', 0.92, ['mancuerna'], { uni: true }),
  w('remo_polea', 'Remo horizontal', 'espalda', 1.95, ['polea', 'maquina']),
  w('remo_maquina', 'Remo en máquina', 'espalda', 1.95, ['maquina']),
  w('pullover_polea', 'Pull-over en polea', 'espalda', 1.03, ['polea']),
  w('jalon_cerrado', 'Jalón agarre cerrado', 'espalda', 1.7, ['polea', 'maquina']),
  w('dominadas_supinas', 'Dominadas supinas', 'espalda', 2.1, ['corporal'], { bw: true }),
  w('remo_unilateral_polea', 'Remo unilateral en polea', 'espalda', 1.03, ['polea'], { uni: true }),
  w('remo_apoyado', 'Remo con apoyo en el pecho', 'espalda', 1.72, ['maquina', 'mancuerna']),
  w('hiperextensiones', 'Hiperextensiones', 'espalda', 2.4, ['corporal'], { bw: true }),
  w('encogimientos', 'Encogimientos (trapecio)', 'espalda', 1.84, ['barra', 'mancuerna']),
  w('peso_muerto_sumo', 'Peso muerto sumo', 'espalda', 3.0, ['barra']),
  // Hombros
  w('press_militar', 'Press militar', 'hombros', 1.3, ['barra', 'mancuerna', 'maquina']),
  w('press_hombros_manc', 'Press de hombros con mancuernas', 'hombros', 0.57, ['mancuerna']),
  w('elev_laterales', 'Vuelos laterales', 'hombros', 0.29, ['mancuerna', 'polea', 'maquina']),
  w('vuelos_posteriores', 'Pájaros (hombro posterior)', 'hombros', 0.23, ['mancuerna', 'maquina', 'polea']),
  w('face_pull', 'Face pull', 'hombros', 1.26, ['polea']),
  w('press_arnold', 'Press Arnold', 'hombros', 0.52, ['mancuerna']),
  w('elev_frontales', 'Elevaciones frontales', 'hombros', 0.29, ['mancuerna', 'polea']),
  w('press_hombros_maq', 'Press de hombros en máquina', 'hombros', 1.49, ['maquina']),
  w('remo_menton', 'Remo al mentón', 'hombros', 0.8, ['barra', 'polea', 'mancuerna']),
  // Bíceps
  w('curl_barra', 'Curl con barra', 'biceps', 1.03, ['barra', 'polea']),
  w('curl_martillo', 'Curl martillo', 'biceps', 0.46, ['mancuerna', 'polea']),
  w('curl_mancuernas', 'Curl con mancuernas', 'biceps', 0.46, ['mancuerna']),
  w('curl_bayesian', 'Curl Bayesian', 'biceps', 0.69, ['polea'], { uni: true }),
  w('curl_predicador', 'Curl predicador', 'biceps', 0.8, ['barra', 'maquina', 'mancuerna']),
  w('curl_concentrado', 'Curl concentrado', 'biceps', 0.34, ['mancuerna'], { uni: true }),
  w('curl_inclinado', 'Curl inclinado', 'biceps', 0.37, ['mancuerna']),
  w('curl_polea', 'Curl en polea', 'biceps', 0.92, ['polea']),
  w('curl_z', 'Curl con barra Z', 'biceps', 0.92, ['barra']),
  // Tríceps
  w('ext_polea', 'Extensión en polea', 'triceps', 1.15, ['polea', 'maquina']),
  w('ext_diagonal', 'Extensión diagonal', 'triceps', 0.69, ['polea'], { uni: true }),
  w('patada_triceps', 'Patada de tríceps', 'triceps', 0.34, ['polea', 'mancuerna'], { uni: true }),
  w('press_frances', 'Rompecráneos', 'triceps', 0.92, ['barra', 'mancuerna']),
  w('press_cerrado', 'Press banca agarre cerrado', 'triceps', 1.72, ['barra']),
  w('fondos_triceps', 'Fondos (tríceps)', 'triceps', 2.1, ['corporal'], { bw: true }),
  w('ext_sobre_cabeza', 'Extensión sobre la cabeza', 'triceps', 0.92, ['polea', 'mancuerna']),
  w('fondos_maquina', 'Fondos en máquina', 'triceps', 1.61, ['maquina']),
  w('fondos_banco', 'Fondos en banco', 'triceps', 2.4, ['corporal'], { bw: true }),
  // Antebrazos
  w('curl_munecas', 'Curl de muñecas', 'antebrazos', 0.69, ['barra', 'mancuerna']),
  w('curl_inverso', 'Curl inverso', 'antebrazos', 0.57, ['barra', 'polea']),
  // Abdomen
  w('crunch_polea', 'Crunch en máquina', 'abdomen', 1.72, ['maquina', 'polea']),
  w('elev_piernas', 'Elevaciones de piernas', 'abdomen', 1.8, ['corporal'], { bw: true }),
  w('crunch_suelo', 'Crunch abdominal', 'abdomen', 2.4, ['corporal'], { bw: true }),
  w('rueda_abdominal', 'Rueda abdominal', 'abdomen', 2.6, ['corporal'], { bw: true }),
  w('lenador', 'Leñador en polea', 'abdomen', 0.8, ['polea']),
  // Cuádriceps
  w('sentadilla', 'Sentadilla libre', 'cuadriceps', 2.6, ['barra', 'maquina']),
  w('prensa', 'Prensa de piernas', 'cuadriceps', 5.0, ['maquina']),
  w('ext_cuadriceps', 'Camilla de cuádriceps', 'cuadriceps', 2.3, ['maquina']),
  w('sentadilla_frontal', 'Sentadilla frontal', 'cuadriceps', 2.18, ['barra']),
  w('zancadas', 'Zancadas', 'cuadriceps', 1.15, ['barra', 'mancuerna'], { uni: true }),
  w('aductores', 'Aductores en máquina', 'cuadriceps', 2.07, ['maquina']),
  w('hack', 'Sentadilla hack', 'cuadriceps', 3.45, ['maquina']),
  w('sentadilla_smith', 'Sentadilla en Smith', 'cuadriceps', 2.53, ['maquina'], { note: SMITH }),
  w('bulgara', 'Sentadilla búlgara', 'cuadriceps', 1.15, ['mancuerna', 'barra'], { uni: true }),
  w('goblet', 'Sentadilla goblet', 'cuadriceps', 0.63, ['mancuerna']),
  // Isquios
  w('rumano', 'Peso muerto rumano', 'gluteos', 2.6, ['barra', 'mancuerna']),
  w('curl_femoral', 'Curl femoral', 'isquios', 1.84, ['maquina']),
  w('curl_femoral_sentado', 'Curl femoral sentado', 'isquios', 1.84, ['maquina']),
  w('buenos_dias', 'Buenos días', 'isquios', 1.61, ['barra']),
  // Glúteos
  w('hip_thrust', 'Hip thrust', 'gluteos', 3.6, ['barra', 'maquina']),
  w('patada_polea', 'Patada de glúteo en polea', 'gluteos', 0.92, ['polea'], { uni: true }),
  w('abduccion', 'Abducción en máquina', 'gluteos', 2.53, ['maquina']),
  w('patada_maquina', 'Patada de glúteo en máquina', 'gluteos', 2.07, ['maquina']),
  w('sentadilla_sumo', 'Sentadilla sumo', 'gluteos', 2.53, ['barra', 'mancuerna']),
  // Gemelos
  w('gemelos_parado', 'Gemelos de pie', 'gemelos', 2.88, ['maquina', 'barra', 'mancuerna']),
  w('gemelos_sentado', 'Gemelos sentado', 'gemelos', 2.07, ['maquina']),
  w('gemelos_prensa', 'Gemelos en prensa', 'gemelos', 3.45, ['maquina']),

  // Pliometría / rendimiento
  { kind: 'plyo', id: 'salto_vertical', name: 'Salto vertical', stat: 'salto', unit: 'cm', lo: 15, hi: 75, hint: 'Altura del salto (cm)' },
  { kind: 'plyo', id: 'salto_largo', name: 'Salto horizontal', stat: 'salto', unit: 'cm', lo: 120, hi: 300, hint: 'Distancia (cm)' },
  { kind: 'plyo', id: 'box_jump', name: 'Salto al cajón', stat: 'salto', unit: 'cm', lo: 30, hi: 130, hint: 'Altura del cajón (cm)' },
  { kind: 'plyo', id: 'sprint_15', name: 'Sprint corto 10–15 m', stat: 'velocidad', unit: 's', lo: 3.4, hi: 2.0, hint: 'Tiempo en 10–15 m (s)' },
  { kind: 'plyo', id: 'sprint_30', name: 'Sprint 30 m', stat: 'velocidad', unit: 's', lo: 5.5, hi: 3.7, hint: 'Tiempo (s)' },
  { kind: 'plyo', id: 'sprint_60', name: 'Sprint 60 m', stat: 'velocidad', unit: 's', lo: 10.5, hi: 7.0, hint: 'Tiempo (s)' },
  { kind: 'plyo', id: 'skipping', name: 'Skipping explosivo', stat: 'velocidad', unit: 'reps', lo: 20, hi: 70, hint: 'Apoyos en 20 s' },
  { kind: 'plyo', id: 'escalera', name: 'Escalera de agilidad', stat: 'agilidad', unit: 's', lo: 12, hi: 5, hint: 'Tiempo del circuito (s)' },
  { kind: 'plyo', id: 't_test', name: 'Test en T', stat: 'agilidad', unit: 's', lo: 14, hi: 8.5, hint: 'Tiempo (s)' },
  { kind: 'plyo', id: 'cambio_dir', name: 'Cambio de dirección 5-10-5', stat: 'agilidad', unit: 's', lo: 7.5, hi: 4.3, hint: 'Tiempo de la ronda (s)' },
  { kind: 'plyo', id: 'skater', name: 'Saltos laterales (skater)', stat: 'agilidad', unit: 'reps', lo: 10, hi: 45, hint: 'Saltos por serie (ambos lados)' },
  { kind: 'plyo', id: 'soga', name: 'Salto a la soga', stat: 'resistencia', unit: 'reps', lo: 40, hi: 160, hint: 'Saltos en 1 minuto' },
  { kind: 'plyo', id: 'burpees', name: 'Burpees', stat: 'resistencia', unit: 'reps', lo: 10, hi: 40, hint: 'Repeticiones en 1 minuto' },
];

// ───────────────────────── Catálogo ampliado ─────────────────────────
// Los estándares (std) salen de las tablas de StrengthLevel (hombre, 75 kg, nivel élite ÷ 75) cuando existen:
// power clean 1,72 · push press 1,61 · barra hexagonal 3,21 · Zercher 2,40 · clean & jerk 1,89 · snatch 1,59 ·
// paseo del granjero 1,05 por mano · landmine 1,43 · rack pull 3,80 · déficit 3,04 · Pendlay 1,76.
// El resto se estima a partir del ejercicio más parecido (se aclara en cada bloque). Los de peso corporal se
// calculan con la dificultad relativa a la flexión / dominada / fondo base.
const CARGA = 'Cargá el peso total que empujás o arrastrás (incluye el trineo). En "reps" poné los trayectos de unos 20 m.';
const PASEO = 'Poné los kg que llevás en cada mano. En "reps" poné los trayectos de unos 20 m.';
const PASEO1 = 'Poné los kg del lado que cargás. En "reps" poné los trayectos de unos 20 m (hacé los dos lados).';
const BW = (base: number, f: number) => Math.round((0.9 + (base - 0.9) / f) * 100) / 100; // f = dificultad relativa a la variante base
const hold = (id: string, name: string, group: GroupId, lo: number, hi: number, hint = 'Segundos que aguantás'): PlyoEx => ({ kind: 'plyo', id, name, group, unit: 's', lo, hi, hint });
const test = (id: string, name: string, stat: NonNullable<PlyoEx['stat']>, unit: PlyoEx['unit'], lo: number, hi: number, hint: string): PlyoEx => ({ kind: 'plyo', id, name, stat, unit, lo, hi, hint });

const EXTRA: Exercise[] = [
  // ── Pecho ──
  w('floor_press', 'Press en suelo', 'pecho', 1.73, ['barra', 'mancuerna']),
  w('press_inclinado_smith', 'Press inclinado en Smith', 'pecho', 1.68, ['maquina'], { note: SMITH }),
  w('press_inclinado_maq', 'Press inclinado en máquina', 'pecho', 1.6, ['maquina']),
  w('aperturas_inclinadas', 'Aperturas inclinadas', 'pecho', 0.36, ['mancuerna', 'polea']),
  w('pullover_mancuerna', 'Pull-over con mancuerna', 'pecho', 0.75, ['mancuerna']),
  w('press_pecho_polea', 'Press de pecho en polea', 'pecho', 0.7, ['polea']),
  w('svend_press', 'Press Svend (con disco)', 'pecho', 0.35, ['implemento']),
  w('fondos_anillas', 'Fondos en anillas', 'pecho', BW(2.1, 1.25), ['corporal'], { bw: true }),
  w('flexiones_rodillas', 'Flexiones con rodillas apoyadas', 'pecho', BW(2.4, 0.65), ['corporal'], { bw: true }),
  w('flexiones_inclinadas', 'Flexiones con manos elevadas', 'pecho', BW(2.4, 0.7), ['corporal'], { bw: true }),
  w('flexiones_declinadas', 'Flexiones con pies elevados', 'pecho', BW(2.4, 1.2), ['corporal'], { bw: true }),
  w('flexiones_anillas', 'Flexiones en anillas', 'pecho', BW(2.4, 1.2), ['corporal'], { bw: true }),
  w('flexiones_arquero', 'Flexiones arquero', 'pecho', BW(2.4, 1.4), ['corporal'], { bw: true }),
  w('flexiones_palmada', 'Flexiones con palmada', 'pecho', BW(2.4, 1.3), ['corporal'], { bw: true }),
  w('flexiones_una_mano', 'Flexiones a una mano', 'pecho', BW(2.4, 2.2), ['corporal'], { bw: true }),
  w('flexiones_planche', 'Flexiones planche', 'pecho', BW(2.4, 2.0), ['corporal'], { bw: true }),

  // ── Espalda ──
  w('trap_bar', 'Peso muerto con barra hexagonal', 'espalda', 3.21, ['barra']),
  w('rack_pull', 'Rack pull', 'espalda', 3.8, ['barra']),
  w('peso_muerto_deficit', 'Peso muerto con déficit', 'espalda', 3.04, ['barra']),
  w('peso_muerto_jefferson', 'Peso muerto Jefferson', 'espalda', 2.6, ['barra'], { uni: false }),
  w('peso_muerto_axle', 'Peso muerto con barra gruesa (axle)', 'espalda', 2.3, ['barra']),
  w('remo_pendlay', 'Remo Pendlay', 'espalda', 1.76, ['barra']),
  w('remo_meadows', 'Remo Meadows (landmine)', 'espalda', 1.0, ['barra'], { uni: true }),
  w('jalon_unilateral', 'Jalón a un brazo', 'espalda', 0.9, ['polea'], { uni: true }),
  w('jalon_brazos_rectos', 'Jalón con brazos rectos', 'espalda', 0.9, ['polea']),
  w('pullover_maquina', 'Pull-over en máquina', 'espalda', 1.6, ['maquina']),
  w('extension_lumbar', 'Extensión lumbar en máquina', 'espalda', 2.0, ['maquina']),
  w('cuello_extension', 'Extensión de cuello con disco', 'espalda', 0.3, ['implemento']),
  w('power_clean', 'Cargada de potencia (power clean)', 'espalda', 1.72, ['barra']),
  w('hang_clean', 'Cargada colgante (hang clean)', 'espalda', 1.55, ['barra']),
  w('clean', 'Cargada completa (clean)', 'espalda', 1.9, ['barra']),
  w('clean_jerk', 'Cargada y envión (clean & jerk)', 'espalda', 1.89, ['barra']),
  w('yoke', 'Yoke (caminata con carga a la espalda)', 'espalda', 3.0, ['implemento'], { note: 'Poné el peso total del yoke. En "reps" poné los trayectos de unos 20 m.' }),
  w('piedra_atlas', 'Piedra Atlas a plataforma', 'espalda', 1.3, ['implemento']),
  w('saco_hombro', 'Saco de arena al hombro', 'espalda', 1.2, ['implemento']),
  w('dominadas_neutras', 'Dominadas agarre neutro', 'espalda', 2.1, ['corporal'], { bw: true }),
  w('dominadas_pecho', 'Dominadas al pecho', 'espalda', BW(2.1, 1.1), ['corporal'], { bw: true }),
  w('dominadas_arquero', 'Dominadas arquero', 'espalda', BW(2.1, 1.4), ['corporal'], { bw: true }),
  w('dominadas_typewriter', 'Dominadas typewriter', 'espalda', BW(2.1, 1.3), ['corporal'], { bw: true }),
  w('dominada_una_mano', 'Dominada a una mano', 'espalda', BW(2.1, 1.9), ['corporal'], { bw: true }),
  w('muscle_up', 'Muscle-up en barra', 'espalda', BW(2.1, 1.2), ['corporal'], { bw: true }),
  w('muscle_up_anillas', 'Muscle-up en anillas', 'espalda', BW(2.1, 1.4), ['corporal'], { bw: true }),
  w('remo_invertido', 'Remo invertido (australiano)', 'espalda', BW(2.1, 0.6), ['corporal'], { bw: true }),
  w('remo_invertido_elev', 'Remo invertido con pies elevados', 'espalda', BW(2.1, 0.8), ['corporal'], { bw: true }),
  w('remo_anillas', 'Remo en anillas', 'espalda', BW(2.1, 0.65), ['corporal'], { bw: true }),
  w('remo_una_mano_inv', 'Remo invertido a un brazo', 'espalda', BW(2.1, 1.0), ['corporal'], { bw: true }),
  hold('superman', 'Superman (aguante lumbar)', 'espalda', 10, 120),
  hold('front_lever_tuck', 'Front lever en tuck', 'espalda', 2, 30),
  hold('front_lever_adv', 'Front lever avanzado', 'espalda', 2, 22),
  hold('front_lever', 'Front lever completo', 'espalda', 1, 15),
  hold('back_lever_tuck', 'Back lever en tuck', 'espalda', 3, 40),
  hold('back_lever', 'Back lever completo', 'espalda', 2, 25),

  // ── Hombros ──
  w('push_press', 'Push press', 'hombros', 1.61, ['barra', 'mancuerna']),
  w('push_jerk', 'Push jerk', 'hombros', 1.7, ['barra']),
  w('split_jerk', 'Envión con tijera (split jerk)', 'hombros', 1.75, ['barra']),
  w('snatch', 'Arranque (snatch)', 'hombros', 1.59, ['barra']),
  w('power_snatch', 'Arranque de potencia (power snatch)', 'hombros', 1.3, ['barra']),
  w('press_landmine', 'Press landmine a un brazo', 'hombros', 1.43, ['barra'], { uni: true, note: 'Poné el peso total que tiene la barra (discos más la barra, unos 20 kg).' }),
  w('press_landmine_rodillas', 'Press landmine de rodillas', 'hombros', 1.35, ['barra'], { uni: true, note: 'Poné el peso total que tiene la barra (discos más la barra, unos 20 kg).' }),
  w('viking_press', 'Viking press', 'hombros', 1.3, ['barra']),
  w('press_z', 'Press Z (sentado en el suelo)', 'hombros', 1.0, ['barra']),
  w('press_kb', 'Press con kettlebell', 'hombros', 0.55, ['kettlebell'], { uni: true }),
  w('press_kb_invertido', 'Press kettlebell boca abajo (bottoms-up)', 'hombros', 0.4, ['kettlebell'], { uni: true }),
  w('levantamiento_turco', 'Levantamiento turco (Turkish get-up)', 'hombros', 0.55, ['kettlebell', 'mancuerna'], { uni: true }),
  w('press_tronco', 'Press de tronco (log press)', 'hombros', 1.4, ['implemento']),
  w('elevacion_y', 'Elevación en Y', 'hombros', 0.2, ['mancuerna', 'polea']),
  w('rotacion_externa', 'Rotación externa (manguito)', 'hombros', 0.2, ['polea', 'mancuerna'], { uni: true }),
  w('paseo_mesero', 'Paseo del mesero (brazo arriba)', 'hombros', 0.45, ['kettlebell', 'mancuerna'], { uni: true, note: PASEO1 }),
  w('pike_push', 'Flexiones pike', 'hombros', BW(2.4, 0.9), ['corporal'], { bw: true }),
  w('flexiones_hindu', 'Flexiones hindúes', 'hombros', 2.4, ['corporal'], { bw: true }),
  w('flexiones_pseudo_planche', 'Flexiones pseudo planche', 'hombros', BW(2.4, 1.5), ['corporal'], { bw: true }),
  w('hspu_pared', 'Flexiones en pino contra la pared', 'hombros', 1.9, ['corporal'], { bw: true }),
  w('hspu_libre', 'Flexiones en pino libres', 'hombros', 1.6, ['corporal'], { bw: true }),
  hold('parada_manos_pared', 'Parada de manos contra la pared', 'hombros', 10, 180),
  hold('parada_manos', 'Parada de manos libre', 'hombros', 3, 90),
  hold('planche_tuck', 'Planche en tuck', 'hombros', 2, 30),
  hold('planche_straddle', 'Planche abierta (straddle)', 'hombros', 1, 20),
  hold('planche', 'Planche completa', 'hombros', 1, 12),

  // ── Bíceps ──
  w('curl_zottman', 'Curl Zottman', 'biceps', 0.4, ['mancuerna']),
  w('curl_spider', 'Curl spider', 'biceps', 0.4, ['mancuerna', 'barra']),
  w('curl_arrastre', 'Curl de arrastre (drag curl)', 'biceps', 0.9, ['barra']),
  w('curl_polea_alta', 'Curl en polea alta (doble bíceps)', 'biceps', 0.55, ['polea']),
  w('curl_kb', 'Curl con kettlebell', 'biceps', 0.4, ['kettlebell']),

  // ── Tríceps ──
  w('press_jm', 'Press JM', 'triceps', 1.4, ['barra']),
  w('tate_press', 'Tate press', 'triceps', 0.35, ['mancuerna']),
  w('flexiones_diamante', 'Flexiones diamante', 'triceps', BW(2.4, 1.1), ['corporal'], { bw: true }),
  w('fondos_cajon', 'Fondos con pies apoyados en un cajón', 'triceps', BW(2.4, 0.85), ['corporal'], { bw: true }),
  w('extension_banda', 'Extensión de tríceps en el suelo (barra)', 'triceps', 0.9, ['barra']),

  // ── Antebrazos / agarre ──
  w('paseo_granjero', 'Paseo del granjero', 'antebrazos', 1.05, ['mancuerna', 'kettlebell', 'implemento'], { note: PASEO }),
  w('paseo_maletin', 'Paseo del maletín (un brazo)', 'antebrazos', 1.15, ['mancuerna', 'kettlebell'], { uni: true, note: PASEO1 }),
  w('extension_munecas', 'Extensión de muñecas', 'antebrazos', 0.5, ['barra', 'mancuerna']),
  w('rodillo_munecas', 'Rodillo de muñecas (wrist roller)', 'antebrazos', 0.2, ['implemento']),
  hold('colgarse', 'Colgarse de la barra (dead hang)', 'antebrazos', 10, 180),
  hold('colgarse_una_mano', 'Colgarse con una mano', 'antebrazos', 3, 60),
  hold('colgarse_toalla', 'Colgarse de una toalla', 'antebrazos', 5, 90),
  hold('pinza_discos', 'Pinza con discos (aguantar)', 'antebrazos', 5, 60),

  // ── Abdomen / core ──
  w('pallof', 'Press Pallof (antirrotación)', 'abdomen', 0.6, ['polea']),
  w('landmine_rotacion', 'Rotación landmine', 'abdomen', 0.9, ['barra']),
  w('giro_ruso', 'Giros rusos con disco o balón', 'abdomen', 0.35, ['implemento']),
  w('slam_balon', 'Golpes de balón medicinal (slam)', 'abdomen', 0.35, ['implemento']),
  w('torso_rotatorio', 'Torso rotatorio en máquina', 'abdomen', 1.3, ['maquina']),
  w('situp', 'Abdominales sit-up', 'abdomen', 2.4, ['corporal'], { bw: true }),
  w('v_ups', 'V-ups', 'abdomen', 2.1, ['corporal'], { bw: true }),
  w('crunch_inverso', 'Crunch inverso', 'abdomen', 2.5, ['corporal'], { bw: true }),
  w('elev_rodillas', 'Elevación de rodillas colgado', 'abdomen', BW(1.8, 0.7), ['corporal'], { bw: true }),
  w('toes_to_bar', 'Pies a la barra (toes to bar)', 'abdomen', BW(1.8, 1.2), ['corporal'], { bw: true }),
  w('dragon_flag', 'Dragon flag', 'abdomen', BW(1.8, 1.8), ['corporal'], { bw: true }),
  w('limpiaparabrisas', 'Limpiaparabrisas colgado', 'abdomen', BW(1.8, 1.5), ['corporal'], { bw: true }),
  hold('plancha', 'Plancha', 'abdomen', 15, 360),
  hold('plancha_lateral', 'Plancha lateral', 'abdomen', 10, 180),
  hold('hollow', 'Hollow hold', 'abdomen', 10, 120),
  hold('l_sit', 'L-sit', 'abdomen', 3, 60),
  hold('v_sit', 'V-sit', 'abdomen', 2, 40),
  hold('copenhague', 'Plancha Copenhague', 'abdomen', 5, 90),
  hold('bandera_humana', 'Bandera humana (human flag)', 'abdomen', 1, 25),

  // ── Cuádriceps ──
  w('zercher', 'Sentadilla Zercher', 'cuadriceps', 2.4, ['barra']),
  w('sentadilla_overhead', 'Sentadilla overhead', 'cuadriceps', 1.1, ['barra']),
  w('sentadilla_cajon', 'Sentadilla al cajón', 'cuadriceps', 2.5, ['barra']),
  w('sentadilla_seguridad', 'Sentadilla con barra de seguridad', 'cuadriceps', 2.5, ['barra']),
  w('sentadilla_cinturon', 'Sentadilla con cinturón (belt squat)', 'cuadriceps', 4.2, ['maquina']),
  w('thruster', 'Thruster', 'cuadriceps', 1.35, ['barra', 'mancuerna']),
  w('wall_ball', 'Wall ball (balón a la pared)', 'cuadriceps', 0.2, ['implemento'], { note: 'Poné los kg del balón. En "reps" poné las repeticiones de la serie.' }),
  w('step_up', 'Subida al cajón (step-up)', 'cuadriceps', 1.15, ['mancuerna', 'barra'], { uni: true }),
  w('zancada_atras', 'Zancada hacia atrás', 'cuadriceps', 1.15, ['mancuerna', 'barra'], { uni: true }),
  w('zancada_caminando', 'Zancada caminando', 'cuadriceps', 1.1, ['mancuerna', 'barra'], { uni: true }),
  w('zancada_lateral', 'Zancada lateral', 'cuadriceps', 1.0, ['mancuerna', 'barra'], { uni: true }),
  w('prensa_unilateral', 'Prensa a una pierna', 'cuadriceps', 3.0, ['maquina'], { uni: true }),
  w('camilla_unilateral', 'Camilla de cuádriceps a una pierna', 'cuadriceps', 1.4, ['maquina'], { uni: true }),
  w('empuje_trineo', 'Empuje de trineo', 'cuadriceps', 2.8, ['implemento'], { note: CARGA }),
  w('arrastre_trineo_atras', 'Arrastre de trineo hacia atrás', 'cuadriceps', 2.4, ['implemento'], { note: CARGA }),
  w('volteo_neumatico', 'Volteo de neumático', 'cuadriceps', 1.4, ['implemento'], { note: 'Poné el peso del neumático. En "reps" poné los volteos.' }),
  w('sentadilla_aire', 'Sentadilla con peso corporal', 'cuadriceps', 3.5, ['corporal'], { bw: true }),
  w('sentadilla_cosaca', 'Sentadilla cosaca', 'cuadriceps', BW(2.6, 1.0), ['corporal'], { bw: true }),
  w('sissy', 'Sissy squat', 'cuadriceps', 2.6, ['corporal'], { bw: true }),
  w('pistol', 'Pistol squat (sentadilla a una pierna)', 'cuadriceps', 2.1, ['corporal'], { bw: true }),
  w('shrimp', 'Shrimp squat', 'cuadriceps', 2.0, ['corporal'], { bw: true }),
  w('zancada_salto', 'Zancadas con salto', 'cuadriceps', BW(2.6, 1.1), ['corporal'], { bw: true }),
  hold('wall_sit', 'Sentadilla isométrica en la pared', 'cuadriceps', 15, 240),
  hold('sentadilla_isometrica', 'Sentadilla isométrica a 90° (sin apoyo)', 'cuadriceps', 15, 180),

  // ── Isquios ──
  w('rumano_una_pierna', 'Peso muerto rumano a una pierna', 'isquios', 1.1, ['mancuerna', 'kettlebell'], { uni: true }),
  w('piernas_rigidas', 'Peso muerto piernas rígidas', 'isquios', 2.4, ['barra', 'mancuerna']),
  w('curl_femoral_unilateral', 'Curl femoral a una pierna', 'isquios', 1.2, ['maquina'], { uni: true }),
  w('curl_femoral_parado', 'Curl femoral de pie', 'isquios', 1.2, ['polea', 'maquina'], { uni: true }),
  w('nordico', 'Curl nórdico', 'isquios', 1.7, ['corporal'], { bw: true }),
  w('nordico_asistido', 'Curl nórdico asistido', 'isquios', 2.2, ['corporal'], { bw: true }),
  w('ghr', 'Glute-ham raise', 'isquios', 2.0, ['corporal'], { bw: true }),
  w('curl_deslizadores', 'Curl de isquios con deslizadores', 'isquios', 2.6, ['corporal'], { bw: true }),
  w('puente_isquios', 'Puente de isquios (talones elevados)', 'isquios', 3.2, ['corporal'], { bw: true }),
  w('arrastre_trineo_arnes', 'Arrastre de trineo con arnés', 'isquios', 2.4, ['implemento'], { note: CARGA }),

  // ── Glúteos ──
  w('swing_kb', 'Swing con kettlebell', 'gluteos', 1.1, ['kettlebell']),
  w('puente_gluteos', 'Puente de glúteos', 'gluteos', 3.2, ['barra', 'mancuerna']),
  w('hip_thrust_unilateral', 'Hip thrust a una pierna', 'gluteos', 1.8, ['mancuerna', 'barra'], { uni: true }),
  w('pull_through', 'Tirón de cadera en polea (pull-through)', 'gluteos', 1.2, ['polea']),
  w('abduccion_polea', 'Abducción de cadera en polea', 'gluteos', 0.5, ['polea'], { uni: true }),
  w('hiperextension_inversa', 'Hiperextensión inversa', 'gluteos', 1.8, ['maquina']),
  w('puente_una_pierna', 'Puente de glúteos a una pierna', 'gluteos', 3.0, ['corporal'], { bw: true }),
  w('snatch_kb', 'Snatch con kettlebell', 'gluteos', 0.6, ['kettlebell'], { uni: true }),
  w('clean_kb', 'Clean con kettlebell', 'gluteos', 0.6, ['kettlebell'], { uni: true }),
  hold('puente_isometrico', 'Puente de glúteos isométrico', 'gluteos', 15, 180),

  // ── Gemelos ──
  w('gemelos_una_pierna', 'Gemelos a una pierna', 'gemelos', 2.6, ['corporal'], { bw: true }),
  w('gemelos_burro', 'Gemelos burro (donkey)', 'gemelos', 2.4, ['maquina', 'barra']),
  w('gemelos_smith', 'Gemelos en Smith', 'gemelos', 2.6, ['maquina'], { note: SMITH }),
  w('tibial', 'Elevación de tibial', 'gemelos', 3.0, ['corporal'], { bw: true }),

  // ── Tests de rendimiento (no son de un músculo) ──
  test('salto_triple', 'Triple salto horizontal', 'salto', 'cm', 400, 900, 'Distancia de 3 saltos seguidos (cm)'),
  test('salto_una_pierna', 'Salto horizontal a una pierna', 'salto', 'cm', 100, 260, 'Distancia con una pierna (cm)'),
  test('salto_profundidad', 'Salto en profundidad (drop jump)', 'salto', 'cm', 20, 70, 'Altura del salto después de caer de un cajón (cm)'),
  test('saltos_cajon_30', 'Saltos al cajón seguidos', 'salto', 'reps', 8, 28, 'Saltos al cajón en 30 s'),
  test('lanz_balon_pecho', 'Lanzamiento de balón de 3 kg (pecho)', 'salto', 'cm', 400, 1000, 'Distancia (cm)'),
  test('lanz_balon_cabeza', 'Lanzamiento de balón de 3 kg hacia atrás', 'salto', 'cm', 600, 1500, 'Distancia (cm)'),
  test('lanz_balon_rotacional', 'Lanzamiento de balón de 3 kg rotacional', 'salto', 'cm', 400, 1100, 'Distancia (cm)'),
  test('sprint_20', 'Sprint 20 m', 'velocidad', 's', 4.2, 2.8, 'Tiempo (s)'),
  test('sprint_40', 'Sprint 40 m', 'velocidad', 's', 7.2, 4.9, 'Tiempo (s)'),
  test('sprint_100', 'Sprint 100 m', 'velocidad', 's', 18, 10.8, 'Tiempo (s)'),
  test('illinois', 'Test de Illinois', 'agilidad', 's', 20, 14.5, 'Tiempo (s)'),
  test('zigzag_conos', 'Zigzag entre conos', 'agilidad', 's', 12, 6.5, 'Tiempo del circuito (s)'),
  test('shuttle_20', 'Shuttle de 20 m (ida y vuelta)', 'agilidad', 's', 7.5, 4.6, 'Tiempo de 2 × 10 m (s)'),
  test('mountain_climbers', 'Mountain climbers', 'resistencia', 'reps', 20, 90, 'Repeticiones en 30 s'),
  test('cuerdas_batalla', 'Cuerdas de batalla', 'resistencia', 'reps', 40, 160, 'Ondas en 30 s'),
  test('remo_500', 'Remo en ergómetro 500 m', 'resistencia', 's', 150, 85, 'Tiempo de 500 m (s)'),
  test('cooper', 'Test de Cooper (12 minutos)', 'resistencia', 'm', 1600, 3300, 'Metros recorridos en 12 min'),
  test('beep_test', 'Test de ida y vuelta (beep test)', 'resistencia', 'reps', 30, 140, 'Tramos de 20 m completados'),
];

const groupIdx = (e: Exercise) => (e.group ? GROUPS.findIndex((g) => g.id === e.group) : 99);
/** Lista completa: primero por músculo (en el orden de siempre) y al final los tests de rendimiento. */
export const EXERCISES: Exercise[] = [...BASE, ...EXTRA]
  .map((e, i) => ({ e, i }))
  .sort((a, b) => groupIdx(a.e) - groupIdx(b.e) || a.i - b.i)
  .map((x) => x.e);

export const byId = (id: string) => EXERCISES.find((e) => e.id === id)!;
export const weightExercises = EXERCISES.filter((e): e is WeightEx => e.kind === 'weight');
export const plyoExercises = EXERCISES.filter((e): e is PlyoEx => e.kind === 'plyo');
