import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AvatarConfig, defaultProfile, initialSnapshot, setActiveKey, storageKeyFor, useStore } from '../store';
import { levelOf } from './ranking';
import { sha256 } from './sha256';

export type Account = { id: string; name: string; avatar?: AvatarConfig; sub?: string; lastUsed: number; createdAt: number; pw?: { salt: string; hash: string } };

type Acc = { accounts: Account[]; activeId: string | null; migrated: boolean; ready: boolean };
export const useAcc = create<Acc>()(
  persist(() => ({ accounts: [], activeId: null, migrated: false, ready: false }) as Acc, {
    name: 'peak-accounts',
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
    skipHydration: true,
    partialize: (s) => ({ accounts: s.accounts, activeId: s.activeId, migrated: s.migrated }) as never,
  }),
);

const patch = (id: string, f: Partial<Account>) => useAcc.setState((s) => ({ accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...f } : a)) }));
export const getAccount = (id: string) => useAcc.getState().accounts.find((a) => a.id === id);

export const daysSince = (t: number, now = Date.now()) => Math.floor((now - t) / 86400000);

// ---- Contraseña opcional ----
/** Días sin usar el perfil a partir de los cuales se pide la contraseña (solo si el perfil tiene una). */
export const LOCK_DAYS = 3;
const hashOf = (salt: string, pw: string) => sha256(`${salt}::${pw}`);
export const hasPassword = (a?: Account) => !!a?.pw;
export const needsPassword = (a?: Account, now = Date.now()) => !!a?.pw && daysSince(a.lastUsed, now) >= LOCK_DAYS;
export const checkPassword = (id: string, pw: string) => { const a = getAccount(id); return !a?.pw || hashOf(a.pw.salt, pw) === a.pw.hash; };
export const MIN_PW = 4;
/** Pone o cambia la contraseña. Devuelve false si la actual no coincide. */
export function setPassword(id: string, pw: string, current?: string) {
  const a = getAccount(id);
  if (!a || pw.length < MIN_PW) return false;
  if (a.pw && !checkPassword(id, current ?? '')) return false;
  const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  patch(id, { pw: { salt, hash: hashOf(salt, pw) } });
  return true;
}
export function removePassword(id: string, current: string) {
  if (!checkPassword(id, current)) return false;
  useAcc.setState((s) => ({ accounts: s.accounts.map((a) => { if (a.id !== id) return a; const { pw, ...rest } = a; void pw; return rest; }) }));
  return true;
}

async function load(id: string) {
  setActiveKey(null);
  useStore.setState(initialSnapshot, true);
  setActiveKey(id);
  await useStore.persist.rehydrate();
}

export async function openProfile(id: string) {
  await load(id);
  patch(id, { lastUsed: Date.now() });
  useAcc.setState({ activeId: id });
}

export function logout() {
  const id = useAcc.getState().activeId;
  if (id) patch(id, { lastUsed: Date.now() });
  setActiveKey(null);
  useStore.setState(initialSnapshot, true);
  useAcc.setState({ activeId: null });
}

export async function createProfile(name: string) {
  const id = 'p' + Date.now().toString(36);
  const acc: Account = { id, name: name.trim() || 'Nuevo', lastUsed: Date.now(), createdAt: Date.now() };
  useAcc.setState((s) => ({ accounts: [...s.accounts, acc] }));
  await openProfile(id);
  useStore.setState({ profile: { ...defaultProfile, name: acc.name } });
  return id;
}

export async function deleteProfile(id: string) {
  const wasActive = useAcc.getState().activeId === id;
  if (wasActive) logout();
  try { await AsyncStorage.removeItem(storageKeyFor(id)); } catch { /* ya no estaba */ }
  useAcc.setState((s) => ({ accounts: s.accounts.filter((a) => a.id !== id) }));
}

/** actualiza "último uso" del perfil abierto */
export const touch = () => { const id = useAcc.getState().activeId; if (id) patch(id, { lastUsed: Date.now() }); };

let unsub: (() => void) | null = null;

/** Se llama una vez al abrir la app */
export async function initAccounts() {
  await useAcc.persist.rehydrate();
  if (!useAcc.getState().migrated) {
    // Si ya había un perfil guardado de antes de existir las cuentas, pasa a ser el primer perfil
    try {
      const raw = await AsyncStorage.getItem('peak-store-v2');
      const st = raw ? JSON.parse(raw)?.state : null;
      if (st?.onboarded && st?.profile) {
        const acc: Account = { id: 'default', name: st.profile.name || 'Mi perfil', avatar: st.profile.avatar, lastUsed: Date.now(), createdAt: Date.now() };
        useAcc.setState((s) => ({ accounts: s.accounts.some((a) => a.id === 'default') ? s.accounts : [acc, ...s.accounts], activeId: 'default' }));
      }
    } catch { /* sin datos viejos */ }
    useAcc.setState({ migrated: true });
  }
  const { activeId } = useAcc.getState();
  const a = activeId ? getAccount(activeId) : undefined;
  // si el perfil tiene contraseña y pasaron 3 días sin usarlo, vuelve al selector para pedirla; si no, entra directo
  if (a && !needsPassword(a)) await openProfile(a.id);
  else useAcc.setState({ activeId: null });

  // mantiene nombre, avatar y nivel del perfil abierto para mostrarlos en el selector
  unsub?.();
  unsub = useStore.subscribe((s) => {
    const id = useAcc.getState().activeId;
    if (!id || !s.onboarded) return;
    const cur = getAccount(id);
    const sub = `Nivel ${levelOf(s.xp)}`;
    if (cur && (cur.name !== s.profile.name || cur.sub !== sub || JSON.stringify(cur.avatar) !== JSON.stringify(s.profile.avatar))) patch(id, { name: s.profile.name, avatar: s.profile.avatar, sub });
  });
  useAcc.setState({ ready: true });
}
