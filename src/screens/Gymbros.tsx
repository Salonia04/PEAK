import React, { useEffect, useMemo, useState } from 'react';
import { Share, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient as LG, Path, Rect, Stop, Text as SText } from 'react-native-svg';
import { EASE } from '../motion';
import { Gymbro, useStore } from '../store';
import { Avatar, BGS, OUTFITS, SKINS } from '../components/Avatar';
import { BodyMap } from '../components/BodyMap';
import { RankBadge, TierBadge } from '../components/badges';
import { PrimaryButton } from '../components/inputs';
import { Bar, Card, Icon, Press, Screen, SectionTitle, T } from '../components/ui';
import { EXERCISES, GROUPS, GroupId } from '../data/exercises';
import { bodyOf, fmt, levelOf, rankInfo, tierIndex } from '../lib/ranking';
import { summarize, liftsOf } from '../lib/share';
import { PARTS, bodyPersonal, finishedWeeks, makeGbCode, monthLabel, monthTally, myToday, myWeeks, parseGbCode, syncGymbros, weekOf, weekScore } from '../lib/gymbros';
import { C, SVG_FONT } from '../theme';
import { dayKey } from '../lib/ranking';

const ME = '#3D9BFF';
const THEM = '#FF8A3D';

// ---------------------------------------------------------------- La pulseada
/** Brazo de hierro: quien va ganando empuja las manos hacia el lado del otro. k = -1…1 (positivo: ganás vos). */
function Pulseada({ a, b, k }: { a: Gymbro['avatar']; b: Gymbro['avatar']; k: number }) {
  const { width } = useWindowDimensions();
  const W = Math.min(width - 36, 520);
  const H = W * 0.56;
  const sx = W / 340;
  const cx = 170 + k * 38;
  const cy = 64 + Math.abs(k) * 44;
  const E1 = { x: 108, y: 156 }, E2 = { x: 232, y: 156 };
  const skinA = SKINS[a.skin] ?? SKINS[2], skinB = SKINS[b.skin] ?? SKINS[2];
  const slA = OUTFITS[a.outfit] ?? ME, slB = OUTFITS[b.outfit] ?? THEM;
  const along = (E: { x: number; y: number }, t: number) => ({ x: E.x + (cx - E.x) * t, y: E.y + (cy - E.y) * t });
  const sA = along(E1, 0.3), sB = along(E2, 0.3);
  const shake = useSharedValue(0);
  useEffect(() => { shake.value = withRepeat(withSequence(withTiming(1, { duration: 70, easing: Easing.linear }), withTiming(-1, { duration: 70, easing: Easing.linear })), -1, true); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value * 1.2 * (0.4 + Math.abs(k)) }, { rotate: `${shake.value * 0.4}deg` }] }));
  const lead = k > 0.05 ? ME : k < -0.05 ? THEM : '#FFFFFF';
  return (
    <View style={{ width: W, height: H, alignSelf: 'center', borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
      <Svg width={W} height={H} viewBox="0 0 340 190.4" style={{ position: 'absolute' }}>
        <Defs>
          <LG id="bgA" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#12305A" /><Stop offset="0.5" stopColor="#0E1424" /><Stop offset="1" stopColor="#5A2D12" />
          </LG>
          <LG id="tb" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#222B42" /><Stop offset="1" stopColor="#0F1422" /></LG>
        </Defs>
        <Rect x="0" y="0" width="340" height="190.4" fill="url(#bgA)" />
        {/* luces */}
        <Circle cx="170" cy="96" r={70 + Math.abs(k) * 12} fill={lead} opacity={0.06} />
        <Circle cx="170" cy="96" r={44} fill={lead} opacity={0.07} />
        {/* mesa */}
        <Rect x="0" y="152" width="340" height="40" fill="url(#tb)" />
        <Line x1="0" y1="152" x2="340" y2="152" stroke="#3A4566" strokeWidth="2" />
        <Rect x="80" y="150" width="56" height="9" rx="4" fill="#2B3555" /><Rect x="204" y="150" width="56" height="9" rx="4" fill="#2B3555" />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, st]}>
        <Svg width={W} height={H} viewBox="0 0 340 190.4">
          {/* brazos de arriba (hombros fuera de cuadro) */}
          <Path d={`M ${E2.x + 52} 200 L ${E2.x} ${E2.y}`} stroke={slB} strokeWidth="34" strokeLinecap="round" />
          <Path d={`M ${E1.x - 52} 200 L ${E1.x} ${E1.y}`} stroke={slA} strokeWidth="34" strokeLinecap="round" />
          {/* brazo de él */}
          <Path d={`M ${E2.x} ${E2.y} L ${cx} ${cy}`} stroke={skinB} strokeWidth="25" strokeLinecap="round" />
          <Path d={`M ${E2.x} ${E2.y} L ${sB.x} ${sB.y}`} stroke={slB} strokeWidth="31" strokeLinecap="round" />
          {/* brazo mío */}
          <Path d={`M ${E1.x} ${E1.y} L ${cx} ${cy}`} stroke={skinA} strokeWidth="25" strokeLinecap="round" />
          <Path d={`M ${E1.x} ${E1.y} L ${sA.x} ${sA.y}`} stroke={slA} strokeWidth="31" strokeLinecap="round" />
          {/* manos */}
          <Circle cx={cx + 6} cy={cy} r="16" fill={skinB} />
          <Circle cx={cx - 6} cy={cy} r="16" fill={skinA} />
          <Path d={`M ${cx - 9} ${cy - 5} q 9 -6 18 0`} stroke="#00000033" strokeWidth="2" fill="none" strokeLinecap="round" />
          <Path d={`M ${cx - 9} ${cy + 2} q 9 -6 18 0`} stroke="#00000033" strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* chispas */}
          {[[-26, -22], [26, -24], [0, -32], [-36, 0], [36, -2]].map(([dx, dy], i) => (
            <G key={i}>
              <Line x1={cx + dx * 0.6} y1={cy + dy * 0.6} x2={cx + dx} y2={cy + dy} stroke={lead} strokeWidth="2.6" strokeLinecap="round" opacity={0.85} />
            </G>
          ))}
          <Path d={`M ${cx + 2} ${cy - 70} l -9 15 h 8 l -3 14 l 13 -19 h -8 z`} fill="#FFD24A" />
        </Svg>
      </Animated.View>
      <View style={{ position: 'absolute', left: 10 * sx, top: 10, alignItems: 'center' }}><Avatar cfg={a} size={50} ring={ME} ringWidth={3} /></View>
      <View style={{ position: 'absolute', right: 10 * sx, top: 10, alignItems: 'center' }}><Avatar cfg={b} size={50} ring={THEM} ringWidth={3} /></View>
    </View>
  );
}

