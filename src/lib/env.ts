import { Platform, TurboModuleRegistry } from 'react-native';

/** ¿Existe el módulo nativo del ícono dinámico? (no existe en Expo Go ni en web) */
export function hasIconModule(): boolean {
  if (Platform.OS !== 'android') return false;
  try { return !!(globalThis as any).expo?.modules?.ExpoDynamicAppIcon; } catch { return false; }
}
/** ¿Existe el módulo nativo del widget? (no existe en Expo Go ni en web) */
export function hasWidgetModule(): boolean {
  if (Platform.OS !== 'android') return false;
  try { return !!TurboModuleRegistry.get('AndroidWidget'); } catch { return false; }
}
