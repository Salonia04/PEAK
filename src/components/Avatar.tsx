import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, Path, Rect, G } from 'react-native-svg';
import { AvatarConfig, defaultAvatar } from '../store';

// ---------- Paletas ----------
export const SKINS = ['#FBE0CB', '#F4C7A1', '#E0A57C', '#C58557', '#9A6038', '#6B3F25'];
export const HAIR_COLORS = ['#1B1B22', '#3B2A22', '#6B4527', '#A9743A', '#E3C47A', '#C9472B', '#8D93A6', '#F1F1F4', '#FF8FB8', '#5B49E0', '#2BB6A6', '#D6A3FF'];
export const EYE_COLORS = ['#2B1B14', '#5A3A22', '#9A6A2E', '#3E7A4C', '#62B8F2', '#2F5FA8', '#8D93A6', '#8B5CF6'];
export const EYE_NAMES = ['Negros', 'Marrones', 'Miel', 'Verdes', 'Celestes', 'Azules', 'Grises', 'Violetas'];
export const OUTFITS = ['#3D9BFF', '#2EE6A6', '#FF8A3D', '#8B7BFF', '#FF5C6C', '#F4F6FB', '#1F2433', '#FFC857', '#FF8FB8', '#2F7A5B'];
export const ACC_COLORS = ['#FFFFFF', '#1F2433', '#FF5C6C', '#3D9BFF', '#2EE6A6', '#FFC857', '#FF8FB8', '#8B7BFF'];
export const BGS = ['#1E3A5F', '#1F4D45', '#5A3A1F', '#3B2F6B', '#5C2A35', '#2B3042', '#3F5F8F', '#6B5A2B'];
export const HAIR_NAMES = ['Corto', 'Fade', 'Raya al medio', 'Raya al medio ondulado', 'Largo liso', 'Largo ondulado', 'Rulos', 'Rodete', 'Colita', 'Bob', 'Pelado', 'Hacia atrás', 'Copete', 'Rapado', 'Afro', 'Mullet'];
export const BEARD_NAMES = ['Ninguna', 'Barba candado', 'Bigote', 'Barba corta', 'Barba'];
export const FACE_NAMES = ['Sonrisa', 'Serio', 'Contento', 'Pícaro'];
export const GLASSES_NAMES = ['Nada', 'Redondos', 'Cuadrados', 'De sol', 'Deportivos'];
export const HEAD_NAMES = ['Nada', 'Vincha', 'Vincha fina', 'Gorra', 'Gorro'];
export const EAR_NAMES = ['Nada', 'Aros', 'Auriculares', 'Piercing'];
export const TOP_NAMES = ['Remera', 'Musculosa', 'Buzo', 'Remera en V'];
export const BODY_NAMES = ['Masculino', 'Femenino'];

// ---------- Utilidades de color ----------
const hx = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a: string, b: string, t: number) => {
  const A = hx(a), B = hx(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
const dark = (c: string, t = 0.25) => mix(c, '#000000', t);
const light = (c: string, t = 0.25) => mix(c, '#FFFFFF', t);
const mirror = (d: string) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_m, x, y) => `${+(100 - parseFloat(x)).toFixed(2)} ${y}`);

// ---------- Cuerpo y ropa ----------
const SIL = {
  M: 'M6 100 L7.5 87 C9 78 20 73 32 71 L42 68.2 C46 74.6 54 74.6 58 68.2 L68 71 C80 73 91 78 92.5 87 L94 100 Z',
  F: 'M12 100 L13 88.5 C14.5 80 23 75 34 72.6 L43 69.5 C46.5 75 53.5 75 57 69.5 L66 72.6 C77 75 85.5 80 87 88.5 L88 100 Z',
};
const ARM = {
  M: 'M6 100 L7.5 88 Q14 90.8 22.5 85.4 L23.5 100 Z',
  F: 'M12 100 L13 89 Q18.5 91.6 26 87 L27 100 Z',
};
const TANK = {
  M: 'M33 71.5 L42.3 68.4 C46 74.6 54 74.6 57.7 68.4 L67 71.5 C65 80 70 86 73 100 L27 100 C30 86 35 80 33 71.5 Z',
  F: 'M35.5 73.2 L43.3 69.6 C46.7 75 53.3 75 56.7 69.6 L64.5 73.2 C63 81 67.5 87 70 100 L30 100 C32.5 87 37 81 35.5 73.2 Z',
};