function Tug({ me, them }: { me: number; them: number }) {
  const t = me + them;
  const pct = t > 0 ? me / t : 0.5;
  return (
    <View style={{ height: 14, borderRadius: 7, backgroundColor: THEM, overflow: 'hidden', flexDirection: 'row' }}>
      <View style={{ width: `${pct * 100}%`, backgroundColor: ME }} />
      <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, backgroundColor: '#FFFFFF66' }} />
    </View>
  );
}

function Duel({ label, hint, a, b, max }: { label: string; hint?: string; a: number; b: number; max: number }) {
  const aw = a > b + 0.05, bw = b > a + 0.05;
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T size={13} weight="900" color={aw ? ME : C.sub} style={{ width: 48 }}>{fmt(a)}</T>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T size={13} weight="800">{label}</T>
          {!!hint && <T size={10.5} color={C.mute} numberOfLines={1}>{hint}</T>}
        </View>
        <T size={13} weight="900" color={bw ? THEM : C.sub} style={{ width: 48, textAlign: 'right' }}>{fmt(b)}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 4, marginTop: 5 }}>
        <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.surface3, flexDirection: 'row', justifyContent: 'flex-end', overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(0, Math.min(100, (a / max) * 100))}%`, backgroundColor: ME, opacity: bw ? 0.55 : 1, borderRadius: 4 }} />
        </View>
        <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.surface3, overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(0, Math.min(100, (b / max) * 100))}%`, backgroundColor: THEM, opacity: aw ? 0.55 : 1, borderRadius: 4 }} />
        </View>
      </View>
    </View>
  );
}

const ago = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 2) return 'recién';
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return `hace ${d} ${d === 1 ? 'día' : 'días'}`;
};

