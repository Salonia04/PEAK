import { getAccount, useAcc } from '../lib/accounts';
import React, { useMemo, useState } from 'react';
import { EASE } from '../motion';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated, { FadeInDown, FadeInRight, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarConfig, Profile, defaultAvatarFor, defaultProfile, useStore } from '../store';
import { Chip, Count, Icon, Press, Segmented, T } from '../components/ui';
import { NumField, PrimaryButton, TextField } from '../components/inputs';
import { AvatarCreator } from '../components/AvatarCreator';
import { Avatar } from '../components/Avatar';
import { LevelBadge, RankBadge } from '../components/badges';
import { ACTIVITIES, GOALS } from '../lib/nutrition';
import { byId, cfgOf } from '../data/exercises';
import { Bests, bodyOf, groupScores, levelOf, overallScore, rankInfo, rawOf, scoreOf, startingXp } from '../lib/ranking';
import { C } from '../theme';

function Wrap({ children }: { children: React.ReactNode }) {
  return <Animated.View entering={FadeInRight.duration(320)} style={{ flex: 1 }}>{children}</Animated.View>;
}

const LIFTS = ['press_banca', 'sentadilla', 'peso_muerto', 'press_militar', 'curl_barra', 'dominadas'];

export default function Onboarding() {
  const ins = useSafeAreaInsets();
  const finish = useStore((s) => s.finishOnboarding);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>(() => ({ ...defaultProfile, ...useStore.getState().profile, name: useStore.getState().profile.name || getAccount(useAcc.getState().activeId ?? '')?.name || '' }));
  const [age, setAge] = useState('24');
  const [height, setHeight] = useState('175');
  const [weight, setWeight] = useState('75');
  const [lifts, setLifts] = useState<Record<string, { kg: string; reps: string }>>({});

  const prof: Profile = { ...p, age: +age || 24, height: +height || 175, weight: +weight || 75 };
  const liftList = useMemo(() => LIFTS.map((id) => ({ exId: id, kg: +(lifts[id]?.kg ?? 0) || 0, reps: +(lifts[id]?.reps ?? 0) || 0 })), [lifts]);

  const preview = useMemo(() => {
    const bests: Bests = {};
    for (const l of liftList) {
      const ex = byId(l.exId);
      if (ex.kind !== 'weight' || l.reps <= 0) continue;
      const raw = rawOf(ex, { kg: l.kg, reps: l.reps }, prof.weight);
      if (raw == null) continue;
      bests[l.exId] = { raw, score: scoreOf(ex, raw, bodyOf(prof), cfgOf(ex)), t: 0 };
    }
    const overall = overallScore(groupScores(bests));
    return { overall, rank: rankInfo(overall), level: levelOf(startingXp(overall)) };
  }, [liftList, prof.weight, prof.height, prof.sex]);

  const next = () => setStep((s) => s + 1);
  const back = () => setStep((s) => Math.max(0, s - 1));
  const canGo = step !== 1 || p.name.trim().length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={['#0F2A55', C.bg]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 360 }} />
      <KeyboardAvoidingView style={{ flex: 1, paddingTop: ins.top + 10 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {step > 0 && step < 4 && (
          <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Press onPress={back} style={{ padding: 6 }}><Icon name="left" size={24} /></Press>
            <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
              {[1, 2, 3].map((i) => (
                <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? C.primary : C.surface3 }} />
              ))}
            </View>
          </View>
        )}

        {step === 0 && (
          <Wrap>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }}>
              <Animated.View entering={ZoomIn.duration(380).easing(EASE).delay(100)}><RankBadge idx={5} div="I" size={190} /></Animated.View>
              <Animated.View entering={FadeInDown.delay(450).duration(380).easing(EASE)} style={{ alignItems: 'center', marginTop: 28 }}>
                <T size={44} weight="900" style={{ letterSpacing: 3 }}>PEAK</T>
                <T size={17} weight="600" color={C.sub} style={{ textAlign: 'center', marginTop: 8, lineHeight: 24 }}>
                  Registrá tus pesos, subí de rango en cada músculo y convertite en leyenda.
                </T>
              </Animated.View>
            </View>
            <Animated.View entering={FadeInDown.delay(800)} style={{ padding: 22, paddingBottom: ins.bottom + 22 }}>
              <PrimaryButton label="Empezar" onPress={next} />
            </Animated.View>
          </Wrap>
        )}

        {step === 1 && (
          <Wrap>
            <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
              <T size={30} weight="900">Contanos de vos</T>
              <T size={15} color={C.sub} style={{ marginTop: 6, marginBottom: 22 }}>Tu peso y tu altura ajustan los estándares de fuerza para que los tiers sean justos para tu cuerpo. También calculan tus metas de nutrición.</T>
              <TextField label="Nombre" value={p.name} onChange={(v) => setP({ ...p, name: v })} placeholder="Tu nombre" />
              <T size={12} weight="700" color={C.sub} style={{ marginTop: 18, marginBottom: 8, marginLeft: 4 }}>Sexo (ajusta los estándares de fuerza y tu avatar)</T>
              <Segmented options={[{ id: 'M', label: 'Hombre' }, { id: 'F', label: 'Mujer' }, { id: 'X', label: 'Otro' }]} value={p.sex} onChange={(v) => {
                const sex = v as Profile['sex'];
                const wasDefault = JSON.stringify(p.avatar) === JSON.stringify(defaultAvatarFor(p.sex));
                setP({ ...p, sex, avatar: wasDefault && sex !== 'X' ? defaultAvatarFor(sex) : { ...p.avatar, body: sex === 'F' ? 1 : sex === 'M' ? 0 : p.avatar.body } });
              }} />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <NumField label="Edad" value={age} onChange={setAge} unit="años" />
                <NumField label="Altura" value={height} onChange={setHeight} unit="cm" />
                <NumField label="Peso" value={weight} onChange={setWeight} unit="kg" />
              </View>
              <T size={12} weight="700" color={C.sub} style={{ marginTop: 20, marginBottom: 8, marginLeft: 4 }}>Objetivo</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
                {GOALS.map((g) => <Chip key={g.id} label={g.name} active={p.goal === g.id} onPress={() => setP({ ...p, goal: g.id })} />)}
              </View>
              <T size={12} weight="700" color={C.sub} style={{ marginTop: 14, marginBottom: 8, marginLeft: 4 }}>Actividad semanal</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
                {ACTIVITIES.map((g) => <Chip key={g.id} label={g.name} active={p.activity === g.id} onPress={() => setP({ ...p, activity: g.id })} />)}
              </View>
            </ScrollView>
            <View style={{ padding: 22, paddingBottom: ins.bottom + 22 }}><PrimaryButton label="Continuar" onPress={next} disabled={!canGo} /></View>
          </Wrap>
        )}

        {step === 2 && (
          <Wrap>
            <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 30 }}>
              <T size={30} weight="900">Creá tu avatar</T>
              <T size={15} color={C.sub} style={{ marginTop: 6, marginBottom: 20 }}>Va a ser tu cara en el perfil. Después lo podés cambiar.</T>
              <AvatarCreator value={p.avatar} onChange={(a: AvatarConfig) => setP({ ...p, avatar: a })} />
            </ScrollView>
            <View style={{ padding: 22, paddingBottom: ins.bottom + 22 }}><PrimaryButton label="Continuar" onPress={next} /></View>
          </Wrap>
        )}

        {step === 3 && (
          <Wrap>
            <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
              <T size={30} weight="900">¿Cuánto levantás hoy?</T>
              <T size={15} color={C.sub} style={{ marginTop: 6, marginBottom: 18 }}>
                Cargá tu mejor serie reciente de lo que hagas. Con eso arrancás en un rango y nivel acordes. Podés dejar vacío lo que no hagas.
              </T>
              {LIFTS.map((id, i) => {
                const ex = byId(id);
                const v = lifts[id] ?? { kg: '', reps: '' };
                return (
                  <Animated.View key={id} entering={FadeInDown.delay(i * 60)} style={{ marginBottom: 12 }}>
                    <View style={{ backgroundColor: C.surface, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: C.line }}>
                      <T size={15} weight="800" style={{ marginBottom: 10 }}>{ex.name}</T>
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <NumField value={v.kg} onChange={(t) => setLifts({ ...lifts, [id]: { ...v, kg: t } })} unit={ex.kind === 'weight' && ex.bw ? 'kg extra' : 'kg'} />
                        <NumField value={v.reps} onChange={(t) => setLifts({ ...lifts, [id]: { ...v, reps: t } })} unit="reps" />
                      </View>
                    </View>
                  </Animated.View>
                );
              })}
            </ScrollView>
            <View style={{ padding: 22, paddingBottom: ins.bottom + 22 }}><PrimaryButton label="Ver mi rango" onPress={next} /></View>
          </Wrap>
        )}

        {step === 4 && (
          <Wrap>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }}>
              <Animated.View entering={FadeInDown.duration(380).easing(EASE)}><Avatar cfg={p.avatar} size={96} ring={C.primary} /></Animated.View>
              <T size={22} weight="800" style={{ marginTop: 12 }}>¡Hola, {p.name || 'campeón'}!</T>
              <T size={14} color={C.sub} style={{ marginTop: 2 }}>Tu punto de partida</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22, marginTop: 28 }}>
                <Animated.View entering={ZoomIn.duration(380).easing(EASE).delay(300)} style={{ alignItems: 'center' }}>
                  <RankBadge idx={preview.rank.idx} div={preview.rank.div} size={130} unranked={preview.overall === 0} />
                  <T size={18} weight="900" style={{ marginTop: 8 }}>{preview.overall === 0 ? 'Sin rango' : preview.rank.label}</T>
                  <T size={12} color={C.sub}>Rango general</T>
                </Animated.View>
                <Animated.View entering={ZoomIn.duration(380).easing(EASE).delay(550)} style={{ alignItems: 'center' }}>
                  <LevelBadge level={preview.level} size={130} />
                  <T size={18} weight="900" style={{ marginTop: 8 }}>Nivel {preview.level}</T>
                  <T size={12} color={C.sub}>Nivel inicial</T>
                </Animated.View>
              </View>
              <T size={14} color={C.sub} style={{ textAlign: 'center', marginTop: 28, lineHeight: 21 }}>
                Cada entrenamiento que finalices va a subir tu experiencia, tus rangos por músculo y tus tiers.
              </T>
            </View>
            <View style={{ padding: 22, paddingBottom: ins.bottom + 22 }}>
              <PrimaryButton label="Entrar a PEAK" onPress={() => finish(prof, liftList)} />
            </View>
          </Wrap>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
