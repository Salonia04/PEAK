// El avatar te habla: frases según tu racha, la hora y lo que ya hiciste hoy.
export type Mood = 'hype' | 'proud' | 'calm' | 'warn' | 'sad';
export type BuddyCtx = {
  name: string;
  streak: number;
  trainedToday: boolean;
  freeToday: boolean;
  closedToday?: boolean;
  hour: number;
  peak: boolean;
  daysSinceLast: number | null; // null = todavía no entrenó nunca
};

const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
const pick = <T,>(arr: T[], seed: string) => arr[hash(seed) % arr.length];

export function buddySays(c: BuddyCtx, dayKey: string): { text: string; mood: Mood } {
  const n = c.name || 'campeón';
  const s = c.streak;
  const seed = dayKey + (c.trainedToday ? 't' : 'n') + (c.hour >= 18 ? 'n' : c.hour >= 12 ? 'm' : 'a');
  if (c.daysSinceLast === null) {
    return { mood: 'hype', text: pick([
      `¡Hola ${n}! Empecemos el camino a tu peak. Tu primer entreno es tu primer día de racha.`,
      `${n}, hoy arranca todo. Un entreno y ya tenés racha.`,
    ], seed) };
  }
  if (c.trainedToday) {
    if (c.peak) return { mood: 'proud', text: `¡Estás en tu PEAK, ${n}! Seguí así, no aflojes.` };
    return { mood: 'proud', text: pick([
      `¡Listo por hoy! Tu racha: ${s} ${s === 1 ? 'día' : 'días'} 🔥`,
      `Hoy sumaste, ${n}. Mañana seguimos subiendo al peak.`,
      `Cumpliste. Comé bien y descansá, que el músculo crece mientras dormís.`,
      s >= 7 ? `${s} días seguidos. Así se llega al peak.` : `Un día más en la racha. ¡Eso es constancia!`,
    ], seed) };
  }
  if (c.daysSinceLast >= 3 && s === 0) {
    return { mood: 'sad', text: pick([
      `Te extrañé, ${n}. Volvamos hoy con algo cortito y retomamos la racha.`,
      `Hace ${c.daysSinceLast} días que no entrenamos. Hoy es un buen día para volver.`,
    ], seed) };
  }
  if (c.closedToday) {
    return { mood: 'calm', text: pick([
      `Hoy el gym está cerrado, ${n}. Tu racha está a salvo. Si querés, hacé algo en casa.`,
      `Gimnasio cerrado = día de descanso sin culpa. Tu racha de ${s} ${s === 1 ? 'día' : 'días'} sigue viva.`,
    ], seed) };
  }
  if (c.freeToday) {
    return { mood: 'calm', text: pick([
      `Hoy es día libre. Descansar también te lleva al peak.`,
      `Día de descanso, ${n}. Recuperá y mañana a romperla.`,
      `Hoy no corta tu racha. Si tenés ganas, entrená igual y suma.`,
    ], seed) };
  }
  if (c.hour >= 18) {
    if (s >= 2) return { mood: 'warn', text: pick([
      `¡Tu racha de ${s} días está en juego! Entrená antes de que termine el día.`,
      `${n}, no cortes la racha de ${s} días. 20 minutos alcanzan.`,
    ], seed) };
    return { mood: 'warn', text: `Todavía hay tiempo, ${n}: 20 minutos hoy y arrancás tu racha.` };
  }
  if (c.hour >= 12) {
    return { mood: 'hype', text: pick([
      `¡Tenés que llegar a tu peak! Todavía estás a tiempo de entrenar hoy.`,
      `${n}, la tarde es tuya. ¡A entrenar!`,
    ], seed) };
  }
  return { mood: 'hype', text: pick([
    `¡Buen día, ${n}! Tenés que llegar a tu peak. Hoy toca entrenar.`,
    `Arrancá el día con un entreno y la racha sigue viva.`,
    `¡Vamos ${n}! Cada entrenamiento te acerca a tu peak.`,
  ], seed) };
}

/** Frases para las notificaciones (la hora principal y el aviso "racha en juego"). */
export function reminderText(name: string, kind: 'main' | 'last', i: number, streak: number) {
  const n = name || 'campeón';
  if (kind === 'main') {
    const L = [
      `¡${n}, tenés que llegar a tu peak! Hoy toca entrenar 💪`,
      `Hora de entrenar, ${n}. Tu peak te está esperando.`,
      `¿Entrenamos hoy? Un día más en la racha 🔥`,
      `${n}, tu yo del futuro te lo va a agradecer. ¡A entrenar!`,
      `Cada entreno cuenta. ¡Vamos a por el peak!`,
    ];
    return { title: 'PEAK', body: L[i % L.length] };
  }
  const L = streak >= 2
    ? [`¡Tu racha de ${streak} días está en juego! Todavía llegás.`, `${n}, no cortes la racha. 20 minutos alcanzan 🔥`]
    : [`No cortes la racha, ${n}. 20 minutos alcanzan 🔥`, `Última llamada: todavía llegás a entrenar hoy.`];
  return { title: 'PEAK · Racha en juego', body: L[i % L.length] };
}
