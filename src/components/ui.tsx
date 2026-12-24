import React, { useEffect, useRef, useState } from 'react';
import { EASE } from '../motion';
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle, ScrollView } from 'react-native';
import Animated, {
  FadeInDown, useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming, Easing,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';

export const haptic = (kind: 'light' | 'medium' | 'success' = 'light') => {
  try {
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.impactAsync(kind === 'light' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
  } catch {}
};

// ---------- Botón con rebote estilo iOS ----------
const LAYOUT_KEYS = ['flex', 'flexGrow', 'flexShrink', 'flexBasis', 'width', 'minWidth', 'maxWidth', 'alignSelf', 'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical', 'position', 'left', 'right', 'top', 'bottom', 'zIndex'];
export function Press({ children, onPress, style, scale = 0.96, disabled, hitSlop }: {
  children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; scale?: number; disabled?: boolean; hitSlop?: number;
}) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  // el tamaño y la posición van en el contenedor externo (si no, flex/width no tienen efecto dentro de filas y grillas)
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const k of Object.keys(flat)) (LAYOUT_KEYS.includes(k) ? outer : inner)[k] = flat[k];
  return (
    <Pressable
      disabled={disabled}
      hitSlop={hitSlop}
      style={outer as ViewStyle}
      onPressIn={() => { s.value = withSpring(scale, { damping: 36, stiffness: 420 }); }}
      onPressOut={() => { s.value = withSpring(1, { damping: 32, stiffness: 320 }); }}
      onPress={() => { haptic('light'); onPress?.(); }}
    >
      <Animated.View style={[inner as ViewStyle, st, disabled && { opacity: 0.45 }]}>{children}</Animated.View>
    </Pressable>
  );
}

// ---------- Tipografía ----------
export function T({ children, size = 15, weight = '600', color = C.text, style, numberOfLines }: {
  children: React.ReactNode; size?: number; weight?: TextStyle['fontWeight']; color?: string; style?: StyleProp<TextStyle>; numberOfLines?: number;
}) {
  return <Text numberOfLines={numberOfLines} style={[{ fontSize: size, fontWeight: weight, color }, style]}>{children}</Text>;
}

// ---------- Tarjeta ----------
export function Card({ children, style, delay = 0, animate = true }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; delay?: number; animate?: boolean;
}) {
  const body = <View style={[s.card, style]}>{children}</View>;
  if (!animate) return body;
  return <Animated.View entering={FadeInDown.delay(delay).duration(380).easing(EASE)}>{body}</Animated.View>;
}

// ---------- Pantalla con scroll + safe area ----------
export function Screen({ children, scroll = true, bottom = 120 }: { children: React.ReactNode; scroll?: boolean; bottom?: number }) {
  const ins = useSafeAreaInsets();
  const pad = { paddingTop: ins.top + 14, paddingBottom: bottom, paddingHorizontal: 18 };
  if (!scroll) return <View style={[{ flex: 1 }, pad]}>{children}</View>;
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={pad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 }}>
      <T size={20} weight="800">{children}</T>
      {right}
    </View>
  );
}

// ---------- Iconos (SVG propios, sin librerías) ----------
const ICONS: Record<string, { d: string[]; circles?: [number, number, number][] }> = {
  flame: { d: ['M12 2.5c.8 3.2 5.5 5.2 5.5 10.2a5.5 5.5 0 0 1-11 0c0-2.2 1.1-3.6 2.4-4.7.1 2 1 3.2 2.1 3.5C10.3 8.7 10.5 5.5 12 2.5z'] },
  plus: { d: ['M12 5v14M5 12h14'] },
  minus: { d: ['M5 12h14'] },
  check: { d: ['M5 12.5l4.5 4.5L19 7.5'] },
  left: { d: ['M15 5l-7 7 7 7'] },
  right: { d: ['M9 5l7 7-7 7'] },
  down: { d: ['M5 9l7 7 7-7'] },
  lock: { d: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'] },
  search: { d: ['M16 16l4.5 4.5'], circles: [[11, 11, 6.5]] },
  trash: { d: ['M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13'] },
  close: { d: ['M6 6l12 12M18 6L6 18'] },
  bell: { d: ['M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z', 'M10 21h4'] },
  bolt: { d: ['M13 2.5L5 13.5h6l-1 8 8-11h-6z'] },
  drop: { d: ['M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11z'] },
  trophy: { d: ['M8 4h8v5.5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4.2M16 6h3a3 3 0 0 1-3 4.2M12 13.5V17M8.5 20.5h7M10 17h4'] },
  hex: { d: ['M12 2.5l8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2z', 'M12 8l1.2 2.5 2.8.4-2 2 .5 2.8L12 14.3 9.5 15.7 10 12.9l-2-2 2.8-.4z'] },
  list: { d: ['M5 6.5h14M5 12h14M5 17.5h9'] },
  dumbbell: { d: ['M7 6.5v11M4 9v6M17 6.5v11M20 9v6M7 12h10'] },
  apple: { d: ['M12 7.5c-2-2-6.5-1.2-6.5 4 0 4.8 3 9 5.2 9 .8 0 1.3-.4 1.3-.4s.5.4 1.3.4c2.2 0 5.2-4.200 5.200-9 0-5.200-4.500-6-6.500-4zM12 7.500c0-2 1-3.500 3-4.500'] },
  user: { d: ['M4.5 20.5c0-4 3.5-6 7.500-6s7.500 2 7.500 6'], circles: [[12, 8, 4]] },
  calendar: { d: ['M4 9.500h16M8 3v4M16 3v4', 'M5 5.500h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z'] },
  clock: { d: ['M12 7v5.500l3.500 2'], circles: [[12, 12, 8.5]] },
  target: { d: [], circles: [[12, 12, 8.500], [12, 12, 4.500], [12, 12, 1]] },
  edit: { d: ['M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z'] },
  spark: { d: ['M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800z'] },
  chart: { d: ['M4 20V4M4 20h16M8 16l4-5 3 3 5-7'] },
  scale: { d: ['M5 6h14l1 14H4z', 'M9 11.500a3 3 0 0 1 6 0'] },
  users: { d: ['M3.5 20c0-3.500 3-5 6-5s6 1.500 6 5', 'M15.500 4.800a3.500 3.500 0 0 1 0 6.400M17.500 15.300c2 .5 3 2 3 4.700'], circles: [[9.5, 8, 3.5]] },
  swap: { d: ['M7 4l-3 3 3 3M4 7h13M17 20l3-3-3-3M20 17H7'] },
};
export function Icon({ name, size = 22, color = C.text, stroke = 2 }: { name: keyof typeof ICONS | string; size?: number; color?: string; stroke?: number }) {
  const ic = ICONS[name] ?? ICONS.spark;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {ic.d.map((d, i) => <Path key={i} d={d} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />)}
      {ic.circles?.map((c, i) => <Circle key={i} cx={c[0]} cy={c[1]} r={c[2]} stroke={color} strokeWidth={stroke} />)}
    </Svg>
  );
}

