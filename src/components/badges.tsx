import React, { useRef } from 'react';
import Svg, { Defs, LinearGradient, Stop, Path, Text as SText, Circle } from 'react-native-svg';
import { RANKS, SVG_FONT, TIER_COLOR, TIERS } from '../theme';

const hex = (cx: number, cy: number, r: number) => {
  const pts = [-90, -30, 30, 90, 150, 210].map((a) => {
    const rad = (a * Math.PI) / 180;
    return `${(cx + r * Math.cos(rad)).toFixed(2)} ${(cy + r * Math.sin(rad)).toFixed(2)}`;
  });
  return `M ${pts.join(' L ')} Z`;
};
const star = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = (-90 + i * 36) * (Math.PI / 180);
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M ${pts.join(' L ')} Z`;
};
const useGid = (p: string) => useRef(`${p}${Math.random().toString(36).slice(2, 8)}`).current;

export function RankBadge({ idx, div = '', size = 64, unranked = false }: { idx: number; div?: string; size?: number; unranked?: boolean }) {
  const a = useGid('a'), b = useGid('b');
  const r = RANKS[Math.max(0, Math.min(RANKS.length - 1, idx))];
  const c1 = unranked ? '#4A526A' : r.c1;
  const c2 = unranked ? '#2A3044' : r.c2;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={a} x1="0" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor={c1} />
          <Stop offset="1" stopColor={c2} />
        </LinearGradient>
        <LinearGradient id={b} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={c2} stopOpacity={0.95} />
          <Stop offset="1" stopColor="#0B0E17" stopOpacity={0.95} />
        </LinearGradient>
      </Defs>
      <Path d={hex(50, 50, 46)} fill={`url(#${a})`} />
      <Path d={hex(50, 50, 38)} fill={`url(#${b})`} />
      <Path d={hex(50, 50, 38)} fill="none" stroke={c1} strokeOpacity={0.55} strokeWidth={1.4} />
      {unranked ? (
        <SText fontFamily={SVG_FONT} x="50" y="64" fontSize="40" fontWeight="800" fill="#9AA3BC" textAnchor="middle">?</SText>
      ) : (
        <>
          <Path d={star(50, div ? 44 : 50, div ? 17 : 21)} fill={c1} />
          {div ? <SText fontFamily={SVG_FONT} x="50" y="73" fontSize="17" fontWeight="800" fill={c1} textAnchor="middle">{div}</SText> : null}
        </>
      )}
    </Svg>
  );
}

export function TierBadge({ idx, size = 64, locked = false }: { idx: number; size?: number; locked?: boolean }) {
  const a = useGid('t');
  const col = locked ? '#3A4157' : TIER_COLOR[idx];
  const label = TIERS[idx];
  const fs = label.length === 3 ? 30 : label.length === 2 ? 36 : 48;
  const top = idx === TIERS.length - 1 && !locked;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={a} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={top ? '#4A3606' : '#161B33'} />
          <Stop offset="1" stopColor={top ? '#0E0A02' : '#070914'} />
        </LinearGradient>
      </Defs>
      <Path d={hex(50, 50, 46)} fill={`url(#${a})`} stroke={col} strokeWidth={4} strokeLinejoin="round" />
      {!locked && <Path d={hex(50, 50, 38)} fill="none" stroke={col} strokeOpacity={top ? 0.7 : 0.35} strokeWidth={top ? 2 : 1.5} />}
      {top && [0, 1, 2].map((i) => <Path key={i} d={star(50 + (i - 1) * 13, 20 - (i === 1 ? 2 : 0), 4.2)} fill={col} />)}
      <SText fontFamily={SVG_FONT} x="50" y={50 + fs * 0.36 + (top ? 4 : 0)} fontSize={fs} fontWeight="900" fill={locked ? '#4A526A' : top ? col : '#FFFFFF'} textAnchor="middle">{locked ? '?' : label}</SText>
    </Svg>
  );
}

export function LevelBadge({ level, size = 80, color = '#8B7BFF' }: { level: number; size?: number; color?: string }) {
  const a = useGid('l');
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={a} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#B7ABFF" />
          <Stop offset="1" stopColor="#5B49E0" />
        </LinearGradient>
      </Defs>
      <Circle cx="50" cy="50" r="46" fill={`url(#${a})`} />
      <Circle cx="50" cy="50" r="38" fill="#12112B" />
      <SText fontFamily={SVG_FONT} x="50" y="40" fontSize="12" fontWeight="800" fill={color} textAnchor="middle">NIVEL</SText>
      <SText fontFamily={SVG_FONT} x="50" y="68" fontSize={level >= 100 ? 28 : 36} fontWeight="900" fill="#FFFFFF" textAnchor="middle">{level}</SText>
    </Svg>
  );
}

// ---------- Insignias de liga ----------
import { LEAGUES } from '../lib/leagues';