function Torso({ cfg }: { cfg: AvatarConfig }) {
  const k = cfg.body === 1 ? 'F' : 'M';
  const skin = SKINS[cfg.skin] ?? SKINS[2];
  const o = OUTFITS[cfg.outfit] ?? OUTFITS[0];
  const od = dark(o, 0.28);
  const white = o === '#F4F6FB' || o === '#FFC857';
  const logo = white ? '#00000040' : '#FFFFFF88';
  const sil = SIL[k];
  const f = cfg.body === 1;
  const logoY = f ? 90 : 89;
  const Logo = <Path d={`M45.8 ${logoY + 3.4} L50 ${logoY - 3} L54.2 ${logoY + 3.4} L51.2 ${logoY + 3.4} L50 ${logoY + 1} L48.8 ${logoY + 3.4} Z`} fill={logo} />;
  const skinBody = <Path d={sil} fill={skin} />;
  const shadeSides = (
    <>
      <Path d={f ? 'M27 87 C30 84 33 80 35 76 L37 77 C34 85 34 93 34.5 100 L27 100 Z' : 'M23.5 86 C27 83 31 80 33 75.5 L35.5 76.5 C33.5 85 33 93 33.5 100 L23.5 100 Z'} fill="#000" opacity={0.1} />
      <Path d={mirror(f ? 'M27 87 C30 84 33 80 35 76 L37 77 C34 85 34 93 34.5 100 L27 100 Z' : 'M23.5 86 C27 83 31 80 33 75.5 L35.5 76.5 C33.5 85 33 93 33.5 100 L23.5 100 Z')} fill="#000" opacity={0.1} />
      <Ellipse cx={50} cy={88} rx={f ? 15 : 19} ry={9} fill="#fff" opacity={0.06} />
    </>
  );

  if (cfg.top === 1) {
    // musculosa: se ven hombros y brazos
    return (
      <G>
        {skinBody}
        <Path d={f ? 'M37 78 C40 84 60 84 63 78 L62 90 C55 93 45 93 38 90 Z' : 'M36 80 C40 87 60 87 64 80 L63 92 C55 95 45 95 37 92 Z'} fill="#000" opacity={0.05} />
        <Path d={TANK[k]} fill={o} />
        <Path d={TANK[k]} fill="none" stroke={od} strokeWidth={1.1} strokeLinejoin="round" />
        {Logo}
      </G>
    );
  }
  if (cfg.top === 2) {
    // buzo con capucha
    const hood = f ? 'M34 74 C30 60 40 56 50 57 C60 56 70 60 66 74 Z' : 'M31 73 C28 59 40 55 50 56 C60 55 72 59 69 73 Z';
    return (
      <G>
        <Path d={hood} fill={dark(o, 0.4)} />
        {skinBody}
        <Path d={sil} fill={o} />
        {shadeSides}
        <Path d="M22 84 C20.5 91 21 96 21 100 M78 84 C79.5 91 79 96 79 100" stroke={od} strokeWidth={1} fill="none" opacity={0.6} />
        <Path d={f ? 'M36 71.5 C40 79 60 79 64 71.5' : 'M34.5 70.5 C39 80 61 80 65.5 70.5'} stroke={od} strokeWidth={4.4} strokeLinecap="round" fill="none" />
        <Path d={f ? 'M36 71.5 C40 79 60 79 64 71.5' : 'M34.5 70.5 C39 80 61 80 65.5 70.5'} stroke={light(o, 0.15)} strokeWidth={1} strokeLinecap="round" fill="none" opacity={0.7} />
        <Path d="M46.2 77.8 L45.2 89 M53.8 77.8 L54.8 89" stroke={white ? '#9aa3b8' : '#F4F6FB'} strokeWidth={1.4} strokeLinecap="round" fill="none" />
        <Path d="M20 100 L80 100 L77 94 Q50 99 23 94 Z" fill={od} opacity={0.45} />
      </G>
    );
  }
  // remera / remera en V
  const v = cfg.top === 3;
  const neck = v
    ? 'M42 68.3 L50 80.5 L58 68.3'
    : f ? 'M43 69.6 C46.5 75.2 53.5 75.2 57 69.6' : 'M42 68.3 C46 74.8 54 74.8 58 68.3';
  return (
    <G>
      {skinBody}
      <Path d={sil} fill={o} />
      {v && <Path d="M42 68.3 L50 80.5 L58 68.3 Z" fill={skin} />}
      {shadeSides}
      <Path d={ARM[k]} fill={skin} />
      <Path d={mirror(ARM[k])} fill={skin} />
      <Path d={f ? 'M13 89 Q18.5 91.6 26 87 M87 89 Q81.5 91.6 74 87' : 'M7.5 88 Q14 90.8 22.5 85.4 M92.5 88 Q86 90.8 77.5 85.4'} stroke={od} strokeWidth={1.3} fill="none" strokeLinecap="round" />
      {/* sombra bajo la manga sobre el brazo */}
      <Path d={f ? 'M13 89 Q18.5 91.6 26 87 L26 90.6 Q18.5 94 13 91.6 Z' : 'M7.5 88 Q14 90.8 22.5 85.4 L22.7 89.4 Q14 94 7.7 91.4 Z'} fill="#000" opacity={0.1} />
      <Path d={mirror(f ? 'M13 89 Q18.5 91.6 26 87 L26 90.6 Q18.5 94 13 91.6 Z' : 'M7.5 88 Q14 90.8 22.5 85.4 L22.7 89.4 Q14 94 7.7 91.4 Z')} fill="#000" opacity={0.1} />
      <Path d={neck} stroke={od} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={neck} stroke={light(o, 0.2)} strokeWidth={0.7} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.6} />
      {Logo}
    </G>
  );
}