// ---------- Barra de progreso animada ----------
export function Bar({ value, color = C.primary, color2, height = 8, track = C.surface3, delay = 0 }: {
  value: number; color?: string; color2?: string; height?: number; track?: string; delay?: number;
}) {
  const w = useSharedValue(0);
  useEffect(() => { w.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 900, easing: Easing.out(Easing.cubic) }); }, [value]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` as `${number}%` }));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height, backgroundColor: color }, st]} />
    </View>
  );
}

// ---------- Anillo de progreso ----------
const ACircle = Animated.createAnimatedComponent(Circle);
export function Ring({ size = 120, stroke = 12, value, color = C.primary, color2, track = C.surface3, children }: {
  size?: number; stroke?: number; value: number; color?: string; color2?: string; track?: string; children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const p = useSharedValue(0);
  useEffect(() => { p.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 1000, easing: Easing.out(Easing.cubic) }); }, [value]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));
  const gid = useRef(`rg${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Defs>
          <SvgGrad id={gid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={color} />
            <Stop offset="1" stopColor={color2 ?? color} />
          </SvgGrad>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <ACircle cx={size / 2} cy={size / 2} r={r} stroke={`url(#${gid})`} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${len}`} animatedProps={props} />
      </Svg>
      {children}
    </View>
  );
}

// ---------- Número que cuenta ----------
export function Count({ value, decimals = 0, style, duration = 900 }: { value: number; decimals?: number; style?: StyleProp<TextStyle>; duration?: number }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = Date.now();
    const a = from.current;
    let raf: ReturnType<typeof requestAnimationFrame>;
    const tick = () => {
      const k = Math.min(1, (Date.now() - start) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      setV(a + (value - a) * e);
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <Text style={style}>{v.toLocaleString('es-AR', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}</Text>;
}

// ---------- Selector segmentado con píldora deslizante ----------
export function Segmented({ options, value, onChange }: { options: { id: string; label: string }[]; value: string; onChange: (id: string) => void }) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.id === value));
  const x = useSharedValue(0);
  const seg = w / options.length;
  useEffect(() => { x.value = withSpring(idx * seg, { damping: 30, stiffness: 240 }); }, [idx, seg]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 4, flexDirection: 'row' }} onLayout={(e) => setW(e.nativeEvent.layout.width - 8)}>
      <Animated.View style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: seg, borderRadius: 12, backgroundColor: C.primary }, pill]} />
      {options.map((o) => (
        <Pressable key={o.id} style={{ flex: 1, paddingVertical: 11, alignItems: 'center' }} onPress={() => { haptic('light'); onChange(o.id); }}>
          <T size={14} weight="800" color={o.id === value ? '#06101F' : C.sub}>{o.label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Chip({ label, active, onPress, color = C.primary }: { label: string; active?: boolean; onPress?: () => void; color?: string }) {
  return (
    <Press onPress={onPress} scale={0.94} style={{
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8,
      backgroundColor: active ? color : C.surface2, borderWidth: 1, borderColor: active ? color : C.line,
    }}>
      <T size={13} weight="700" color={active ? '#06101F' : C.sub}>{label}</T>
    </Press>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: '#1B2030' },
});
