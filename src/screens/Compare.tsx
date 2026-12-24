import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, Share, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE } from '../motion';
import { useStore, Rival } from '../store';
import { Avatar } from '../components/Avatar';
import { RankBadge, TierBadge } from '../components/badges';
import { Chip, Icon, Press, Segmented, T } from '../components/ui';
import { PrimaryButton } from '../components/inputs';
import { EXERCISES, GROUPS } from '../data/exercises';
import { STATS } from '../data/exercises';
import { bodyOf, fmt, levelOf, tierIndex } from '../lib/ranking';
import { bodyForRival, liftsOf, makeCode, parseCode, sampleRivals, summarize } from '../lib/share';
import { C, TIER_COLOR } from '../theme';

const ME = '#3D9BFF';
const THEM = '#FF8A3D';

function DuelBar({ a, b, name }: { a: number; b: number; name: string }) {
  const aw = a >= b;
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T size={13} weight="900" color={aw && a !== b ? ME : C.sub} style={{ width: 44 }}>{fmt(a)}</T>
        <T size={13} weight="800" color={C.text}>{name}</T>
        <T size={13} weight="900" color={!aw && a !== b ? THEM : C.sub} style={{ width: 44, textAlign: 'right' }}>{fmt(b)}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 4, marginTop: 5 }}>
        <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.surface3, flexDirection: 'row', justifyContent: 'flex-end', overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(0, Math.min(100, a))}%`, backgroundColor: ME, opacity: aw ? 1 : 0.55, borderRadius: 4 }} />
        </View>
        <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.surface3, overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(0, Math.min(100, b))}%`, backgroundColor: THEM, opacity: !aw || a === b ? 1 : 0.55, borderRadius: 4 }} />
        </View>
      </View>
    </View>
  );
}

