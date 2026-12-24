export type RoutineItem = { exId: string; sets: number; target: string; eq?: import('./exercises').Equip; uni?: boolean; kg?: number; kgAt?: number };
export type RoutineBlock = { title: string; items: RoutineItem[] };
export type Routine = { id: string; day: number; short: string; name: string; emoji: string; color: string; blocks: RoutineBlock[] };

// day: 0 = domingo … 6 = sábado
export const ROUTINES: Routine[] = [
  {
    id: 'martes', day: 2, short: 'Mar', name: 'Push + Potencia', emoji: '🟥', color: '#FF5C6C',
    blocks: [
      { title: 'Potencia fútbol (fresco, antes de pesas)', items: [
        { exId: 'box_jump', sets: 4, target: '4 × 4' },
        { exId: 'skater', sets: 3, target: '3 × 5 por lado' },
        { exId: 'sprint_15', sets: 4, target: '4 × 10–15 m' },
      ] },
      { title: 'Pecho', items: [
        { exId: 'press_banca', sets: 4, target: '4 × 5–7' },
        { exId: 'press_inclinado', sets: 3, target: '3 × 8–10', eq: 'mancuerna' },
        { exId: 'aperturas', sets: 3, target: '3 × 12–15', eq: 'polea' },
      ] },
      { title: 'Hombro', items: [
        { exId: 'press_militar', sets: 3, target: '3 × 6–8' },
        { exId: 'elev_laterales', sets: 4, target: '4 × 12–15' },
      ] },
      { title: 'Tríceps', items: [
        { exId: 'fondos_triceps', sets: 3, target: '3 × 6–10' },
        { exId: 'ext_diagonal', sets: 3, target: '3 × 10–15' },
      ] },
    ],
  },
  {
    id: 'miercoles', day: 3, short: 'Mié', name: 'Pierna + Abdominales', emoji: '🟩', color: '#2EE6A6',
    blocks: [
      { title: 'Core', items: [
        { exId: 'crunch_polea', sets: 3, target: '3 × 12–15', eq: 'maquina' },
        { exId: 'elev_piernas', sets: 3, target: '3 × 10–15' },
      ] },
      { title: 'Pierna', items: [
        { exId: 'sentadilla', sets: 4, target: '4 × 5–8' },
        { exId: 'rumano', sets: 3, target: '3 × 8–10' },
        { exId: 'prensa', sets: 3, target: '3 × 10–12' },
        { exId: 'curl_femoral', sets: 3, target: '3 × 10–12' },
        { exId: 'ext_cuadriceps', sets: 3, target: '3 × 12–15' },
        { exId: 'gemelos_parado', sets: 4, target: '4 × 12–20' },
        { exId: 'aductores', sets: 3, target: '2–3 × 12–15' },
      ] },
    ],
  },
  {
    id: 'jueves', day: 4, short: 'Jue', name: 'Pull', emoji: '🟦', color: '#3D9BFF',
    blocks: [
      { title: 'Espalda', items: [
        { exId: 'dominadas', sets: 3, target: '3 × Máx' },
        { exId: 'remo_t', sets: 4, target: '4 × 6–8' },
        { exId: 'jalon', sets: 4, target: '4 × 8–10' },
        { exId: 'remo_polea', sets: 3, target: '3 × 10–12' },
        { exId: 'pullover_polea', sets: 3, target: '3 × 12–15' },
      ] },
      { title: 'Hombro posterior', items: [
        { exId: 'face_pull', sets: 3, target: '3 × 12–15' },
      ] },
      { title: 'Bíceps', items: [
        { exId: 'curl_barra', sets: 3, target: '3 × 6–8' },
        { exId: 'curl_bayesian', sets: 3, target: '3 × 10–12' },
        { exId: 'curl_martillo', sets: 3, target: '2–3 × 12–15' },
      ] },
    ],
  },
  {
    id: 'viernes', day: 5, short: 'Vie', name: 'Torso + Potencia + Core', emoji: '🟨', color: '#FFC857',
    blocks: [
      { title: 'Potencia fútbol (menos carga neural)', items: [
        { exId: 'salto_largo', sets: 3, target: '3 × 4' },
        { exId: 'cambio_dir', sets: 4, target: '4 rondas' },
        { exId: 'skipping', sets: 3, target: '3 × 20 s' },
      ] },
      { title: 'Pecho', items: [{ exId: 'press_inclinado', sets: 3, target: '3 × 6–8' }] },
      { title: 'Espalda', items: [
        { exId: 'jalon', sets: 3, target: '3 × 8–10' },
        { exId: 'remo_maquina', sets: 3, target: '3 × 10–12' },
      ] },
      { title: 'Hombro', items: [
        { exId: 'elev_laterales', sets: 4, target: '4 × 12–15' },
        { exId: 'face_pull', sets: 3, target: '3 × 15–20' },
      ] },
      { title: 'Brazos (superserie)', items: [
        { exId: 'press_frances', sets: 3, target: '3 × 8–10 · rompecráneos' },
        { exId: 'curl_barra', sets: 3, target: '3 × 8–10 · superserie' },
        { exId: 'patada_triceps', sets: 3, target: '3 × 8–10 · patada en polea', eq: 'polea' },
        { exId: 'curl_bayesian', sets: 3, target: '3 × 8–10 · superserie' },
      ] },
    ],
  },
];
export const routineItems = (r: Routine) => r.blocks.flatMap((b) => b.items);