// ---------- Pelo ----------
type Hair = { back?: React.ReactNode; front?: React.ReactNode; /** el pelo queda detrás de las orejas (se dibujan encima) */ tuck?: boolean };
function hairParts(style: number, c: string, f: boolean): Hair {
  const d = dark(c, 0.3);
  const l = light(c, 0.3);
  const gloss = (p: string) => <Path d={p} stroke={l} strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.45} />;
  /** dibuja un trazo y su espejo */
  const both = (p: string, color: string, w: number, op: number, cap: 'round' | 'butt' = 'round') => (
    <>
      <Path d={p} stroke={color} strokeWidth={w} strokeLinecap={cap} fill="none" opacity={op} />
      <Path d={mirror(p)} stroke={color} strokeWidth={w} strokeLinecap={cap} fill="none" opacity={op} />
    </>
  );
  /** media melena (lado derecho) + su espejo, con sombra sobre la frente, brillo y mechones */
  const hair = (o: string, opt: { shade?: string; gl?: string[]; st?: string[]; part?: boolean } = {}) => (
    <>
      {both(opt.shade ?? 'M50 27.8 C55.6 28.8 60.6 32 62.8 36.4', '#000', 2.2, 0.1, 'butt')}
      <Path d={o} fill={c} />
      <Path d={mirror(o)} fill={c} />
      {(opt.st ?? []).map((q, i) => <React.Fragment key={'s' + i}>{both(q, d, 0.75, 0.5)}</React.Fragment>)}
      {(opt.gl ?? []).map((q, i) => <React.Fragment key={'g' + i}>{both(q, l, 1.5, 0.3)}</React.Fragment>)}
      {opt.part !== false && <Path d="M50 17.6 L50 26.4" stroke={d} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />}
    </>
  );
  const curls = (pts: number[][], seed = 0) => pts.map((p, i) => (
    <Circle key={i} cx={p[0]} cy={p[1]} r={p[2]} fill={(i + seed) % 3 === 0 ? c : (i + seed) % 3 === 1 ? mix(c, '#000000', 0.1) : mix(c, '#ffffff', 0.05)} />
  ));
  switch (style) {
    case 0: // corto
      return { front: (
        <>
          <Path d="M32.2 43 C29.8 25 39.5 18.6 50 18.6 C61 18.6 70.2 25 67.8 43 C66.2 36 62.5 32.4 57.5 31 C54 33.2 46 33.2 42.5 31 C37.5 32.4 33.8 36 32.2 43 Z" fill={c} />
          {gloss('M40 25 Q50 20.5 60 25')}
          <Path d="M44 22 Q48 28 47 31 M54 21.5 Q58 27 57 31" stroke={d} strokeWidth={0.8} fill="none" opacity={0.4} />
        </>
      ) };
    case 1: // fade
      return { front: (
        <>
          <Path d="M33.6 41 C32.2 25 41 20.4 50 20.4 C59 20.4 67.8 25 66.4 41 C65.6 34.5 60.5 30 50 29.4 C39.5 30 34.4 34.5 33.6 41 Z" fill={c} />
          <Path d="M33 47 C32.2 42 32.8 38 34.2 34 L36.6 40 Z M67 47 C67.8 42 67.2 38 65.8 34 L63.4 40 Z" fill={c} opacity={0.35} />
          {gloss('M41 24.6 Q50 21 59 24.6')}
        </>
      ) };
    case 2: { // raya al medio, lacio
      if (!f) {
        const o = 'M50 17.4 C59.8 17.4 68 21.4 69.4 30.2 C70.2 36 70 41 69 46 C68.6 47.6 67 47.8 66.4 46.4 C66 42.4 65.2 38.2 63.4 34.8 C60.6 30 55.6 27 50 26.2 Z';
        return { front: hair(o, { gl: ['M53 18.8 C60 19.2 65.8 22.6 67.8 29'], st: ['M50.6 20 C56.4 20.8 62.4 24.4 65 32', 'M51 23.4 C55.4 24.2 59.8 27 62 31.6'] }) };
      }
      const o = 'M50 17.4 C60.4 17.4 69 21.8 70.2 31 C71.2 40 71.6 50 71.4 57.6 C71.2 62 68 64.4 64.8 63.4 C65.2 57 65.2 50 65.2 44.4 C65 39 62.8 34 59.4 31 C56.4 28.4 53 26.6 50 26.2 Z';
      return {
        tuck: true,
        back: <Path d="M30.6 40 C29.4 50 29.6 58 31.6 63.4 C36 66 64 66 68.4 63.4 C70.4 58 70.6 50 69.4 40 Z" fill={d} />,
        front: hair(o, { gl: ['M53 18.8 C60.6 19.2 67 23 69 31 M69.6 38 C70.2 46 70.2 52 69.6 58'], st: ['M50.6 20 C57 20.8 63 25 65 33', 'M51 23.4 C55.8 24.4 60 27.6 62 32.6'] }),
      };
    }
    case 3: { // raya al medio, ondulado
      if (!f) {
        const o = 'M50 17 C60.4 17 68.8 21.4 70.4 30.6 C71.4 36.6 69.4 40.6 70.4 44.6 C71.2 48 69.6 51 67.6 52.4 C65.6 53.6 64.6 51.8 65.2 49.6 C65.8 46.4 65.4 42 63.8 38 C61.8 33 56.6 28 50 26.6 Z';
        return { front: hair(o, { gl: ['M53 18.4 C60.4 18.8 66.6 22.6 68.6 30 C69.2 35 67 39 68 44'], st: ['M50.6 20 C56.4 21 62.4 25 64.6 32', 'M51 23.6 C55.2 24.8 59.2 27.8 61 32.4'] }) };
      }
      const o = 'M50 17 C60.6 17 69.4 21.6 70.8 31 C72 39 69.4 45 71.4 52 C73.2 58 70 62.6 72.4 68 C73.6 71.2 71 74.4 67.6 73.6 C64.4 72.8 64.8 68.6 65.8 64.6 C67 60 64.8 55.6 65.4 50.6 C65.8 46.4 65.4 41.8 63.4 37.4 C61 31.8 56 28 50 26.6 Z';
      return {
        tuck: true,
        back: <Path d="M30 40 C27.6 54 31 62 28.6 72 L71.4 72 C69 62 72.4 54 70 40 Z" fill={d} />,
        front: hair(o, { gl: ['M53 18.4 C60.6 18.8 67.4 22.8 69.4 31 M69.4 40 C68 46 70.4 52 70 58'], st: ['M50.6 20 C57 21 63 25.4 65 33', 'M69 48 C67.6 54 70.4 58 69 64'] }),
      };
    }
    case 4: { // largo liso
      const o = 'M50 17.4 C60.6 17.4 69.2 22 70.4 32 C71.2 42 72 56 73.4 72 C73.8 78 74 83 72.6 86 C70.2 87.4 66.8 87.4 64.8 86 C64.4 78 64.8 64 64.8 54 C64.8 46.6 64.6 41 62.6 36.6 C60.2 31.4 55.6 27.6 50 26.4 Z';
      return {
        tuck: true,
        back: <Path d="M30 38 C28.4 56 30 74 27 88 L73 88 C70 74 71.6 56 70 38 Z" fill={d} />,
        front: hair(o, { gl: ['M53 18.8 C60.6 19.2 67 23 69 31 M70.2 40 C70.8 54 71.6 68 72.2 80'], st: ['M50.6 20 C57 20.8 63 25 65 33', 'M67 44 C67.6 58 68 72 68.6 84'] }),
      };
    }
    case 5: { // largo ondulado, raya al medio
      const o = 'M50 17.4 C60.6 17.4 69.2 22 70.6 32 C71.8 41 69.6 48 71.6 56 C73.4 63 70.4 68 72.6 75 C74 80 73.4 85.6 69.6 86.4 C66.4 87 64.6 83.6 65.4 79.6 C66.2 75 64.2 71.6 64.8 66 C65.4 60 64.2 56 64.8 50 C65.2 44.4 64.8 40.4 62.8 36.4 C60.4 31.4 55.6 27.6 50 26.4 Z';
      return {
        tuck: true,
        back: <Path d="M30 38 C27 54 31.6 66 28 80 C27 86 29.6 90 34 90 L66 90 C70.4 90 73 86 72 80 C68.4 66 73 54 70 38 Z" fill={d} />,
        front: hair(o, { gl: ['M53 18.8 C60.6 19.2 67.4 23 69.6 32 M69.8 42 C68.6 50 71 56 70.4 64 C70 70 72 76 71.4 82'], st: ['M50.6 20 C57 20.8 63 25 65 33', 'M68 52 C67 60 69 66 68 74'] }),
      };
    }
    case 6: // rulos
      return { front: (
        <>
          <Path d="M32.6 43 C29 24 40 16.6 50 16.6 C60 16.6 71 24 67.4 43 C65.4 35 60 30.6 50 30.6 C40 30.6 34.6 35 32.6 43 Z" fill={c} />
          {curls([[33.2, 38.4, 6], [31.6, 30.4, 6.4], [35.4, 22.4, 7], [42, 18, 7.4], [50, 16.4, 8], [58, 18, 7.4], [64.6, 22.4, 7], [68.4, 30.4, 6.4], [66.8, 38.4, 6]])}
          {curls([[38.6, 32, 3.8], [44.4, 29.8, 4.2], [50.6, 29.2, 4.4], [56.6, 29.8, 4.2], [62, 32, 3.8]], 1)}
          {curls([[41, 23.4, 4.4], [50, 22.6, 4.8], [59, 23.4, 4.4]], 2)}
          <Path d="M37 22 Q41 18.6 45 20 M52 18.6 Q57 17.4 61 20 M63 27 Q66 28 67 31" stroke={l} strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.4} />
        </>
      ) };
    case 7: // rodete
      return { front: (
        <>
          <Circle cx={50} cy={14.5} r={7.5} fill={c} />
          <Path d="M43.5 16 Q50 20.6 56.5 16" stroke={d} strokeWidth={0.9} fill="none" opacity={0.6} />
          <Path d="M32.6 42 C30.6 25 39.6 20 50 20 C60.4 20 69.4 25 67.4 42 C65 34 59 29.8 50 29.8 C41 29.8 35 34 32.6 42 Z" fill={c} />
          {gloss('M40 25 Q50 21.4 60 25')}
        </>
      ) };
    case 8: // colita
      return {
        back: <Path d="M60 26 C78 22 84 42 77 60 C74.6 67 69.6 72 64.6 74 C69 64 69.6 52 62 40 Z" fill={d} />,
        front: (
          <>
            <Path d="M32.6 42 C30.6 25 39.6 20 50 20 C60.4 20 69.4 25 67.4 42 C65 34 59 29.8 50 29.8 C41 29.8 35 34 32.6 42 Z" fill={c} />
            <Circle cx={65.4} cy={27.6} r={2.6} fill="#FF5C6C" />
            {gloss('M40 25 Q50 21.4 60 25')}
          </>
        ),
      };
    case 9: // bob con flequillo
      return {
        tuck: true,
        back: <Path d="M30.4 40 C28.6 52 28.8 62 31 68 L69 68 C71.2 62 71.4 52 69.6 40 Z" fill={d} />,
        front: (
          <>
            {both('M50 33 C57 33.2 62 34.4 65.6 38', '#000', 2.2, 0.1, 'butt')}
            <Path d="M50 17.6 C60.6 17.6 69.4 23.4 70.4 33.6 C71.2 44 71.6 56 70.6 63.6 C70 67 66.6 68 63.4 66.6 C64.2 60 64.6 52 64.6 45.6 C64.4 41 63.6 38 62.4 35.6 C58 32.2 54 31.8 50 31.8 C46 31.8 42 32.2 37.6 35.6 C36.4 38 35.6 41 35.4 45.6 C35.4 52 35.8 60 36.6 66.6 C33.4 68 30 67 29.4 63.6 C28.4 56 28.8 44 29.6 33.6 C30.6 23.4 39.4 17.6 50 17.6 Z" fill={c} />
            <Path d="M53 19 C60.6 19.4 67 23.2 68.8 31 M70 40 C70.4 50 70.4 58 69.6 63" stroke={l} strokeWidth={1.7} strokeLinecap="round" fill="none" opacity={0.42} />
            <Path d="M40 32.6 Q44 29 47 31.8 M53 31.6 Q57 29.4 61 32.6 M33 46 C32.4 54 32.6 60 33.4 65" stroke={d} strokeWidth={0.75} strokeLinecap="round" fill="none" opacity={0.5} />
          </>
        ),
      };
    case 11: // hacia atrás
      return { front: (
        <>
          <Path d="M33.4 43 C30.8 25 40 18.2 50 18.2 C60 18.2 69.2 25 66.6 43 C65.6 36 62.4 30 57 27.6 C54 26.4 46 26.4 43 27.6 C37.6 30 34.4 36 33.4 43 Z" fill={c} />
          <Path d="M44 27.4 C42 23 44 20.6 46.4 19.6 M50 26.6 C49 22.6 50 20.4 52 19 M56 27.4 C57.6 23.4 56.6 21 54.4 19.8" stroke={d} strokeWidth={0.8} strokeLinecap="round" fill="none" opacity={0.5} />
          {gloss('M38 27 Q50 17.6 62 27')}
        </>
      ) };
    case 12: // copete
      return { front: (
        <>
          <Path d="M32.8 43 C30.4 28 35.6 19.6 43.6 17.4 C48 11.6 60.4 12.4 65.6 20.6 C69.4 27 68 36 67.2 43 C65.8 36 62.8 32 58.4 30.6 C55.6 29.8 52 31 48 30.2 C43 30.4 40 30.6 37.4 33 C35 35.2 33.6 38.6 32.8 43 Z" fill={c} />
          {gloss('M40 22 Q48 14.8 60 19')}
          <Path d="M44 29.6 Q45 22 49 18.4 M52 28.6 Q54 22 58 18.6" stroke={d} strokeWidth={0.8} strokeLinecap="round" fill="none" opacity={0.45} />
        </>
      ) };
    case 13: // rapado
      return { front: (
        <>
          <Path d="M33.6 42 C32.2 26 41 21 50 21 C59 21 67.8 26 66.4 42 C65 36 60 31.6 50 31.2 C40 31.6 35 36 33.6 42 Z" fill={c} opacity={0.5} />
          <Path d="M35 35 C37 27 43 23.6 50 23.6 C57 23.6 63 27 65 35" stroke={c} strokeWidth={0.6} fill="none" opacity={0.6} />
        </>
      ) };
    case 14: { // afro
      const ring = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return [50 + Math.cos(a) * 21.4, 28 + Math.sin(a) * 16.6, 8.2]; });
      return {
        back: (
          <>
            <Ellipse cx={50} cy={29} rx={25} ry={20} fill={d} />
            {curls(ring)}
            {curls([[38, 20, 8], [50, 15, 8.6], [62, 20, 8], [32, 31, 7.6], [68, 31, 7.6]], 1)}
          </>
        ),
        front: (
          <>
            <Path d="M33.4 41 C31 30 38 22.6 50 22.6 C62 22.6 69 30 66.6 41 C65.4 35.6 60 31 50 31 C40 31 34.6 35.6 33.4 41 Z" fill={c} />
            {curls([[40.6, 29.4, 4], [45.6, 27.6, 4.2], [50, 27, 4.4], [54.4, 27.6, 4.2], [59.4, 29.4, 4]], 2)}
            <Path d="M36 20 Q42 15 49 16.4 M56 15.8 Q63 15.6 67 21" stroke={l} strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.35} />
          </>
        ),
      };
    }
    case 15: // mullet
      return {
        tuck: true,
        back: <Path d="M30.6 40 C25.6 52 26.4 68 33 82 C36 79 39 75 41 71 L59 71 C61 75 64 79 67 82 C73.6 68 74.4 52 69.4 40 Z" fill={d} />,
        front: (
          <>
            <Path d="M32.4 47 C29 26 38.6 17.8 50 17.8 C61.4 17.8 71 26 67.6 47 C66.6 40 64 35 60 32.4 C56 33.6 52 31 50 29.6 C47 31.4 43 33.8 40 32.4 C36 35 33.4 40 32.4 47 Z" fill={c} />
            <Path d="M52 19.6 C60 19.8 66 23.6 67.4 31" stroke={l} strokeWidth={1.7} strokeLinecap="round" fill="none" opacity={0.42} />
            <Path d="M44 21.4 Q48 28 46.6 31 M55 21 Q58.6 26.6 57.4 30.6 M31.4 52 C30.4 60 31.6 66 34 72 M68.6 52 C69.6 60 68.4 66 66 72" stroke={d} strokeWidth={0.8} strokeLinecap="round" fill="none" opacity={0.45} />
          </>
        ),
      };
    default:
      return {};
  }
}

