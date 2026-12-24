import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { logout, useAcc } from './accounts';
import { setActiveKey, useStore, initialSnapshot } from '../store';

/** Copia de seguridad: todo lo de PEAK que está guardado en el celular (todos los perfiles, entrenamientos, medallas, gymbros). */
export const BACKUP_VERSION = 1;

export async function buildBackup(): Promise<string> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('peak-'));
  const pairs = await AsyncStorage.multiGet(keys);
  const data: Record<string, string> = {};
  for (const [k, v] of pairs) if (v != null) data[k] = v;
  return JSON.stringify({ app: 'peak', v: BACKUP_VERSION, at: new Date().toISOString(), data });
}

export const backupName = () => `peak-copia-${new Date().toISOString().slice(0, 10)}.json`;

/** Genera el archivo y abre el menú de compartir (guardalo en Drive, mandátelo por WhatsApp, etc.). */
export async function exportBackup(): Promise<{ ok: boolean; text?: string; error?: string }> {
  const text = await buildBackup();
  if (Platform.OS === 'web') return { ok: true, text };
  try {
    const f = new File(Paths.cache, backupName());
    if (f.exists) f.delete();
    f.create();
    f.write(text);
    if (!(await Sharing.isAvailableAsync())) return { ok: true, text };
    await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Guardar copia de seguridad de PEAK', UTI: 'public.json' });
    return { ok: true };
  } catch (e) {
    return { ok: true, text, error: String(e) };
  }
}

export async function pickBackupFile(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  return await new File(r.assets[0].uri).text();
}

/** Valida y restaura. Reemplaza los datos actuales por los de la copia y vuelve al selector de perfiles. */
export async function importBackup(text: string): Promise<{ ok: boolean; profiles?: number; error?: string }> {
  let obj: any;
  try { obj = JSON.parse(text.trim()); } catch { return { ok: false, error: 'El texto no es una copia de seguridad válida.' }; }
  if (!obj || obj.app !== 'peak' || typeof obj.data !== 'object') return { ok: false, error: 'Ese archivo no es una copia de seguridad de PEAK.' };
  const entries = Object.entries(obj.data as Record<string, string>).filter(([k, v]) => k.startsWith('peak-') && typeof v === 'string');
  if (!entries.length) return { ok: false, error: 'La copia está vacía.' };
  try { for (const [, v] of entries) JSON.parse(v); } catch { return { ok: false, error: 'La copia está dañada.' }; }
  logout();
  const old = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('peak-'));
  if (old.length) await AsyncStorage.multiRemove(old);
  await AsyncStorage.multiSet(entries);
  setActiveKey(null);
  useStore.setState(initialSnapshot, true);
  await useAcc.persist.rehydrate();
  useAcc.setState({ activeId: null });
  return { ok: true, profiles: useAcc.getState().accounts.length };
}
