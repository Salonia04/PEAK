import { Food, foodById, MealSlot, SLOTS } from '../data/foods';
import { Sex } from './ranking';

export type Goal = 'perder' | 'mantener' | 'ganar';
export type Activity = 'sedentario' | 'ligero' | 'moderado' | 'alto';
export type Entry = { foodId: string; qty: number };
export type DayLog = Record<MealSlot, Entry[]>;
export const emptyDay = (): DayLog => ({ desayuno: [], almuerzo: [], merienda: [], cena: [] });

export const GOALS: { id: Goal; name: string; adj: number }[] = [
  { id: 'perder', name: 'Definir', adj: -0.2 },
  { id: 'mantener', name: 'Mantener', adj: 0 },
  { id: 'ganar', name: 'Ganar músculo', adj: 0.12 },
];
export const ACTIVITIES: { id: Activity; name: string; f: number }[] = [
  { id: 'sedentario', name: 'Poco activo', f: 1.2 },
  { id: 'ligero', name: '1-3 días/sem', f: 1.375 },
  { id: 'moderado', name: '3-5 días/sem', f: 1.55 },
  { id: 'alto', name: '6-7 días/sem', f: 1.725 },
];

type P = { sex: Sex; age: number; height: number; weight: number; goal: Goal; activity: Activity };

/** Metabolismo basal (Mifflin-St Jeor) */
export const bmr = (p: P) => 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'M' ? 5 : p.sex === 'F' ? -161 : -78);
/** Gasto base del día sin entrenar (basal + vida diaria) */
export const baseBurn = (p: P) => bmr(p) * 1.3;
export const tdee = (p: P) => bmr(p) * (ACTIVITIES.find((a) => a.id === p.activity)?.f ?? 1.4);

export function targets(p: P) {
  const adj = GOALS.find((g) => g.id === p.goal)?.adj ?? 0;
  const kcal = Math.round((tdee(p) * (1 + adj)) / 10) * 10;
  const protein = Math.round(p.weight * (p.goal === 'perder' ? 2.2 : p.goal === 'ganar' ? 1.9 : 1.8));
  const fat = Math.round(Math.max(p.weight * 0.8, (kcal * 0.25) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs };
}
/** meta fija de agua: 2 litros por día */
export const WATER_GOAL = 2000;
export const waterTarget = (_p?: P, _trained?: boolean) => WATER_GOAL;

export function totals(day: DayLog | undefined, extraMl = 0) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, ml: extraMl, alcohol: 0, bySlot: {} as Record<MealSlot, number> };
  for (const s of SLOTS) {
    t.bySlot[s.id] = 0;
    for (const e of day?.[s.id] ?? []) {
      const f: Food = foodById(e.foodId);
      if (!f) continue;
      t.kcal += f.kcal * e.qty; t.p += f.p * e.qty; t.c += f.c * e.qty; t.f += f.f * e.qty;
      if (f.hyd) t.ml += (f.ml ?? 0) * e.qty;
      if (f.kind === 'bebida' && !f.hyd && (f.id === 'cerveza' || f.id === 'vino' || f.id === 'fernet')) t.alcohol += e.qty;
      t.bySlot[s.id] += f.kcal * e.qty;
    }
  }
  return t;
}

/** Cuánto del día se espera que aporte cada comida (para evaluar el ritmo mientras el día no terminó). */
export const SLOT_SHARE: Record<MealSlot, number> = { desayuno: 0.22, almuerzo: 0.33, merienda: 0.17, cena: 0.28 };
export const loggedSlots = (day: DayLog | undefined) => SLOTS.filter((s) => (day?.[s.id] ?? []).length > 0).map((s) => s.id);

/** kcal gastadas en un entrenamiento (MET * peso * horas) */
export const workoutKcal = (mode: 'musculacion' | 'pliometria' | 'mixto', weight: number, minutes: number) =>
  Math.round((mode === 'pliometria' ? 8 : mode === 'mixto' ? 6 : 5) * weight * (Math.max(10, minutes) / 60));

export type Insight = { tone: 'good' | 'warn' | 'info'; title: string; text: string };

export type Analysis = {
  mode: 'empty' | 'partial' | 'final';
  slots: MealSlot[];
  tg: ReturnType<typeof targets>;
  t: ReturnType<typeof totals>;
  burn: number; balance: number; water: number;
  score: number | null; // solo cuando el día está completo (las 4 comidas)
  pace: number | null; // 0-100: qué tan bien venís con lo cargado hasta ahora
  ins: Insight[];
};

