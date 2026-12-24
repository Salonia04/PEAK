import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { StreakWidget } from './StreakWidget';
import { widgetDataOf } from '../lib/widgetData';

/** Lee lo guardado del perfil que está abierto (la app no tiene que estar corriendo). */
export async function loadWidgetData() {
  try {
    const acc = JSON.parse((await AsyncStorage.getItem('peak-accounts')) ?? 'null')?.state;
    const id: string | null = acc?.activeId ?? acc?.accounts?.[0]?.id ?? null;
    const avatar = (await AsyncStorage.getItem('peak-widget-avatar')) ?? undefined;
    if (!id) return { ...widgetDataOf({}), avatar };
    const raw = await AsyncStorage.getItem(id === 'default' ? 'peak-store-v2' : `peak-store-v2::${id}`);
    return { ...widgetDataOf(raw ? JSON.parse(raw).state ?? {} : {}), avatar };
  } catch {
    return widgetDataOf({});
  }
}

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetInfo.widgetName !== 'Racha') return;
  if (props.widgetAction === 'WIDGET_DELETED') return;
  props.renderWidget(<StreakWidget {...await loadWidgetData()} />);
}
