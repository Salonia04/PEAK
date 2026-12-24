import { useMemo } from 'react';
import { actsOf, useStore } from '../store';
import { ROUTINES } from '../data/routines';
import { adaptAll, baseRoutines, sportDaysOf, suggestToday } from './smart';
import { dayKey } from './ranking';

/** Rutinas ajustadas a lo que hacés + qué toca hoy. Todo se calcula de tu historial, no se guarda aparte. */
export function useSmart() {
  const plan = useStore((s) => s.plan);
  const workouts = useStore((s) => s.workouts);
  const activities = useStore((s) => s.activities);
  const manual = useStore((s) => s.sportDays);
  const weekActs = useStore((s) => s.weekActs);
  const today = dayKey();
  return useMemo(() => {
    const base = baseRoutines(plan);
    const solo = plan?.coach === false;
    const { routines, infos } = solo ? { routines: base, infos: {} as ReturnType<typeof adaptAll>['infos'] } : adaptAll(base, workouts);
    const sportDays = sportDaysOf(manual, activities);
    const acts = actsOf({ weekActs, sportDays: manual });
    for (const d of sportDays) if (!acts[d]) acts[d] = 'futbol';
    const todaySug = suggestToday({ routines, workouts, activities, sportDays, acts });
    const others = plan?.routines.length ? adaptAll(ROUTINES, workouts).routines : [];
    return { routines, infos, sportDays, acts, today: todaySug, others, detected: sportDays.filter((d) => !manual.includes(d)) };
  }, [plan, workouts, activities, manual, weekActs, today]);
}
