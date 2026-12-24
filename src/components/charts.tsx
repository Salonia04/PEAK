import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polygon, Stop, Text as SText } from 'react-native-svg';
import { C, SVG_FONT } from '../theme';
import { T } from './ui';

const APath = Animated.createAnimatedComponent(Path);
const AG = Animated.createAnimatedComponent(G);

export function LineChart({ data, height = 150, color = C.primary, unit = '', labels }: {
  data: { x: number; y: number }[]; height?: number; color?: string; unit?: string; labels?: boolean;
}) {
  const [w, setW] = useState(0);
  const gid = useRef(`lc${Math.random().toString(36).slice(2, 8)}`).current;
  const prog = useSharedValue(0);
  const pad = { l: 8, r: 8, t: 14, b: 22 };
  const pts = useMemo(() => {
    if (!data.length || !w) return [] as { x: number; y: number; v: number }[];
    const xs = data.map((d) => d.x), ys = data.map((d) => d.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (y1 - y0 < 1e-6) { y0 -= 1; y1 += 1; }
    const span = y1 - y0;
    y0 -= span * 0.15; y1 += span * 0.15;
    return data.map((d) => ({
      x: pad.l + (x1 === x0 ? 0.5 : (d.x - x0) / (x1 - x0)) * (w - pad.l - pad.r),
      y: pad.t + (1 - (d.y - y0) / (y1 - y0)) * (height - pad.t - pad.b),
      v: d.y,
    }));
  }, [data, w, height]);

  // curva suave (Catmull-Rom -> Bezier)
  const path = useMemo(() => {
    if (pts.length === 0) return { line: '', area: '', len: 1 };
    if (pts.length === 1) return { line: `M${pts[0].x} ${pts[0].y} L${pts[0].x + 0.1} ${pts[0].y}`, area: '', len: 1 };
    let d = `M${pts[0].x} ${pts[0].y}`;
    let len = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
      const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`;
      len += Math.hypot(p2.x - p1.x, p2.y - p1.y) * 1.15;
    }
    const last = pts[pts.length - 1], first = pts[0];
    return { line: d, area: `${d} L${last.x} ${height - pad.b} L${first.x} ${height - pad.b} Z`, len: Math.max(len, 1) };
  }, [pts, height]);

  useEffect(() => {
    prog.value = 0;
    prog.value = withDelay(100, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [path.line]);
  const aprops = useAnimatedProps(() => ({ strokeDashoffset: path.len * (1 - prog.value) }));
  const areaProps = useAnimatedProps(() => ({ opacity: prog.value }));
  const last = pts[pts.length - 1];

  return (
    <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && pts.length > 0 && (
        <Svg width={w} height={height}>
          <Defs>
            <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.35} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[0.25, 0.5, 0.75].map((k) => (
            <Line key={k} x1={pad.l} x2={w - pad.r} y1={pad.t + k * (height - pad.t - pad.b)} y2={pad.t + k * (height - pad.t - pad.b)} stroke={C.line} strokeDasharray="3 5" strokeWidth={1} />
          ))}
          {path.area ? <APath d={path.area} fill={`url(#${gid})`} animatedProps={areaProps} /> : null}
          <APath d={path.line} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${path.len}`} animatedProps={aprops} />
          {last && (
            <>
              <Circle cx={last.x} cy={last.y} r={7} fill={color} opacity={0.25} />
              <Circle cx={last.x} cy={last.y} r={4} fill="#fff" stroke={color} strokeWidth={2} />
              {labels !== false && (
                <SText fontFamily={SVG_FONT} x={Math.min(w - 20, Math.max(20, last.x))} y={Math.max(10, last.y - 12)} fontSize="12" fontWeight="800" fill={C.text} textAnchor="middle">
                  {Math.round(last.v * 10) / 10}{unit}
                </SText>
              )}
            </>
          )}
        </Svg>
      )}
    </View>
  );
}

/** Radar de 6 ejes para stats */
export function Radar({ values, labels, colors, size = 240 }: { values: number[]; labels: string[]; colors?: string[]; size?: number }) {
  const W = size + 90; // ancho extra para que las etiquetas de los costados no se corten
  const cx = W / 2, cy = size / 2, R = size / 2 - 40;
  const n = values.length;
  const ang = (i: number) => (-90 + (360 / n) * i) * (Math.PI / 180);
  const pt = (i: number, k: number) => `${(cx + R * k * Math.cos(ang(i))).toFixed(1)},${(cy + R * k * Math.sin(ang(i))).toFixed(1)}`;
  const poly = values.map((v, i) => pt(i, Math.max(0.04, v / 100))).join(' ');
  const scale = useSharedValue(0);
  useEffect(() => { scale.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.back(1.4)) }); }, []);
  const props = useAnimatedProps(() => ({ opacity: scale.value }));
  return (
    <Svg width={W} height={size}>
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <Polygon key={k} points={values.map((_, i) => pt(i, k)).join(' ')} fill="none" stroke={C.line} strokeWidth={1} />
      ))}
      {values.map((_, i) => <Line key={i} x1={cx} y1={cy} x2={cx + R * Math.cos(ang(i))} y2={cy + R * Math.sin(ang(i))} stroke={C.line} strokeWidth={1} />)}
      <AG animatedProps={props} origin={`${cx}, ${cy}`}>
        <Polygon points={poly} fill={C.primary} fillOpacity={0.28} stroke={C.primary2} strokeWidth={2.5} strokeLinejoin="round" />
        {values.map((v, i) => {
          const [x, y] = pt(i, Math.max(0.04, v / 100)).split(',').map(Number);
          return <Circle key={i} cx={x} cy={y} r={4} fill={colors?.[i] ?? C.primary2} stroke={C.bg} strokeWidth={2} />;
        })}
      </AG>
      {labels.map((l, i) => {
        const co = Math.cos(ang(i));
        const x = cx + (R + 14) * co;
        const y = cy + (R + 16) * Math.sin(ang(i));
        // los de los costados se alinean hacia afuera para que no se corten en el borde
        const anchor = co > 0.35 ? 'start' : co < -0.35 ? 'end' : 'middle';
        return (
          <SText fontFamily={SVG_FONT} key={l} x={x} y={y + 4} fontSize="12" fontWeight="700" fill={C.sub} textAnchor={anchor}>{l}</SText>
        );
      })}
    </Svg>
  );
}

export function MiniBars({ data, max, color = C.primary, height = 60, highlight }: { data: number[]; max?: number; color?: string; height?: number; highlight?: number }) {
  const m = max ?? Math.max(1, ...data);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 6 }}>
      {data.map((v, i) => (
        <View key={i} style={{ flex: 1, height: Math.max(4, (v / m) * height), borderRadius: 6, backgroundColor: i === highlight ? color : color + '66' }} />
      ))}
    </View>
  );
}

export { T };