// ---------- Barba ----------
function Beard({ kind, c, skin }: { kind: number; c: string; skin: string }) {
  const d = dark(c, 0.15);
  if (kind === 1) {
    return (
      <>
        <Path d="M43.6 55 Q50 52 56.4 55 Q55 58 50 57.6 Q45 58 43.6 55 Z" fill={c} />
        <Ellipse cx={50} cy={63} rx={5.6} ry={4.4} fill={c} />
        <Ellipse cx={50} cy={58.6} rx={3.8} ry={1.7} fill={skin} />
      </>
    );
  }
  if (kind === 2) {
    return <Path d="M42 55.6 Q46 52 50 54.2 Q54 52 58 55.6 Q54 57 50 56 Q46 57 42 55.6 Z" fill={c} />;
  }
  if (kind === 3) {
    return <Path d="M33.4 47 C33.8 60.4 41 66.2 50 66.2 C59 66.2 66.2 60.4 66.6 47 C63 53 58 55 50 55 C42 55 37 53 33.4 47 Z" fill={c} opacity={0.38} />;
  }
  if (kind === 4) {
    return (
      <>
        <Path d="M33 45 C33 62 41 68.6 50 68.8 C59 68.6 67 62 67 45 C64.4 52 59 53.4 50 53.4 C41 53.4 35.6 52 33 45 Z" fill={c} />
        <Path d="M42 55.4 Q46 52.6 50 54.6 Q54 52.6 58 55.4 Q54 57.4 50 56.4 Q46 57.4 42 55.4 Z" fill={d} />
        <Ellipse cx={50} cy={59.2} rx={5.4} ry={2.2} fill={skin} />
      </>
    );
  }
  return null;
}