const mealName = (id: MealSlot) => SLOTS.find((s) => s.id === id)!.name.toLowerCase();

/**
 * Análisis del día. Mientras no estén las 4 comidas, es un análisis PARCIAL: evalúa solo lo cargado (cada comida contra lo que se espera de ella)
 * y te dice qué te queda para las comidas que faltan. Con las 4 comidas, se da el análisis FINAL con puntaje.
 */
export function analyze(p: P, day: DayLog | undefined, burned: number, trained: boolean, extraMl = 0, hour = 23, isToday = false): Analysis {
  const tg = targets(p);
  const t = totals(day, extraMl);
  const slots = loggedSlots(day);
  const burn = baseBurn(p) + burned;
  const balance = t.kcal - burn;
  const water = waterTarget(p, trained);
  const base = { tg, t, burn, balance, water, slots };
  if (!slots.length) {
    const ins: Insight[] = [{ tone: 'info', title: 'Todavía no cargaste comidas', text: 'Anotá tu desayuno (o lo que hayas comido) y te voy dando feedback comida por comida.' }];
    if (extraMl > 0) ins.push(waterInsight(t.ml, water, hour, isToday, false));
    return { ...base, mode: 'empty', score: null, pace: null, ins };
  }

  const missing = SLOTS.map((s) => s.id).filter((id) => !slots.includes(id));
  const complete = missing.length === 0;

  if (!complete) {
    // --- Parcial: ritmo según lo que ya cargaste ---
    const frac = slots.reduce((a, id) => a + SLOT_SHARE[id], 0);
    const expK = tg.kcal * frac, expP = tg.protein * frac;
    const kcalPace = t.kcal / expK, protPace = t.p / expP;
    const pace = Math.round(Math.max(0, 100 - Math.abs(1 - kcalPace) * 110) * 0.55 + Math.min(1, protPace) * 100 * 0.45);
    const ins: Insight[] = [];
    for (const id of slots) {
      const items = day![id];
      const k = items.reduce((a, e) => a + foodById(e.foodId).kcal * e.qty, 0);
      const pr = items.reduce((a, e) => a + foodById(e.foodId).p * e.qty, 0);
      const expMealK = tg.kcal * SLOT_SHARE[id], expMealP = tg.protein * SLOT_SHARE[id];
      const kr = k / expMealK, prr = pr / expMealP;
      const nm = mealName(id);
      const cap = nm[0].toUpperCase() + nm.slice(1);
      if (kr < 0.55) ins.push({ tone: 'info', title: `${cap} liviano`, text: `${fmt0(k)} kcal y ${fmt0(pr)} g de proteína. ${prr < 0.7 ? 'Sumá una fuente de proteína (huevo, yogur, queso, pollo) para que rinda más.' : 'Está bien si después reforzás las otras comidas.'}` });
      else if (kr > 1.35) ins.push({ tone: 'warn', title: `${cap} muy contundente`, text: `${fmt0(k)} kcal: es bastante más de lo que suele corresponder a esta comida (≈${fmt0(expMealK)}). Equilibrá en las siguientes.` });
      else if (prr >= 0.8) ins.push({ tone: 'good', title: `Buen ${nm}`, text: `${fmt0(k)} kcal y ${fmt0(pr)} g de proteína: bien armado y con buen aporte para tu objetivo.` });
      else ins.push({ tone: 'info', title: `${cap} correcto, falta proteína`, text: `${fmt0(k)} kcal bien, pero solo ${fmt0(pr)} g de proteína (ideal ≈${fmt0(expMealP)} g). Agregale huevo, yogur, queso o carne.` });
    }
    const leftK = Math.max(0, tg.kcal + burned - t.kcal), leftP = Math.max(0, tg.protein - t.p);
    const names = missing.map(mealName).join(', ');
    ins.push({ tone: 'info', title: `Te quedan ${fmt0(leftK)} kcal para el resto del día`, text: `Para ${names}: ${leftP > 0 ? `y todavía faltan ≈${fmt0(leftP)} g de proteína (≈${fmt0(leftP / missing.length)} g por comida).` : 'la proteína ya está cubierta.'}` });
    ins.push(waterInsight(t.ml, water, hour, isToday, false));
    if (trained) ins.push({ tone: 'info', title: 'Entrenaste hoy', text: 'Sumá carbohidrato + proteína dentro de las 2 horas post entreno para recuperar mejor.' });
    return { ...base, mode: 'partial', score: null, pace, ins };
  }

  // --- Final: día completo ---
  const kcalDev = Math.abs(t.kcal - tg.kcal) / tg.kcal;
  const kcalScore = Math.max(0, 100 - Math.max(0, kcalDev - 0.08) * 250);
  const protScore = Math.min(1, t.p / tg.protein) * 100;
  const waterScore = Math.min(1, t.ml / water) * 100;
  const score = Math.round(kcalScore * 0.45 + protScore * 0.35 + waterScore * 0.2);
  const ins: Insight[] = [];
  const remaining = tg.kcal - t.kcal + burned;
  if (kcalDev <= 0.08) ins.push({ tone: 'good', title: 'Calorías en el objetivo', text: 'Estás muy cerca de tu meta diaria. Así se sostiene el progreso.' });
  else if (t.kcal > tg.kcal) ins.push({ tone: 'warn', title: `Te pasaste ${Math.round(t.kcal - tg.kcal)} kcal`, text: p.goal === 'ganar' ? 'Un poco de superávit está bien, pero cuidá no pasarte mucho.' : 'Mañana equilibrá con porciones un poco más chicas y más verduras.' });
  else ins.push({ tone: 'info', title: `Te faltan ${Math.round(remaining)} kcal`, text: p.goal === 'perder' ? 'Si apuntás a definir, es un déficit razonable si no pasa de la meta.' : 'Sumá una colación con proteína y carbohidrato para llegar a tu objetivo.' });
  if (t.p >= tg.protein * 0.95) ins.push({ tone: 'good', title: 'Proteína completa', text: `Llegaste a ${Math.round(t.p)} g (${(t.p / p.weight).toFixed(1)} g/kg). Ideal para recuperar músculo.` });
  else ins.push({ tone: 'warn', title: 'Proteína baja', text: `Llevás ${Math.round(t.p)} de ${tg.protein} g. Probá sumar pollo, huevos, atún, yogur o un batido de whey.` });
  ins.push(waterInsight(t.ml, water, hour, isToday, true));
  const sugarDrinks = (day ? SLOTS.flatMap((s) => day[s.id]) : []).filter((e) => ['gaseosa', 'jugo_naranja', 'fernet'].includes(e.foodId));
  if (sugarDrinks.length) ins.push({ tone: 'warn', title: 'Bebidas azucaradas', text: 'Aportan calorías líquidas que no sacian. Cambiá alguna por agua, soda o gaseosa cero.' });
  if (t.alcohol > 0) ins.push({ tone: 'warn', title: 'Alcohol registrado', text: 'El alcohol frena la síntesis proteica y empeora el descanso. Mejor moderarlo.' });
  const fatPct = (t.f * 9) / Math.max(1, t.kcal);
  if (fatPct > 0.4) ins.push({ tone: 'warn', title: 'Grasas altas', text: 'Más del 40% de tus calorías vienen de grasas. Elegí cocciones al horno o a la plancha.' });
  if (trained) ins.push({ tone: 'info', title: 'Entrenaste hoy', text: 'Sumá carbohidrato + proteína dentro de las 2 horas post entreno para recuperar mejor.' });
  return { ...base, mode: 'final', score, pace: score, ins };
}