// ---------------------------------------------------------------- Pantalla
export default function Gymbros() {
  const st = useStore();
  const { profile, gymbros, gbWeeks, medals } = st;
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [txt, setTxt] = useState('');
  const [err, setErr] = useState('');
  const [showCode, setShowCode] = useState(false);

  const gbId = useMemo(() => st.ensureGbId(), []);
  const mine = useMemo(() => myWeeks(useStore.getState(), 12), [st.workouts, st.activities, st.exHistory, st.scoreHistory, st.plan, st.weekActs, st.sportDays, st.closedDays]);
  const code = useMemo(() => makeGbCode(useStore.getState(), gbId), [mine, profile, st.bests, st.xp, gbId]);
  useEffect(() => { syncGymbros(); }, [gymbros, mine]);

  const g = gymbros.find((x) => x.id === sel) ?? null;

  const submit = () => {
    const r = parseGbCode(txt);
    if (!r) { setErr('Ese código no es válido. Tiene que empezar con PEAKG1. y pegarlo completo.'); return; }
    if (r.id === gbId) { setErr('Ese es tu propio código 😅. Pedile el suyo a tu gymbro.'); return; }
    st.addGymbro(r); setSel(r.id); setTxt(''); setErr(''); setAdding(false);
  };
  const share = async () => { try { await Share.share({ message: `Sumame como gymbro en PEAK 💪\nPegá este código en Gymbros → Agregar:\n${code}` }); } catch { /* cancelado */ } };

  const addBox = (
    <Animated.View entering={FadeInDown.duration(320).easing(EASE)} style={{ marginTop: 14, backgroundColor: C.surface, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.line }}>
      <T size={16} weight="900">{g ? `Actualizar a ${g.name}` : 'Sumá a un gymbro'}</T>
      <T size={13} color={C.sub} style={{ marginTop: 4, lineHeight: 18 }}>
        {g ? 'Pedile que te mande su código nuevo (desde su Gymbros) y pegalo acá: se actualiza su cuerpo y su semana. Los resultados que ya ganaron se conservan.' : 'Tu gymbro abre Gymbros en su app, toca “Compartir mi código” y te lo manda. Pegalo acá. Después le mandás el tuyo.'}
      </T>
      <TextInput value={txt} onChangeText={(t) => { setTxt(t); setErr(''); }} placeholder="Pegá el código PEAKG1.…" placeholderTextColor={C.mute} multiline
        style={{ marginTop: 12, minHeight: 64, backgroundColor: C.surface3, borderRadius: 14, padding: 12, color: C.text, fontSize: 13 }} />
      {!!err && <T size={12} color={C.danger} style={{ marginTop: 6 }}>{err}</T>}
      <View style={{ marginTop: 12 }}><PrimaryButton label={g ? 'Actualizar' : 'Agregar gymbro'} onPress={submit} disabled={txt.trim().length < 10} /></View>
    </Animated.View>
  );

  if (g) return <Detail g={g} mine={mine} onBack={() => { setSel(null); setAdding(false); setErr(''); }} adding={adding} setAdding={setAdding} addBox={addBox} />;

  const myMedals = medals.length;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <T size={30} weight="900">Gymbros</T>
          <T size={13} color={C.sub} style={{ marginTop: 2 }}>Pulseadas 1 vs 1 con tus amigos del gym</T>
        </View>
        {myMedals > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.gold + '22', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }}>
            <Icon name="trophy" size={18} color={C.gold} /><T size={14} weight="900" color={C.gold}>{myMedals}</T>
          </View>
        )}
      </View>

      {gymbros.length === 0 && (
        <Card delay={60} style={{ marginTop: 18, alignItems: 'center' }}>
          <Pulseada a={profile.avatar} b={{ ...profile.avatar, skin: 1, hair: 1, hairColor: 2, outfit: 2 }} k={0} />
          <T size={18} weight="900" style={{ marginTop: 14, textAlign: 'center' }}>¿Quién es más fuerte para su tamaño?</T>
          <T size={13} color={C.sub} style={{ marginTop: 6, textAlign: 'center', lineHeight: 19 }}>Sumá a un gymbro con su código. Cada semana se mide quién entrenó más parejo, avanzó más y rompió más récords, según el cuerpo y el plan de cada uno. El que gane más semanas en el mes se lleva una medalla.</T>
        </Card>
      )}

      {gymbros.map((x, i) => {
        const me = weekOf(new Date());
        const a = weekScore(mine[me], mine, me).total, b = weekScore(x.wk[me], x.wk, me).total;
        const s = summarize(bodyPersonal(x), x.lifts);
        const mm = medals.filter((m) => m.gb === x.id).length;
        const ahead = a > b + 0.5, behind = b > a + 0.5;
        return (
          <Animated.View key={x.id} entering={FadeInDown.delay(80 + i * 60).duration(360).easing(EASE)}>
            <Press onPress={() => setSel(x.id)} scale={0.98} style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 22, padding: 14, borderWidth: 1, borderColor: ahead ? ME + '66' : behind ? THEM + '66' : C.line }}>
              <Avatar cfg={x.avatar} size={58} ring={THEM} />
              <View style={{ flex: 1 }}>
                <T size={17} weight="900" numberOfLines={1}>{x.name}</T>
                <T size={12} color={C.sub}>Nv {levelOf(x.xp)} · {s.overall === 0 ? 'Sin rango' : s.rank.label}</T>
                <T size={12} weight="800" color={ahead ? ME : behind ? THEM : C.sub} style={{ marginTop: 3 }}>
                  {ahead ? `Vas ganando la semana · ${fmt(a)} a ${fmt(b)}` : behind ? `Te va ganando la semana · ${fmt(a)} a ${fmt(b)}` : 'Semana pareja'}
                </T>
              </View>
              {mm > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Icon name="trophy" size={15} color={C.gold} /><T size={13} weight="900" color={C.gold}>{mm}</T></View>}
              <RankBadge idx={s.rank.idx} div={s.rank.div} size={46} unranked={s.overall === 0} />
            </Press>
          </Animated.View>
        );
      })}

      <Press onPress={() => setAdding(!adding)} scale={0.97} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.primary + '88', paddingVertical: 16 }}>
        <Icon name="plus" size={20} color={C.primary2} /><T size={14} weight="800" color={C.primary2}>Agregar gymbro</T>
      </Press>
      {(adding || (gymbros.length === 0 && false)) && addBox}

      <SectionTitle>Tu código</SectionTitle>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.line }}>
        <T size={13} color={C.sub} style={{ lineHeight: 18 }}>Mandáselo a tu gymbro por WhatsApp. Incluye tu avatar, altura, peso, marcas y tus últimas semanas. Cuando entrenes más, mandale uno nuevo para que vea tu avance.</T>
        <View style={{ marginTop: 12 }}><PrimaryButton label="Compartir mi código" onPress={share} /></View>
        <Press onPress={() => setShowCode(!showCode)} style={{ alignItems: 'center', paddingTop: 12 }}>
          <T size={12} weight="800" color={C.primary2}>{showCode ? 'Ocultar código' : 'Ver el código para copiarlo'}</T>
        </Press>
        {showCode && <TextInput value={code} editable={false} multiline selectTextOnFocus style={{ marginTop: 8, backgroundColor: C.surface3, borderRadius: 12, padding: 10, color: C.sub, fontSize: 11, maxHeight: 120 }} />}
      </View>

      <SectionTitle>Cómo se gana</SectionTitle>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.line, gap: 10 }}>
        <T size={13} color={C.sub} style={{ lineHeight: 19 }}>Cada semana (lunes a domingo) cada uno suma hasta 100 puntos, medido contra su propio plan y su propio cuerpo — no importa cuánto pese ni cuántos días entrene:</T>
        {PARTS.map((p) => (
          <View key={p.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <T size={14} weight="900" color={C.primary2} style={{ width: 34 }}>{p.max}</T>
            <View style={{ flex: 1 }}><T size={13} weight="800">{p.label}</T><T size={11.5} color={C.sub}>{p.hint}</T></View>
          </View>
        ))}
        <T size={12} color={C.mute} style={{ lineHeight: 17 }}>Gana la semana quien tenga más puntos. A fin de mes, quien ganó más semanas se lleva una medalla para su perfil (y sube de nivel si le gana otra vez al mismo gymbro).</T>
      </View>
    </Screen>
  );
}