// ---------- Cabeza ----------
const FACE = {
  M: 'M33 38 C33 27 40 23.5 50 23.5 C60 23.5 67 27 67 38 L67 49 C67 59.5 60.4 65.8 50 65.8 C39.6 65.8 33 59.5 33 49 Z',
  F: 'M33.4 38 C33.4 27 40 23.5 50 23.5 C60 23.5 66.6 27 66.6 38 L66.6 47.5 C66.6 58 59 66.4 50 66.4 C41 66.4 33.4 58 33.4 47.5 Z',
};

function Eye({ x, cfg, flip }: { x: number; cfg: AvatarConfig; flip?: boolean }) {
  const iris = EYE_COLORS[cfg.eyes] ?? EYE_COLORS[1];
  const f = cfg.body === 1;
  const lid = '#1B1B22';
  const sx = flip ? -1 : 1;
  if (cfg.face === 2) {
    // ojos cerrados contentos
    return <Path d={`M${x - 3.4} 47 Q${x} ${43.6} ${x + 3.4} 47`} stroke={lid} strokeWidth={1.9} strokeLinecap="round" fill="none" />;
  }
  return (
    <G>
      <Ellipse cx={x} cy={46.6} rx={3.5} ry={cfg.face === 1 ? 2.5 : 2.9} fill="#fff" />
      <Circle cx={x} cy={46.8} r={2.4} fill={iris} />
      <Circle cx={x} cy={46.8} r={1.1} fill="#0B0B12" />
      <Circle cx={x + 0.9} cy={45.9} r={0.65} fill="#fff" />
      <Path d={`M${x - 3.7} 46.4 Q${x} ${43.2} ${x + 3.7} 46.4`} stroke={lid} strokeWidth={f ? 1.5 : 1.2} strokeLinecap="round" fill="none" />
      {f && <Path d={`M${x + sx * -3.7} 46.4 L${x + sx * -4.9} 45.2`} stroke={lid} strokeWidth={1.2} strokeLinecap="round" />}
    </G>
  );
}

