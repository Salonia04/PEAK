import React, { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from './src/store';
import { C, applyAccent } from './src/theme';
import { useDerived } from './src/lib/derived';
import { useReminderSync } from './src/lib/reminders';
import { useNativeSync } from './src/lib/nativeSync';
import { Icon, Press, T } from './src/components/ui';
import { Celebration } from './src/components/Celebration';
import Panel from './src/screens/Panel';
import Tiers from './src/screens/Tiers';
import Workout from './src/screens/Workout';
import Nutrition from './src/screens/Nutrition';
import Profile from './src/screens/Profile';
import Progress from './src/screens/Progress';
import Gymbros from './src/screens/Gymbros';
import { syncGymbros } from './src/lib/gymbros';
import { registerCustom } from './src/data/foods';
import Onboarding from './src/screens/Onboarding';
import Profiles from './src/screens/Profiles';
import { initAccounts, touch, useAcc } from './src/lib/accounts';
import { useNav } from './src/nav';
import { useRunGps } from './src/lib/gps';
import { HowItWorks } from './src/components/HowItWorks';

type Tab = 'panel' | 'tiers' | 'progreso' | 'entreno' | 'nutricion' | 'gymbros' | 'perfil';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'panel', label: 'Rangos', icon: 'hex' },
  { id: 'tiers', label: 'Tiers', icon: 'list' },
  { id: 'progreso', label: 'Progreso', icon: 'chart' },
  { id: 'entreno', label: 'Entrenar', icon: 'dumbbell' },
  { id: 'nutricion', label: 'Nutrición', icon: 'apple' },
  { id: 'gymbros', label: 'Gymbros', icon: 'users' },
  { id: 'perfil', label: 'Perfil', icon: 'user' },
];

function TabItem({ t, active, onPress }: { t: (typeof TABS)[number]; active: boolean; onPress: () => void }) {
  const k = useSharedValue(active ? 1 : 0);
  useEffect(() => { k.value = withSpring(active ? 1 : 0, { damping: 28, stiffness: 240 }); }, [active]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * k.value }, { scale: 1 + k.value * 0.1 }] }));
  const dot = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ scale: k.value }] }));
  return (
    <Press onPress={onPress} scale={0.88} style={{ alignItems: 'center', flex: 1, paddingVertical: 6 }}>
      <Animated.View style={[{ alignItems: 'center' }, st]}>
        <Icon name={t.icon} size={23} color={active ? C.primary : C.mute} stroke={active ? 2.3 : 2} />
        <T size={9.5} weight="800" color={active ? C.primary : C.mute} style={{ marginTop: 3 }}>{t.label}</T>
      </Animated.View>
      <Animated.View style={[{ width: 5, height: 5, borderRadius: 3, backgroundColor: C.primary, marginTop: 3 }, dot]} />
    </Press>
  );
}

function TabBar({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const ins = useSafeAreaInsets();
  const draft = useStore((s) => s.draft);
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }} pointerEvents="box-none">
      <LinearGradient colors={['#090B1200', '#090B12F2', C.bg]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', paddingHorizontal: 4, paddingBottom: Math.max(ins.bottom, 10), paddingTop: 14, backgroundColor: C.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: C.line }}>
        {TABS.map((t) => {
          if (t.id !== 'entreno') return <TabItem key={t.id} t={t} active={tab === t.id} onPress={() => setTab(t.id)} />;
          const active = tab === 'entreno';
          return (
            <Press key={t.id} onPress={() => setTab('entreno')} scale={0.9} style={{ alignItems: 'center', marginTop: -34, width: 78 }}>
              <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }}>
                <LinearGradient colors={active ? [C.mint, C.primary] : [C.primary2, C.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="dumbbell" size={30} color="#06101F" stroke={2.4} />
                </LinearGradient>
                {draft && draft.items.length > 0 && <View style={{ position: 'absolute', top: 2, right: 2, width: 16, height: 16, borderRadius: 8, backgroundColor: C.fire, borderWidth: 2, borderColor: C.surface }} />}
              </View>
              <T size={10.5} weight="800" color={active ? C.primary : C.mute} style={{ marginTop: 3 }}>Entrenar</T>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

function Root() {
  const ready = useAcc((s) => s.ready);
  const activeId = useAcc((s) => s.activeId);
  useEffect(() => { initAccounts(); }, []);
  // "último uso": se actualiza mientras usás la app y al salir (se ve en el selector de perfiles)
  useEffect(() => {
    const sub = AppState.addEventListener('change', () => { if (useAcc.getState().activeId) touch(); });
    const iv = setInterval(touch, 60000);
    return () => { sub.remove(); clearInterval(iv); };
  }, []);
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!activeId) { applyAccent(null); return <Profiles />; }
  return <Session key={activeId} />;
}

function Session() {
  const onboarded = useStore((s) => s.onboarded);
  const [tab, setTab] = useState<Tab>('panel');
  useRunGps();
  const req = useNav((s) => s.req);
  const tour = useNav((s) => s.tour);
  const openTour = useNav((s) => s.openTour);
  const tourSeen = useStore((s) => s.tourSeen);
  const setTourSeen = useStore((s) => s.setTourSeen);
  useEffect(() => { if (req) { setTab(req); useNav.getState().clear(); } }, [req]);
  useEffect(() => { if (onboarded && !tourSeen) { const t = setTimeout(() => openTour(true), 900); return () => clearTimeout(t); } }, [onboarded, tourSeen]);
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const un = useStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useStore.persist.hasHydrated());
    return un;
  }, []);
  useReminderSync();
  useNativeSync();
  useEffect(() => { if (hydrated && onboarded) syncGymbros(); }, [hydrated, onboarded]);
  const d = useDerived();
  const customFoods = useStore((s) => s.customFoods);
  registerCustom(customFoods); // las comidas que creaste tienen que estar antes de dibujar la nutrición
  const accentAuto = useStore((s) => s.accentAuto);
  // Azul por defecto; desde Oro para arriba el acento toma el color del rango general
  const accKey = applyAccent(hydrated && onboarded && accentAuto ? d.rank.idx : null);
  if (!hydrated) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!onboarded) return <Onboarding />;
  const Screen = { panel: Panel, tiers: Tiers, progreso: Progress, entreno: Workout, nutricion: Nutrition, gymbros: Gymbros, perfil: Profile }[tab];
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <React.Fragment key={accKey}>
        <Animated.View key={tab} entering={FadeIn.duration(220)} exiting={FadeOut.duration(80)} style={{ flex: 1 }}>
          <Screen />
        </Animated.View>
        <TabBar tab={tab} setTab={setTab} />
      </React.Fragment>
      <Celebration />
      <HowItWorks visible={tour} onClose={() => { openTour(false); setTourSeen(); }} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Root />
      </View>
    </SafeAreaProvider>
  );
}