// ---------------------------------------------------------------- Detalle de un gymbro
function Detail({ g, mine, onBack, adding, setAdding, addBox }: { g: Gymbro; mine: ReturnType<typeof myWeeks>; onBack: () => void; adding: boolean; setAdding: (v: boolean) => void; addBox: React.ReactNode }) {
  const st = useStore();
  const { profile, bests, xp, gbWeeks, medals } = st;
  const wk = weekOf(new Date());
  const today = dayKey();

  const myLifts = useMemo(() => liftsOf(bests), [bests]);
  const me = useMemo(() => summarize(bodyPersonal(profile), myLifts), [profile, myLifts]);
  const them = useMemo(() => summarize(bodyPersonal(g), g.lifts), [g]);

  const ms = weekScore(mine[wk], mine, wk);
  const ts = weekScore(g.wk[wk], g.wk, wk);
  const k = Math.max(-1, Math.min(1, (ms.total - ts.total) / 40));
  const lead = ms.total - ts.total;

  const myDay = myToday(useStore.getState());
  const theirDay = g.td && g.td.day === today ? g.td : null;
  const stale = Date.now() - g.t > 36 * 3600 * 1000;

  const wins = GROUPS.filter((x) => me.groups[x.id] > them.groups[x.id] + 0.05).length;
  const losses = GROUPS.filter((x) => them.groups[x.id] > me.groups[x.id] + 0.05).length;
  const common = EXERCISES.filter((e) => e.kind === 'weight' && me.bests[e.id] && them.bests[e.id])
    .sort((a, b) => Math.max(them.bests[b.id].score, me.bests[b.id].score) - Math.max(them.bests[a.id].score, me.bests[a.id].score)).slice(0, 8);

  const saved = gbWeeks[g.id] ?? {};
  const rows = useMemo(() => {
    const live = finishedWeeks(mine, g);
    const map = new Map(live.map((r) => [r.wk, r]));
    for (const [w, r] of Object.entries(saved)) if (!map.has(w)) map.set(w, { wk: w, me: r.me, them: r.them, winner: Math.abs(r.me - r.them) < 1 ? 'draw' : r.me > r.them ? 'me' : 'them' });
    return [...map.values()].sort((a, b) => (a.wk < b.wk ? 1 : -1));
  }, [mine, g, saved]);
  const months = useMemo(() => monthTally(Object.fromEntries(rows.map((r) => [r.wk, { me: r.me, them: r.them }]))), [rows]);
  const curMonth = months.find((m) => !m.done);
  const myMedals = medals.filter((m) => m.gb === g.id);

  const hdr = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
      <Press onPress={onBack} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="left" size={20} /></Press>
      <View style={{ flex: 1 }}>
        <T size={22} weight="900" numberOfLines={1}>{profile.name || 'Vos'} vs {g.name}</T>
        <T size={12} color={stale ? C.gold : C.sub}>Su código: {ago(g.t)}{stale ? ' · pedile uno nuevo para ver su avance' : ''}</T>
      </View>
    </View>
  );

  const verdict = Math.abs(lead) < 1 ? 'Semana pareja: se define en el último entreno' : lead > 0 ? `Vas ganando la semana por ${fmt(lead)} puntos` : `${g.name} te lleva ${fmt(-lead)} puntos esta semana`;

  return (
    <Screen>
      {hdr}
      <Animated.View entering={FadeIn.duration(350)}>
        <Pulseada a={profile.avatar} b={g.avatar} k={k} />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <T size={34} weight="900" color={ME}>{fmt(ms.total)}</T>
            <T size={12} weight="800" color={C.sub} numberOfLines={1}>{profile.name || 'Vos'}</T>
          </View>
          <View style={{ alignItems: 'center' }}><T size={11} weight="900" color={C.mute} style={{ letterSpacing: 1.4 }}>ESTA SEMANA</T><T size={18} weight="900" color={C.mute}>VS</T></View>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <T size={34} weight="900" color={THEM}>{fmt(ts.total)}</T>
            <T size={12} weight="800" color={C.sub} numberOfLines={1}>{g.name}</T>
          </View>
        </View>
        <View style={{ marginTop: 10 }}><Tug me={ms.total} them={ts.total} /></View>
        <T size={13} weight="800" color={Math.abs(lead) < 1 ? C.sub : lead > 0 ? ME : THEM} style={{ marginTop: 8, textAlign: 'center' }}>{verdict}</T>
      </Animated.View>

      {/* Hoy */}
      <SectionTitle>Hoy</SectionTitle>
      <Card delay={60}>
        <Duel label="XP ganada hoy" a={myDay.x} b={theirDay?.x ?? 0} max={Math.max(100, myDay.x, theirDay?.x ?? 0)} />
        <Duel label="Series de hoy" a={myDay.sets} b={theirDay?.sets ?? 0} max={Math.max(10, myDay.sets, theirDay?.sets ?? 0)} />
        {!theirDay && <T size={11.5} color={C.mute}>De {g.name} no tengo datos de hoy: se actualizan con su código nuevo.</T>}
      </Card>

      {/* Semana */}
      <SectionTitle>La semana, parte por parte</SectionTitle>
      <Card delay={100}>
        {PARTS.map((p) => <Duel key={p.id} label={p.label} hint={p.hint} a={ms.parts[p.id]} b={ts.parts[p.id]} max={p.max} />)}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          {[{ n: profile.name || 'Vos', w: mine[wk], c: ME }, { n: g.name, w: g.wk[wk], c: THEM }].map((x) => (
            <View key={x.n} style={{ flex: 1, backgroundColor: C.surface2, borderRadius: 14, padding: 10 }}>
              <T size={11} weight="800" color={x.c} numberOfLines={1}>{x.n}</T>
              <T size={12} color={C.sub} style={{ marginTop: 2 }}>{x.w ? `${x.w.s} de ${x.w.r} días · ${fmt(x.w.v / 1000)} t · ${x.w.p} récords` : 'Sin datos'}</T>
            </View>
          ))}
        </View>
      </Card>

      {/* Cuerpos */}
      <SectionTitle>Cuerpo a cuerpo</SectionTitle>
      <Card delay={140}>
        <View style={{ flexDirection: 'row' }}>
          {[{ n: profile.name || 'Vos', s: me, c: ME, h: profile.height, w: profile.weight, lv: levelOf(xp) }, { n: g.name, s: them, c: THEM, h: g.height, w: g.weight, lv: levelOf(g.xp) }].map((x) => (
            <View key={x.n} style={{ flex: 1, alignItems: 'center' }}>
              <RankBadge idx={x.s.rank.idx} div={x.s.rank.div} size={54} unranked={x.s.overall === 0} />
              <T size={13} weight="900" color={x.c} style={{ marginTop: 2 }}>{x.s.overall === 0 ? 'Sin rango' : x.s.rank.label}</T>
              <T size={11} color={C.sub}>{x.h} cm · {x.w} kg · Nv {x.lv}</T>
              <View style={{ marginTop: 6 }}>
                <BodyMap width={64} glow={x.c} colors={Object.fromEntries(GROUPS.filter((gg) => x.s.groups[gg.id] > 0).map((gg) => [gg.id, rankInfo(x.s.groups[gg.id]).idx])) as Partial<Record<GroupId, number>>} />
              </View>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 10, alignItems: 'center', backgroundColor: C.surface2, borderRadius: 14, paddingVertical: 10 }}>
          <T size={13} weight="800" color={wins > losses ? ME : wins < losses ? THEM : C.sub}>
            {wins === losses ? `Parejos: ${wins} grupos para cada uno` : wins > losses ? `Le ganás en ${wins} de ${GROUPS.length} grupos` : `${g.name} te gana en ${losses} de ${GROUPS.length} grupos`}
          </T>
        </View>
        <T size={11} color={C.mute} style={{ marginTop: 8, lineHeight: 16 }}>Los rangos se miden contra el cuerpo de cada uno (altura y peso), así que es justo aunque pesen distinto.</T>
        <View style={{ marginTop: 14 }}>
          {GROUPS.map((x) => <Duel key={x.id} label={x.name} a={me.groups[x.id]} b={them.groups[x.id]} max={100} />)}
        </View>
      </Card>

      {common.length > 0 && (
        <>
          <SectionTitle>Tiers en común</SectionTitle>
          <View style={{ gap: 8 }}>
            {common.map((e) => {
              const a = me.bests[e.id], b = them.bests[e.id];
              return (
                <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: C.line }}>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TierBadge idx={tierIndex(a.score)} size={34} />
                    <T size={13} weight="900" color={a.score >= b.score ? ME : C.sub}>{fmt(a.raw)} kg</T>
                  </View>
                  <T size={12} weight="800" style={{ width: 96, textAlign: 'center' }} numberOfLines={2}>{e.name}</T>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                    <T size={13} weight="900" color={b.score > a.score ? THEM : C.sub}>{fmt(b.raw)} kg</T>
                    <TierBadge idx={tierIndex(b.score)} size={34} />
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}

      {/* Historial y medalla */}
      <SectionTitle>Semanas y medalla</SectionTitle>
      <Card delay={180}>
        {curMonth ? (
          <View style={{ alignItems: 'center', marginBottom: 12 }}>
            <T size={11} weight="800" color={C.mute} style={{ letterSpacing: 1.2 }}>{monthLabel(curMonth.month).toUpperCase()} · EN JUEGO</T>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 4 }}>
              <T size={30} weight="900" color={ME}>{curMonth.me}</T><T size={16} weight="900" color={C.mute}>–</T><T size={30} weight="900" color={THEM}>{curMonth.them}</T>
            </View>
            <T size={12} color={C.sub} style={{ textAlign: 'center' }}>Semanas ganadas. Quien llegue al cierre del mes con más se lleva la medalla (mínimo 2 semanas jugadas).</T>
          </View>
        ) : <T size={13} color={C.sub} style={{ marginBottom: 10, lineHeight: 18 }}>Todavía no hay semanas terminadas con los dos. Cuando cierre esta semana, se suma al marcador del mes.</T>}
        {rows.slice(0, 8).map((r) => (
          <View key={r.wk} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: 1, borderColor: C.line }}>
            <T size={12} color={C.sub} style={{ width: 86 }}>Sem. {r.wk.slice(8)}/{r.wk.slice(5, 7)}</T>
            <T size={14} weight="900" color={r.winner === 'me' ? ME : C.sub} style={{ width: 44 }}>{fmt(r.me)}</T>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.winner === 'me' ? ME : r.winner === 'them' ? THEM : C.mute }} />
            </View>
            <T size={14} weight="900" color={r.winner === 'them' ? THEM : C.sub} style={{ width: 44, textAlign: 'right' }}>{fmt(r.them)}</T>
          </View>
        ))}
        {months.filter((m) => m.done).map((m) => (
          <View key={m.month} style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface2, borderRadius: 14, padding: 10 }}>
            <Icon name="trophy" size={18} color={m.winner === 'me' && m.weeks >= 2 ? C.gold : C.mute} />
            <T size={13} weight="800" style={{ flex: 1 }}>{monthLabel(m.month)}: {m.me}–{m.them}</T>
            <T size={12} weight="900" color={m.winner === 'me' ? ME : m.winner === 'them' ? THEM : C.sub}>{m.winner === 'me' ? (m.weeks >= 2 ? '¡Medalla!' : 'Ganaste') : m.winner === 'them' ? `Ganó ${g.name}` : 'Empate'}</T>
          </View>
        ))}
        {myMedals.length > 0 && <T size={12} color={C.gold} weight="800" style={{ marginTop: 10, textAlign: 'center' }}>Ya le ganaste {myMedals.length} {myMedals.length === 1 ? 'mes' : 'meses'} a {g.name}. Mirá tus medallas en el Perfil.</T>}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <Press onPress={() => setAdding(!adding)} style={{ flex: 1, alignItems: 'center', backgroundColor: C.surface, borderRadius: 16, paddingVertical: 14, borderWidth: 1, borderColor: C.line }}>
          <T size={13} weight="800" color={C.primary2}>Actualizar con su código</T>
        </Press>
        <Press onPress={() => { st.removeGymbro(g.id); onBack(); }} style={{ alignItems: 'center', backgroundColor: C.surface, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 18, borderWidth: 1, borderColor: C.line }}>
          <T size={13} weight="800" color={C.danger}>Quitar</T>
        </Press>
      </View>
      {adding && addBox}
    </Screen>
  );
}