function Face({ cfg, hair, skin }: { cfg: AvatarConfig; hair: string; skin: string }) {
  const f = cfg.body === 1;
  const brow = dark(hair, 0.1);
  const bw = f ? 1.5 : 2.3;
  const raised = cfg.face === 3;
  return (
    <G>
      <Ellipse cx={f ? 39.4 : 39} cy={54} rx={3.6} ry={2.1} fill="#FF6B7A" opacity={f ? 0.24 : 0.12} />
      <Ellipse cx={f ? 60.6 : 61} cy={54} rx={3.6} ry={2.1} fill="#FF6B7A" opacity={f ? 0.24 : 0.12} />
      {cfg.freckles === 1 && (
        <G fill={dark(skin, 0.3)} opacity={0.55}>
          {[[40, 52.4], [42.6, 53.8], [45, 51.6], [55, 51.6], [57.4, 53.8], [60, 52.4], [43, 50.6], [57, 50.6], [50, 50.4]].map((p, i) => <Circle key={i} cx={p[0]} cy={p[1]} r={0.62} />)}
        </G>
      )}
      <Eye x={43} cfg={cfg} />
      <Eye x={57} cfg={cfg} flip />
      <Path d={f ? 'M38.4 41.6 Q43 37.6 47.4 40.2' : 'M38.6 41 Q43 38.6 47.4 40.4'} stroke={brow} strokeWidth={bw} strokeLinecap="round" fill="none" />
      <Path d={raised ? (f ? 'M52.6 38.6 Q57 35.8 61.6 39.6' : 'M52.6 39 Q57 36.2 61.4 39.6') : (f ? 'M52.6 40.2 Q57 37.6 61.6 41.6' : 'M52.6 40.4 Q57 38.6 61.4 41')} stroke={brow} strokeWidth={bw} strokeLinecap="round" fill="none" />
      <Path d="M50 47.6 L48.4 52.6 Q50 54.1 51.8 52.8" stroke="#000" strokeOpacity={0.22} strokeWidth={1.1} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* boca */}
      {cfg.face === 0 && (f
        ? <Path d="M44.4 57.2 Q50 63 55.6 57.2 Q50 59.4 44.4 57.2 Z" fill="#fff" stroke="#C8475F" strokeWidth={1.5} strokeLinejoin="round" />
        : <Path d="M44 57 Q50 63.4 56 57 Q50 59.2 44 57 Z" fill="#fff" stroke="#1B1B22" strokeWidth={1.2} strokeLinejoin="round" />)}
      {cfg.face === 1 && <Path d="M45.6 58 L54.4 58" stroke={f ? '#C8475F' : '#1B1B22'} strokeWidth={f ? 2.1 : 1.8} strokeLinecap="round" />}
      {cfg.face === 2 && <Path d="M43.6 56.6 Q50 63.6 56.4 56.6" stroke={f ? '#C8475F' : '#1B1B22'} strokeWidth={f ? 2.1 : 1.8} strokeLinecap="round" fill="none" />}
      {cfg.face === 3 && <Path d="M45 58.4 Q51 59.6 56.4 55.8" stroke={f ? '#C8475F' : '#1B1B22'} strokeWidth={f ? 2.1 : 1.8} strokeLinecap="round" fill="none" />}
    </G>
  );
}