const SHIELD = 'M50 6 L88 18 V54 C88 80 70 98 50 108 C30 98 12 80 12 54 V18 Z';
const SHIELD_IN = 'M50 14 L80 23 V54 C80 75 65 90 50 99 C35 90 20 75 20 54 V23 Z';
// ala con tres plumas; la derecha es el espejo de la izquierda
const wing = (k: number, sc: number, mirror: boolean) => {
  const P: [number, number][] = [[12, 28], [-18, 8], [-2, 21], [-20, 26], [0, 34], [-12, 46], [4, 42], [12, 50]];
  const pts = P.map(([x, y]) => { const xx = 12 + (x - 12) * sc; const yy = 28 + (y - 28) * sc + k; return mirror ? [100 - xx, yy] : [xx, yy]; });
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`;
};
const WING_L = (k: number, sc = 1) => wing(k, sc, false);
const WING_R = (k: number, sc = 1) => wing(k, sc, true);
const GEM = (cx: number, cy: number, r: number) => `M${cx} ${cy - r} L${cx + r * 0.8} ${cy} L${cx} ${cy + r * 1.2} L${cx - r * 0.8} ${cy} Z`;

/** Insignia de liga: un escudo que se va volviendo más épico (chevrones → alas → gema → corona → aura). */
export function LeagueBadge({ idx, size = 96, locked = false }: { idx: number; size?: number; locked?: boolean }) {
  const g = useGid('lg'), g2 = useGid('lh'), g3 = useGid('lr');
  const L = LEAGUES[Math.max(0, Math.min(LEAGUES.length - 1, idx))];
  const c1 = locked ? '#3A4157' : L.c1;
  const c2 = locked ? '#222838' : L.c2;
  const wings = idx >= 3;
  const crown = idx >= 5;
  const prism = idx === 6;
  return (
    <Svg width={size * 1.25} height={size * 1.25} viewBox="-30 -16 160 140">
      <Defs>
        <LinearGradient id={g} x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0" stopColor={c1} />
          <Stop offset="1" stopColor={c2} />
        </LinearGradient>
        <LinearGradient id={g2} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={prism ? '#2A1859' : '#171C30'} />
          <Stop offset="1" stopColor={prism ? '#0A0C24' : '#080B16'} />
        </LinearGradient>
        <LinearGradient id={g3} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FF7AD5" />
          <Stop offset="0.35" stopColor="#FFD23F" />
          <Stop offset="0.7" stopColor="#4FE0FF" />
          <Stop offset="1" stopColor="#B07BFF" />
        </LinearGradient>
      </Defs>
      {prism && !locked && <Circle cx="50" cy="56" r="62" fill={c1} opacity={0.1} />}
      {wings && (
        <>
          {idx >= 5 && <Path d={WING_L(-8, 1.25)} fill={`url(#${prism ? g3 : g})`} opacity={0.5} strokeLinejoin="round" />}
          {idx >= 5 && <Path d={WING_R(-8, 1.25)} fill={`url(#${prism ? g3 : g})`} opacity={0.5} strokeLinejoin="round" />}
          <Path d={WING_L(2)} fill={`url(#${prism ? g3 : g})`} stroke={c1} strokeWidth={1} strokeLinejoin="round" />
          <Path d={WING_R(2)} fill={`url(#${prism ? g3 : g})`} stroke={c1} strokeWidth={1} strokeLinejoin="round" />
        </>
      )}
      <Path d={SHIELD} fill={`url(#${prism && !locked ? g3 : g})`} stroke={locked ? '#4A526A' : c1} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d={SHIELD_IN} fill={`url(#${g2})`} />
      <Path d={SHIELD_IN} fill="none" stroke={c1} strokeOpacity={0.5} strokeWidth={1.2} />
      {/* chevrones: uno por cada liga desde la E hasta la D */}
      {!wings && idx >= 1 && [0, 1].slice(0, idx).map((i) => (
        <Path key={i} d={`M34 ${78 + i * 8} L50 ${86 + i * 8} L66 ${78 + i * 8}`} fill="none" stroke={c1} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {wings && idx < 5 && <Path d={GEM(50, 80, 6)} fill={c1} stroke="#fff" strokeOpacity={0.5} strokeWidth={0.8} />}
      {crown && (
        <>
          <Path d="M30 8 L34 -8 L42 2 L50 -12 L58 2 L66 -8 L70 8 Z" fill={`url(#${prism ? g3 : g})`} stroke={locked ? '#4A526A' : '#fff'} strokeOpacity={0.55} strokeWidth={1} strokeLinejoin="round" />
          <Circle cx="50" cy="-1" r="3" fill="#fff" opacity={0.9} />
        </>
      )}
      {crown && <Path d={GEM(50, 82, 6.5)} fill={prism ? '#FFD23F' : c1} stroke="#fff" strokeOpacity={0.6} strokeWidth={0.8} />}
      <SText fontFamily={SVG_FONT} x="50" y="35" fontSize="8.5" fontWeight="900" fill={c1} textAnchor="middle" letterSpacing="2.4">{locked ? '' : 'LIGA'}</SText>
      <SText fontFamily={SVG_FONT} x="50" y="73" fontSize="46" fontWeight="900" fill={locked ? '#4A526A' : '#FFFFFF'} textAnchor="middle">{locked ? '?' : L.id}</SText>
      {prism && !locked && [[10, 10, 3], [94, 24, 2.4], [90, 96, 2.8], [6, 82, 2.2]].map(([x, y, r], i) => <Path key={i} d={star(x, y, r * 2)} fill="#fff" opacity={0.85} />)}
    </Svg>
  );
}
