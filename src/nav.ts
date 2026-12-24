import { create } from 'zustand';

export type TabId = 'panel' | 'tiers' | 'progreso' | 'entreno' | 'nutricion' | 'gymbros' | 'perfil';
export const useNav = create<{
  req: TabId | null; go: (t: TabId) => void; clear: () => void; tour: boolean; openTour: (v: boolean) => void;
  others: boolean; goOthers: () => void; clearOthers: () => void;
}>((set) => ({
  req: null, go: (t) => set({ req: t }), clear: () => set({ req: null }), tour: false, openTour: (v) => set({ tour: v }),
  others: false, goOthers: () => set({ req: 'entreno', others: true }), clearOthers: () => set({ others: false }),
}));