// ---------- Accesorios ----------
function HeadAcc({ kind, color }: { kind: number; color: string }) {
  const d = dark(color, 0.22);
  const ink = color === '#FFFFFF' ? '#C9CFDC' : d;
  if (kind === 1) {
    return (
      <>
        <Path d="M32.2 37.6 C38 29.6 62 29.6 67.8 37.6 L67.8 43 C62 35.6 38 35.6 32.2 43 Z" fill={color} stroke={ink} strokeWidth={0.9} strokeLinejoin="round" />
        <Path d="M36 34.4 Q50 30 64 34.4" stroke="#fff" strokeOpacity={color === '#FFFFFF' ? 0 : 0.35} strokeWidth={1} fill="none" strokeLinecap="round" />
      </>
    );
  }
  if (kind === 2) {
    return <Path d="M32.4 38.4 C38 31.8 62 31.8 67.6 38.4 L67.6 41.8 C62 35.4 38 35.4 32.4 41.8 Z" fill={color} stroke={ink} strokeWidth={0.8} strokeLinejoin="round" />;
  }
  if (kind === 3) {
    return (
      <>
        <Path d="M31.4 38 C30.4 20.5 40.6 14.6 50 14.6 C59.4 14.6 69.6 20.5 68.6 38 C60 34.4 40 34.4 31.4 38 Z" fill={color} stroke={ink} strokeWidth={0.8} />
        <Path d="M50 15 L50 34.6" stroke={ink} strokeWidth={0.7} opacity={0.6} />
        <Circle cx={50} cy={14.8} r={1.7} fill={d} />
        <Path d="M29.4 37.6 C38 33.6 62 33.6 70.6 37.6 C68.6 41 58.6 42.6 50 42.6 C41.4 42.6 31.4 41 29.4 37.6 Z" fill={d} />
        <Path d="M33 38.4 Q50 35 67 38.4" stroke="#fff" strokeOpacity={0.25} strokeWidth={0.8} fill="none" />
      </>
    );
  }
  if (kind === 4) {
    return (
      <>
        <Path d="M31 40.2 C29 17 71 17 69 40.2 C60 36.2 40 36.2 31 40.2 Z" fill={color} stroke={ink} strokeWidth={0.8} />
        <Path d="M30.6 35.4 C40 31 60 31 69.4 35.4 L69.8 41.2 C60 37 40 37 30.2 41.2 Z" fill={d} />
        <Path d="M38 33.4 L37.6 39 M44 32.2 L43.6 38 M50 31.8 L50 37.6 M56 32.2 L56.4 38 M62 33.4 L62.4 39" stroke="#000" strokeOpacity={0.18} strokeWidth={0.8} />
        <Circle cx={50} cy={20.2} r={4.4} fill={light(color, 0.2)} stroke={ink} strokeWidth={0.6} />
      </>
    );
  }
  return null;
}

function Glasses({ kind }: { kind: number }) {
  const fr = '#1B1B22';
  if (kind === 1) {
    return (
      <G stroke={fr} strokeWidth={1.3} fill="#9ad3ff" fillOpacity={0.14}>
        <Circle cx={43} cy={46.6} r={6.2} />
        <Circle cx={57} cy={46.6} r={6.2} />
        <Path d="M49.2 46 Q50 45 50.8 46 M36.8 45.6 L33.6 44.6 M63.2 45.6 L66.4 44.6" fill="none" />
      </G>
    );
  }
  if (kind === 2) {
    return (
      <G stroke={fr} strokeWidth={1.4} fill="#9ad3ff" fillOpacity={0.14}>
        <Rect x={36.2} y={42} width={13} height={9.2} rx={2.4} />
        <Rect x={50.8} y={42} width={13} height={9.2} rx={2.4} />
        <Path d="M49.2 45 L50.8 45 M36.2 44 L33.4 43 M63.8 44 L66.6 43" fill="none" />
      </G>
    );
  }
  if (kind === 3) {
    return (
      <G>
        <Path d="M35.6 43 L49.6 43 L48.8 49 Q47 52 43 52 Q38 52 36.4 48.6 Z" fill="#12141C" />
        <Path d="M64.4 43 L50.4 43 L51.2 49 Q53 52 57 52 Q62 52 63.6 48.6 Z" fill="#12141C" />
        <Path d="M49.6 43.8 L50.4 43.8 M35.6 43.6 L33.2 42.6 M64.4 43.6 L66.8 42.6" stroke="#12141C" strokeWidth={1.4} />
        <Path d="M38 45 L42 44.4 M54 44.4 L58 45" stroke="#fff" strokeOpacity={0.4} strokeWidth={0.9} strokeLinecap="round" />
      </G>
    );
  }
  if (kind === 4) {
    return (
      <G>
        <Path d="M34.4 43.6 C40 41 60 41 65.6 43.6 C65.6 49.6 61 52.6 56.6 52.2 C53 52 51.4 50 50 50 C48.6 50 47 52 43.4 52.2 C39 52.6 34.4 49.6 34.4 43.6 Z" fill="#3D9BFF" fillOpacity={0.42} stroke="#1B1B22" strokeWidth={1.3} strokeLinejoin="round" />
        <Path d="M38 44.4 L46 43.4" stroke="#fff" strokeOpacity={0.5} strokeWidth={1} strokeLinecap="round" />
      </G>
    );
  }
  return null;
}

