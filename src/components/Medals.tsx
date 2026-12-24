import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient as LG, Path, Stop } from 'react-native-svg';
import { GbMedal, useStore } from '../store';
import { Avatar } from './Avatar';
import { Bar, Icon, T } from './ui';
import { GROUPS } from '../data/exercises';
import { useDerived } from '../lib/derived';
import { medalLevel, monthLabel } from '../lib/gymbros';
import { fmt, rankInfo } from '../lib/ranking';
import { C, RANKS, RANK_MIN } from '../theme';

const hexPath = (cx: number, cy: number, r: number) => {
  const pts = [-90, -30, 30, 90, 150, 210].map((a) => `${(cx + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(cy + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`);
  return `M ${pts.join(' L ')} Z`;
};
const starPath = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = (-90 + i * 36) * (Math.PI / 180); pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`); }
  return `M ${pts.join(' L ')} Z`;
};

function Hex({ c1, c2, size, locked, stars = 0, children }: { c1: string; c2: string; size: number; locked?: boolean; stars?: number; children?: React.ReactNode }) {
  const id = useRef(`mh${Math.random().toString(36).slice(2, 7)}`).current;
  const a = locked ? '#3A4157' : c1, b = locked ? '#222839' : c2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Defs><LG id={id} x1="0" y1="0" x2="0.7" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LG></Defs>
        <Path d={hexPath(50, 50, 47)} fill={`url(#${id})`} />
        <Path d={hexPath(50, 50, 39)} fill="#0E1220" opacity={0.92} />
        <Path d={hexPath(50, 50, 39)} fill="none" stroke={a} strokeWidth={1.6} opacity={0.7} />
        {Array.from({ length: Math.min(stars, 7) }).map((_, i, arr) => (
          <Path key={i} d={starPath(50 + (i - (arr.length - 1) / 2) * 11, 86, 5.2)} fill={a} />
        ))}
      </Svg>
      {children}
    </View>
  );
}

export function GymbroMedal({ m, all }: { m: GbMedal; all: GbMedal[] }) {
  const lvl = Math.max(1, medalLevel(all, m));
  const r = RANKS[lvl];
  return (
    <View style={{ width: 104, alignItems: 'center', marginBottom: 14 }}>
      <Hex c1={r.c1} c2={r.c2} size={84} stars={lvl}>
        <View style={{ marginTop: -6 }}><Avatar cfg={m.avatar} size={38} ring={r.c1} ringWidth={2} /></View>
      </Hex>
      <T size={12} weight="900" numberOfLines={1} style={{ marginTop: 2 }}>vs {m.name}</T>
      <T size={10.5} color={r.c1} weight="800">{r.name} · {m.me}–{m.them}</T>
      <T size={10} color={C.mute} numberOfLines={1}>{monthLabel(m.month)}</T>
    </View>
  );
}

export function MedalsSection() {
  const d = useDerived();
  const medals = useStore((s) => s.medals);
  const rankMedals = useStore((s) => s.rankMedals);
  const LEG = RANK_MIN[RANKS.length - 1];
  const items = [
    { id: 'overall', name: 'Leyenda general', score: d.overall },
    ...GROUPS.map((g) => ({ id: g.id as string, name: `Leyenda en ${g.name}`, score: d.groups[g.id] ?? 0 })),
  ];
  // se guardan al conseguirlas, para que no se pierdan si después bajara el puntaje
  useEffect(() => {
    const add: Record<string, number> = {};
    for (const it of items) if (it.score >= LEG && !rankMedals[it.id]) add[it.id] = Date.now();
    if (Object.keys(add).length) useStore.setState((s) => ({ rankMedals: { ...s.rankMedals, ...add } }));
  }, [d.overall, d.groups]);
  const sorted = [...medals].sort((a, b) => (a.month < b.month ? 1 : -1));
  const got = items.filter((i) => rankMedals[i.id] || i.score >= LEG);
  const L = RANKS[RANKS.length - 1];
  return (
    <View>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="trophy" size={18} color={C.gold} />
          <T size={15} weight="900">Pulseadas ganadas</T>
          <T size={12} color={C.mute} style={{ marginLeft: 'auto' }}>{sorted.length}</T>
        </View>
        {sorted.length === 0 ? (
          <T size={13} color={C.sub} style={{ marginTop: 8, lineHeight: 19 }}>Ganale a un gymbro el mes (más semanas ganadas) y te llevás su medalla. Cada vez que le ganes al mismo gymbro, la medalla sube de nivel.</T>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 14 }}>
            {sorted.map((m) => <GymbroMedal key={m.id} m={m} all={medals} />)}
          </View>
        )}
      </View>

      <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.line, marginTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="hex" size={18} color={L.c1} />
          <T size={15} weight="900">Rango máximo</T>
          <T size={12} color={C.mute} style={{ marginLeft: 'auto' }}>{got.length} / {items.length}</T>
        </View>
        <T size={12} color={C.sub} style={{ marginTop: 4, lineHeight: 17 }}>Las más difíciles: llegar a Leyenda en un músculo (o en todo el cuerpo).</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, rowGap: 14 }}>
          {items.map((it) => {
            const on = !!rankMedals[it.id] || it.score >= LEG;
            const r = rankInfo(it.score);
            return (
              <View key={it.id} style={{ width: '33.33%', alignItems: 'center' }}>
                <Hex c1={L.c1} c2={L.c2} size={70} locked={!on} stars={on ? 7 : 0}>
                  {on ? <Icon name="trophy" size={26} color={L.c1} stroke={2.2} /> : <Icon name="lock" size={20} color="#5B6480" />}
                </Hex>
                <T size={11} weight="800" color={on ? C.text : C.mute} style={{ textAlign: 'center', marginTop: 2 }} numberOfLines={2}>{it.name}</T>
                {!on && (
                  <View style={{ width: 64, marginTop: 4 }}>
                    <Bar value={Math.min(1, it.score / LEG)} color={r.c1} height={5} />
                    <T size={9.5} color={C.mute} style={{ textAlign: 'center', marginTop: 2 }}>{it.score > 0 ? `${r.label} · ${fmt(it.score)}/${LEG}` : 'Sin entrenar'}</T>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}
