import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useStore } from '../store';

/** Pide permiso de ubicación (solo mientras la app está abierta). */
export async function askGps(): Promise<'on' | 'off' | 'denied'> {
  try {
    const cur = await Location.getForegroundPermissionsAsync();
    const st = cur.granted ? cur : await Location.requestForegroundPermissionsAsync();
    if (!st.granted) return 'denied';
    const enabled = await Location.hasServicesEnabledAsync();
    return enabled ? 'on' : 'off';
  } catch {
    return 'off';
  }
}

/** Escucha el GPS mientras hay una actividad en curso (no en pausa) y mantiene la pantalla prendida. */
export function useRunGps() {
  const active = useStore((s) => !!s.run && !!s.run.runningSince && s.run.gps === 'on');
  const [fg, setFg] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') setFg((n) => n + 1); });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!active) return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    activateKeepAwakeAsync('peak-run').catch(() => undefined);
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 2 },
      (loc) => useStore.getState().addRunPoint({ lat: loc.coords.latitude, lng: loc.coords.longitude, ts: loc.timestamp, acc: loc.coords.accuracy ?? 99 }),
    ).then((s) => { if (cancelled) s.remove(); else sub = s; }).catch(() => useStore.getState().setRunGps('off'));
    return () => { cancelled = true; sub?.remove(); try { deactivateKeepAwake('peak-run'); } catch { /* nada */ } };
  }, [active, fg]);
}
