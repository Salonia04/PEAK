import { Platform } from 'react-native';
import React, { useEffect } from 'react';
import { useStore } from '../store';
import { useDerived } from './derived';
import { widgetDataOf } from './widgetData';
import { hasIconModule, hasWidgetModule } from './env';

/**
 * Cosas que solo existen en la app instalada (APK), no en Expo Go ni en la web:
 *  - el widget de racha en la pantalla de inicio
 *  - el ícono de la app según tu rango
 * Todo va dentro de try/catch: si el módulo nativo no está, simplemente no pasa nada.
 */
const RANK_ICONS = ['hierro', 'bronce', 'plata', 'oro', 'platino', 'diamante', 'maestro', 'leyenda'];

async function updateWidget() {
  if (!hasWidgetModule()) return;
  try {
    const { requestWidgetUpdate } = require('react-native-android-widget');
    const { StreakWidget } = require('../widget/StreakWidget');
    const st = useStore.getState();
    // el avatar se guarda ya dibujado: así el widget lo muestra aunque la app esté cerrada
    const avatar = require('../widget/avatarSvg').avatarSvg(st.profile.avatar) as string;
    try { await require('@react-native-async-storage/async-storage').default.setItem('peak-widget-avatar', avatar); } catch { /* nada */ }
    const data = { ...widgetDataOf(st), avatar };
    await requestWidgetUpdate({ widgetName: 'Racha', renderWidget: () => React.createElement(StreakWidget, data), widgetNotFound: () => undefined });
  } catch { /* sin módulo nativo */ }
}

let lastIcon: string | null = null;
function updateIcon(overall: number, idx: number) {
  if (overall <= 0 || !hasIconModule()) return;
  const name = RANK_ICONS[Math.max(0, Math.min(RANK_ICONS.length - 1, idx))];
  if (name === lastIcon) return;
  try {
    const m = require('expo-dynamic-app-icon');
    if (m.getAppIcon() === name.toUpperCase() || m.getAppIcon() === name) { lastIcon = name; return; }
    if (m.setAppIcon(name)) lastIcon = name;
  } catch { /* sin módulo nativo */ }
}

export function useNativeSync() {
  const d = useDerived();
  const workouts = useStore((s) => s.workouts);
  const activities = useStore((s) => s.activities);
  const closed = useStore((s) => s.closedDays);
  const plan = useStore((s) => s.plan);
  const name = useStore((s) => s.profile.name);
  const avatarCfg = useStore((s) => s.profile.avatar);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    updateWidget();
  }, [d.streak.current, d.streak.trainedToday, d.rank.idx, workouts.length, activities.length, closed, plan, name, avatarCfg]);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    updateIcon(d.overall, d.rank.idx);
  }, [d.rank.idx, d.overall > 0]);
}