function EarAcc({ kind }: { kind: number }) {
  if (kind === 1) {
    return (
      <G stroke="#FFC857" strokeWidth={1.2} fill="none">
        <Circle cx={32.6} cy={53} r={2.5} />
        <Circle cx={67.4} cy={53} r={2.5} />
      </G>
    );
  }
  if (kind === 2) {
    return (
      <G>
        <Path d="M31.4 46 C30 18 70 18 68.6 46" stroke="#2B3042" strokeWidth={3} strokeLinecap="round" fill="none" />
        <Path d="M31.4 46 C30 18 70 18 68.6 46" stroke="#fff" strokeOpacity={0.15} strokeWidth={0.9} strokeLinecap="round" fill="none" />
        <Rect x={28} y={43} width={6.4} height={13} rx={3.2} fill="#3A4157" />
        <Rect x={65.6} y={43} width={6.4} height={13} rx={3.2} fill="#3A4157" />
        <Rect x={28} y={43} width={3} height={13} rx={1.5} fill="#FF5C6C" />
        <Rect x={69} y={43} width={3} height={13} rx={1.5} fill="#FF5C6C" />
      </G>
    );
  }
  if (kind === 3) {
    return (
      <G fill="#E6ECF8">
        <Circle cx={32.8} cy={52.4} r={1.1} />
        <Circle cx={67.2} cy={52.4} r={1.1} />
        <Circle cx={33.6} cy={44.4} r={0.9} />
      </G>
    );
  }
  return null;
}

export function AvatarArt({ cfg: raw }: { cfg: AvatarConfig }) {
  const cfg = { ...defaultAvatar, ...raw };
  const f = cfg.body === 1;
  const skin = SKINS[cfg.skin] ?? SKINS[2];
  const hairC = HAIR_COLORS[cfg.hairColor] ?? HAIR_COLORS[0];
  const hp = hairParts(cfg.hair, hairC, f);
  const headC = ACC_COLORS[cfg.headColor] ?? ACC_COLORS[0];
  const shade = dark(skin, 0.14);
  const capLike = cfg.head === 3 || cfg.head === 4;
  const Ears = (
    <>
      <Ellipse cx={32.8} cy={47.4} rx={2.8} ry={4} fill={skin} />
      <Ellipse cx={67.2} cy={47.4} rx={2.8} ry={4} fill={skin} />
      <Ellipse cx={32.9} cy={47.6} rx={1.1} ry={2} fill={shade} opacity={0.7} />
      <Ellipse cx={67.1} cy={47.6} rx={1.1} ry={2} fill={shade} opacity={0.7} />
    </>
  );
  // con gorra o gorro el pelo de arriba queda tapado: solo se ve lo que sale por los costados y por abajo
  const front = capLike && hp.front ? (
    <G clipPath="url(#hairBelowCap)">{hp.front}</G>
  ) : hp.front;
  return (
    <G>
      <Defs>
        <ClipPath id="hairBelowCap"><Path d="M0 0 L30.2 0 L30.2 37 L69.8 37 L69.8 0 L100 0 L100 100 L0 100 Z" /></ClipPath>
      </Defs>
      {hp.back}
      <Torso cfg={cfg} />
      {/* cuello */}
      <Path d={f ? 'M44.2 57 L55.8 57 L56.6 72 Q50 77.4 43.4 72 Z' : 'M42.4 57 L57.6 57 L58.4 71.6 Q50 77 41.6 71.6 Z'} fill={skin} />
      <Path d={f ? 'M44.2 62 Q50 69.4 55.8 62 L55.8 57 L44.2 57 Z' : 'M42.4 62 Q50 70 57.6 62 L57.6 57 L42.4 57 Z'} fill={shade} opacity={0.75} />
      {Ears}
      {/* cabeza */}
      <Path d={FACE[f ? 'F' : 'M']} fill={skin} />
      <Path d={f ? 'M33.4 47.5 C33.4 58 41 66.4 50 66.4 C59 66.4 66.6 58 66.6 47.5 C62 62 38 62 33.4 47.5 Z' : 'M33 49 C33 59.5 39.6 65.8 50 65.8 C60.4 65.8 67 59.5 67 49 C63 61 37 61 33 49 Z'} fill={shade} opacity={0.3} />
      <Face cfg={cfg} hair={hairC} skin={skin} />
      <Beard kind={cfg.beard} c={hairC} skin={skin} />
      {front}
      {/* el pelo largo queda detrás de las orejas */}
      {hp.tuck && Ears}
      {cfg.head > 0 && <HeadAcc kind={cfg.head} color={headC} />}
      <Glasses kind={cfg.glasses} />
      <EarAcc kind={cfg.ear} />
    </G>
  );
}

export function Avatar({ cfg, size = 96, ring, ringWidth = 3, bg = true, round = true }: {
  cfg: AvatarConfig; size?: number; ring?: string; ringWidth?: number; bg?: boolean; round?: boolean;
}) {
  const bgc = BGS[cfg.bg] ?? BGS[0];
  return (
    <View style={{
      width: size, height: size, borderRadius: round ? size / 2 : size * 0.22, overflow: 'hidden',
      borderWidth: ring ? ringWidth : 0, borderColor: ring, backgroundColor: bg ? bgc : 'transparent',
    }}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        {bg && <Circle cx={50} cy={46} r={44} fill={light(bgc, 0.1)} opacity={0.5} />}
        <AvatarArt cfg={cfg} />
      </Svg>
    </View>
  );
}