const fmt0 = (n: number) => String(Math.round(n));

/** Hidratación: durante el día se mide contra el ritmo esperable según la hora; al cerrar el día, contra la meta completa. */
function waterInsight(ml: number, water: number, hour: number, isToday: boolean, final: boolean): Insight {
  if (final || !isToday) {
    if (ml >= water * 0.9) return { tone: 'good', title: 'Hidratación al día', text: `${fmt0(ml)} de ${water} ml: el agua mejora fuerza, rendimiento y recuperación.` };
    return { tone: 'warn', title: 'Tomá más líquidos', text: `Llevás ${fmt0(ml)} de ${water} ml. Anotá el agua que tomás entre comidas y durante el entreno con los botones de arriba.` };
  }
  const expected = water * Math.min(1, Math.max(0, (hour - 7) / 15));
  if (ml >= water * 0.9) return { tone: 'good', title: 'Hidratación cumplida', text: `${fmt0(ml)} ml: ya llegaste a tu meta de hoy.` };
  if (ml >= expected * 0.8) return { tone: 'good', title: 'Vas bien con el agua', text: `${fmt0(ml)} de ${water} ml. Seguí repartiéndola a lo largo del día.` };
  return { tone: 'warn', title: 'Vas atrasado con el agua', text: `${fmt0(ml)} de ${water} ml. A esta hora lo ideal sería ≈${fmt0(expected)} ml: tomá un vaso ahora.` };
}