export default function Compare({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const ins = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const bests = useStore((s) => s.bests);
  const xp = useStore((s) => s.xp);
  const rivals = useStore((s) => s.rivals);
  const addRival = useStore((s) => s.addRival);
  const removeRival = useStore((s) => s.removeRival);
  const [sel, setSel] = useState<string | null>(null);
  const [scale, setScale] = useState<'universal' | 'personal'>('universal');
  const [adding, setAdding] = useState(false);
  const [txt, setTxt] = useState('');
  const [err, setErr] = useState('');

  const rival: Rival | undefined = rivals.find((r) => r.id === sel) ?? rivals[0];
  const myLifts = useMemo(() => liftsOf(bests), [bests]);
  const me = useMemo(() => summarize(bodyOf({ ...profile, scale }), myLifts), [profile, myLifts, scale]);
  const them = useMemo(() => (rival ? summarize(bodyForRival(rival, scale), rival.lifts) : null), [rival, scale]);
  const code = useMemo(() => makeCode(profile, bests, xp), [profile, bests, xp]);

  const wins = them ? GROUPS.filter((g) => me.groups[g.id] > them.groups[g.id] + 0.05).length : 0;
  const losses = them ? GROUPS.filter((g) => them.groups[g.id] > me.groups[g.id] + 0.05).length : 0;
  const common = them ? EXERCISES.filter((e) => e.kind === 'weight' && me.bests[e.id] && them.bests[e.id]) : [];

  const submit = () => {
    const r = parseCode(txt);
    if (!r) { setErr('Ese código no es válido. Pedile a tu amigo que lo copie de nuevo.'); return; }
    addRival(r); setSel(r.id); setTxt(''); setErr(''); setAdding(false);
  };
  const share = async () => { try { await Share.share({ message: `Mi perfil en PEAK, comparate conmigo:\n${code}` }); } catch {} };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 }}>
          <View>
            <T size={26} weight="900">Comparar</T>
            <T size={13} color={C.sub}>Compará tu fuerza con otras personas</T>
          </View>
          <Press onPress={onClose} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          {/* rivales */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingVertical: 2 }}>
            {rivals.map((r) => {
              const on = rival?.id === r.id;
              return (
                <Press key={r.id} onPress={() => setSel(r.id)} scale={0.95} style={{ alignItems: 'center', padding: 8, borderRadius: 18, backgroundColor: on ? THEM + '22' : C.surface, borderWidth: 1.5, borderColor: on ? THEM : C.line, width: 84 }}>
                  <Avatar cfg={r.avatar} size={46} />
                  <T size={12} weight="800" style={{ marginTop: 6 }} numberOfLines={1}>{r.name}</T>
                </Press>
              );
            })}
            <Press onPress={() => setAdding(!adding)} scale={0.95} style={{ alignItems: 'center', justifyContent: 'center', padding: 8, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.primary + '88', width: 84 }}>
              <Icon name="plus" size={22} color={C.primary2} />
              <T size={12} weight="800" color={C.primary2} style={{ marginTop: 8 }}>Agregar</T>
            </Press>
          </ScrollView>

          {(adding || rivals.length === 0) && (
            <Animated.View entering={FadeInDown.duration(320).easing(EASE)} style={{ marginTop: 14, backgroundColor: C.surface, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.line }}>
              <T size={16} weight="900">Sumá a alguien</T>
              <T size={13} color={C.sub} style={{ marginTop: 4, lineHeight: 18 }}>Tu amigo abre Comparar en su app, toca “Compartir mi código” y te lo manda. Pegalo acá.</T>
              <TextInput value={txt} onChangeText={(t) => { setTxt(t); setErr(''); }} placeholder="Pegá el código PEAK1.…" placeholderTextColor={C.mute} multiline
                style={{ marginTop: 12, minHeight: 64, backgroundColor: C.surface3, borderRadius: 14, padding: 12, color: C.text, fontSize: 13 }} />
              {!!err && <T size={12} color={C.danger} style={{ marginTop: 6 }}>{err}</T>}
              <View style={{ marginTop: 12 }}><PrimaryButton label="Agregar rival" onPress={submit} disabled={txt.trim().length < 10} /></View>
              <Press onPress={() => { const s = sampleRivals(); s.forEach(addRival); setSel(s[0].id); setAdding(false); }} style={{ alignItems: 'center', paddingTop: 14 }}>
                <T size={13} weight="800" color={C.primary2}>O probá con 3 perfiles de ejemplo</T>
              </Press>
            </Animated.View>
          )}

          {rival && them && (
            <Animated.View key={rival.id + scale} entering={FadeIn.duration(300)}>
              <View style={{ marginTop: 16 }}>
                <Segmented options={[{ id: 'universal', label: 'Universal (kilos)' }, { id: 'personal', label: 'Según cuerpo' }]} value={scale} onChange={(v) => setScale(v as 'universal' | 'personal')} />
                <T size={12} color={C.sub} style={{ marginTop: 8, lineHeight: 17 }}>
                  {scale === 'universal'
                    ? 'Los dos medidos con la misma vara: kilos absolutos. Gana quien levanta más, sin importar el tamaño.'
                    : `Cada uno medido contra su propio cuerpo (${profile.height} cm / ${profile.weight} kg vs ${rival.height} cm / ${rival.weight} kg). Gana quien rinde más para su tamaño.`}
                </T>
              </View>

              {/* VS */}
              <View style={{ marginTop: 16, backgroundColor: C.surface, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: C.line }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Avatar cfg={profile.avatar} size={72} ring={ME} />
                    <T size={15} weight="900" style={{ marginTop: 8 }} numberOfLines={1}>{profile.name || 'Vos'}</T>
                    <T size={11} color={C.sub}>{profile.height} cm · {profile.weight} kg · Nv {levelOf(xp)}</T>
                    <View style={{ marginTop: 10 }}><RankBadge idx={me.rank.idx} div={me.rank.div} size={76} unranked={me.overall === 0} /></View>
                    <T size={13} weight="900" style={{ marginTop: 4 }}>{me.overall === 0 ? 'Sin rango' : me.rank.label}</T>
                    <T size={26} weight="900" color={ME}>{fmt(me.overall)}</T>
                  </View>
                  <View style={{ width: 44, alignItems: 'center', paddingTop: 22 }}>
                    <T size={20} weight="900" color={C.mute} style={{ letterSpacing: 1 }}>VS</T>
                  </View>
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Avatar cfg={rival.avatar} size={72} ring={THEM} />
                    <T size={15} weight="900" style={{ marginTop: 8 }} numberOfLines={1}>{rival.name}</T>
                    <T size={11} color={C.sub}>{rival.height} cm · {rival.weight} kg{rival.level ? ` · Nv ${rival.level}` : ''}</T>
                    <View style={{ marginTop: 10 }}><RankBadge idx={them.rank.idx} div={them.rank.div} size={76} unranked={them.overall === 0} /></View>
                    <T size={13} weight="900" style={{ marginTop: 4 }}>{them.overall === 0 ? 'Sin rango' : them.rank.label}</T>
                    <T size={26} weight="900" color={THEM}>{fmt(them.overall)}</T>
                  </View>
                </View>
                <View style={{ marginTop: 14, alignItems: 'center', backgroundColor: C.surface2, borderRadius: 14, paddingVertical: 10 }}>
                  <T size={14} weight="800" color={wins > losses ? ME : wins < losses ? THEM : C.sub}>
                    {wins === losses ? `Empate: ${wins} grupos para cada uno` : wins > losses ? `Le ganás en ${wins} de ${GROUPS.length} grupos` : `${rival.name} te gana en ${losses} de ${GROUPS.length} grupos`}
                  </T>
                </View>
              </View>

              <T size={19} weight="900" style={{ marginTop: 24, marginBottom: 12 }}>Por músculo</T>
              <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.line }}>
                {GROUPS.map((g) => <DuelBar key={g.id} name={g.name} a={me.groups[g.id]} b={them.groups[g.id]} />)}
              </View>

              <T size={19} weight="900" style={{ marginTop: 24, marginBottom: 12 }}>Stats</T>
              <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.line }}>
                {STATS.map((s) => <DuelBar key={s.id} name={s.name} a={me.stats[s.id]} b={them.stats[s.id]} />)}
              </View>

              {common.length > 0 && (
                <>
                  <T size={19} weight="900" style={{ marginTop: 24, marginBottom: 12 }}>Ejercicios en común</T>
                  <View style={{ gap: 8 }}>
                    {common.map((e) => {
                      const a = me.bests[e.id]; const b = them.bests[e.id];
                      return (
                        <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: C.line }}>
                          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <TierBadge idx={tierIndex(a.score)} size={36} />
                            <T size={14} weight="900" color={a.score >= b.score ? ME : C.sub}>{fmt(a.raw)} kg</T>
                          </View>
                          <T size={12} weight="800" style={{ width: 96, textAlign: 'center' }} numberOfLines={2}>{e.name}</T>
                          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                            <T size={14} weight="900" color={b.score > a.score ? THEM : C.sub}>{fmt(b.raw)} kg</T>
                            <TierBadge idx={tierIndex(b.score)} size={36} />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                  <T size={11} color={C.mute} style={{ marginTop: 8 }}>Los kilos son 1RM estimado. El tier depende de la escala elegida arriba.</T>
                </>
              )}

              {!rival.id.startsWith('demo-') ? null : <T size={11} color={C.mute} style={{ marginTop: 16 }}>Perfil de ejemplo.</T>}
              <Press onPress={() => { removeRival(rival.id); setSel(null); }} style={{ alignItems: 'center', marginTop: 12 }}>
                <T size={13} weight="700" color={C.danger}>Quitar a {rival.name}</T>
              </Press>
            </Animated.View>
          )}

          {/* mi código */}
          <View style={{ marginTop: 28, backgroundColor: C.surface, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.line }}>
            <T size={16} weight="900">Compartir mi código</T>
            <T size={13} color={C.sub} style={{ marginTop: 4, lineHeight: 18 }}>Mandáselo a quien quieras. Incluye tu avatar, altura, peso y tus marcas.</T>
            <View style={{ marginTop: 12, backgroundColor: C.surface3, borderRadius: 12, padding: 10 }}>
              <T size={11} color={C.sub} numberOfLines={3} style={{ fontVariant: ['tabular-nums'] }}>{code}</T>
            </View>
            <View style={{ marginTop: 12 }}><PrimaryButton label="Compartir" onPress={share} /></View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
