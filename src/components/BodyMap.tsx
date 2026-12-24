import React, { useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GroupId } from '../data/exercises';
import { RANKS } from '../theme';
import { T } from './ui';
import { BACK, FEET, FRONT, HEAD, OUTLINE, Shape } from './bodyShapes';

const AP = Animated.createAnimatedComponent(Path);
const AE = Animated.createAnimatedComponent(Ellipse);

const BASE_A = '#434E70';
const BASE_B = '#39425F';
const BODY = '#262E49';
const LINE = '#090C14';

type Colors = Partial<Record<GroupId, number>>; // índice de rango por músculo

function Muscle({ shape, order, fill, sheen, sel, dim, onPress }: {
  shape: Shape; order: number; fill: string; sheen: boolean; sel: boolean; dim: boolean; onPress?: () => void;
}) {
  const reveal = useSharedValue(0);
  const dimV = useSharedValue(1);
  useEffect(() => { reveal.value = withDelay(order * 38, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })); }, []);
  useEffect(() => { dimV.value = withTiming(dim ? 0.38 : 1, { duration: 260 }); }, [dim]);
  const props = useAnimatedProps(() => ({ opacity: reveal.value * dimV.value }));
  return (
    <G>
      <AP animatedProps={props} d={shape.d} fill={fill} stroke={sel ? '#FFFFFF' : LINE} strokeWidth={sel ? 1.8 : 1.1} strokeLinejoin="round" onPress={onPress} />
      {sheen && <AP animatedProps={props} d={shape.d} fill="url(#sheen)" pointerEvents="none" />}
      {shape.fx && <Path d={shape.fx} stroke="#000" strokeOpacity={0.22} strokeWidth={0.9} fill="none" strokeLinecap="round" pointerEvents="none" />}
    </G>
  );
}

/** halo que respira alrededor del músculo elegido */
function Halo({ d, color }: { d: string; color: string }) {
  const v = useSharedValue(0.2);
  useEffect(() => { v.value = withRepeat(withSequence(withTiming(0.75, { duration: 800 }), withTiming(0.2, { duration: 800 })), -1); }, []);
  const props = useAnimatedProps(() => ({ strokeOpacity: v.value }));
  return <AP animatedProps={props} d={d} fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round" pointerEvents="none" />;
}

function Half({ shapes, colors, selected, onSelect, mirror, gid }: {
  shapes: Shape[]; colors: Colors; selected: GroupId[]; onSelect?: (g: GroupId) => void; mirror?: boolean; gid: string;
}) {
  const any = selected.length > 0;
  return (
    <G transform={mirror ? 'translate(200 0) scale(-1 1)' : undefined}>
      <Path d={OUTLINE} fill={BODY} />
      {shapes.map((s, i) => {
        const rk = s.g ? colors[s.g] : undefined;
        const sel = !!s.g && selected.includes(s.g);
        const fill = !s.g ? '#161B2A' : rk == null ? 'url(#unr)' : `url(#${gid}${rk})`;
        return (
          <Muscle key={i} shape={s} order={i + (mirror ? 2 : 0)} fill={fill} sheen={rk != null} sel={sel} dim={any && !sel && !!s.g}
            onPress={s.g && onSelect ? () => onSelect(s.g as GroupId) : undefined} />
        );
      })}
      {shapes.filter((s) => s.g && selected.includes(s.g)).map((s, i) => (
        <Halo key={'h' + i} d={s.d} color={RANKS[colors[s.g as GroupId] ?? 0]?.c1 ?? '#FFFFFF'} />
      ))}
    </G>
  );
}

function Figure({ back, colors, selected, onSelect, width, glow, gid }: {
  back: boolean; colors: Colors; selected: GroupId[]; onSelect?: (g: GroupId) => void; width: number; glow: string; gid: string;
}) {
  const shapes = back ? BACK : FRONT;
  return (
    <Svg width={width} height={width * 2} viewBox="0 0 200 400">
      <Defs>
        {RANKS.map((r, i) => (
          <LinearGradient key={i} id={`${gid}${i}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={r.c1} /><Stop offset="1" stopColor={r.c2} />
          </LinearGradient>
        ))}
        <LinearGradient id="unr" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={BASE_A} /><Stop offset="1" stopColor={BASE_B} /></LinearGradient>
        <LinearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.28} /><Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id={`${gid}aura`} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
          <Stop offset="0" stopColor={glow} stopOpacity={0.2} /><Stop offset="1" stopColor={glow} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`${gid}floor`} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
          <Stop offset="0" stopColor={glow} stopOpacity={0.4} /><Stop offset="1" stopColor={glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="200" height="400" fill={`url(#${gid}aura)`} />
      <Ellipse cx="100" cy="370" rx="64" ry="10" fill={`url(#${gid}floor)`} />
      <Half shapes={shapes} colors={colors} selected={selected} onSelect={onSelect} gid={gid} />
      <Half shapes={shapes} colors={colors} selected={selected} onSelect={onSelect} gid={gid} mirror />
      {/* cabeza y pies */}
      <Ellipse cx={HEAD.cx} cy={HEAD.cy} rx={HEAD.rx} ry={HEAD.ry} fill={BODY} stroke={LINE} strokeWidth={1} />
      <Ellipse cx={HEAD.cx} cy={HEAD.cy - 4} rx={HEAD.rx - 4} ry={HEAD.ry - 7} fill="#FFFFFF" fillOpacity={0.05} />
      {FEET.map((f, i) => (<G key={i}><Ellipse cx={f.cx} cy={f.cy} rx={f.rx} ry={f.ry} fill={BODY} /><Ellipse cx={200 - f.cx} cy={f.cy} rx={f.rx} ry={f.ry} fill={BODY} /></G>))}
    </Svg>
  );
}

/**
 * Cuerpo con el rango de cada músculo. `colors` = índice de rango (0 = Hierro … 7 = Leyenda) por grupo;
 * los grupos sin dato quedan grises. Al elegir uno, los demás se apagan y el elegido respira.
 */
export function BodyMap({ colors, selected, onSelect, width = 160, glow = '#3D9BFF' }: {
  colors: Colors; selected?: GroupId | GroupId[] | null; onSelect?: (g: GroupId) => void; width?: number; glow?: string;
}) {
  const gid = useRef(`bm${Math.random().toString(36).slice(2, 6)}_`).current;
  const sel = useMemo(() => (Array.isArray(selected) ? selected : selected ? [selected] : []), [selected]);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
      <View style={{ alignItems: 'center' }}>
        <Figure back={false} colors={colors} selected={sel} onSelect={onSelect} width={width} glow={glow} gid={gid + 'f'} />
        <T size={10} weight="800" color="#5B6480" style={{ letterSpacing: 1.4, marginTop: -4 }}>FRENTE</T>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Figure back colors={colors} selected={sel} onSelect={onSelect} width={width} glow={glow} gid={gid + 'b'} />
        <T size={10} weight="800" color="#5B6480" style={{ letterSpacing: 1.4, marginTop: -4 }}>ESPALDA</T>
      </View>
    </View>
  );
}
