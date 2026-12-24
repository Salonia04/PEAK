import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AvatarConfig } from '../store';
import {
  ACC_COLORS, Avatar, BEARD_NAMES, BGS, BODY_NAMES, EAR_NAMES, EYE_COLORS, EYE_NAMES, FACE_NAMES, GLASSES_NAMES, HAIR_COLORS,
  HAIR_NAMES, HEAD_NAMES, OUTFITS, SKINS, TOP_NAMES,
} from './Avatar';
import { Chip, Press, Segmented, T } from './ui';
import { C } from '../theme';

function Swatches({ colors, value, onPick }: { colors: string[]; value: number; onPick: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {colors.map((c, i) => (
        <Press key={i} onPress={() => onPick(i)} scale={0.9} style={{
          width: 38, height: 38, borderRadius: 19, backgroundColor: c,
          borderWidth: value === i ? 3 : 1, borderColor: value === i ? '#fff' : C.line,
        }}>
          <View />
        </Press>
      ))}
    </View>
  );
}
function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 18 }}>
      <T size={12} weight="800" color={C.sub} style={{ marginBottom: 10, letterSpacing: 0.6 }}>{title.toUpperCase()}</T>
      {children}
    </View>
  );
}
function Chips({ names, value, onPick }: { names: string[]; value: number; onPick: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
      {names.map((n, i) => <Chip key={n} label={n} active={value === i} onPress={() => onPick(i)} />)}
    </View>
  );
}

const TABS = [
  { id: 'cuerpo', label: 'Cuerpo' },
  { id: 'pelo', label: 'Pelo' },
  { id: 'cara', label: 'Cara' },
  { id: 'estilo', label: 'Estilo' },
];

export function AvatarCreator({ value, onChange }: { value: AvatarConfig; onChange: (v: AvatarConfig) => void }) {
  const [tab, setTab] = useState('cuerpo');
  const set = (patch: Partial<AvatarConfig>) => onChange({ ...value, ...patch });
  return (
    <View>
      <View style={{ alignItems: 'center' }}>
        <Avatar cfg={value} size={176} ring={C.primary} ringWidth={4} />
      </View>
      <View style={{ marginTop: 18 }}>
        <Segmented options={TABS} value={tab} onChange={setTab} />
      </View>
      <Animated.View key={tab} entering={FadeIn.duration(200)}>
        {tab === 'cuerpo' && (
          <>
            <Row title="Cuerpo">
              <Segmented options={BODY_NAMES.map((n, i) => ({ id: String(i), label: n }))} value={String(value.body)} onChange={(v) => set({ body: +v as 0 | 1 })} />
            </Row>
            <Row title="Piel"><Swatches colors={SKINS} value={value.skin} onPick={(i) => set({ skin: i })} /></Row>
            <Row title="Ropa"><Chips names={TOP_NAMES} value={value.top} onPick={(i) => set({ top: i })} /></Row>
            <Row title="Color de la ropa"><Swatches colors={OUTFITS} value={value.outfit} onPick={(i) => set({ outfit: i })} /></Row>
            <Row title="Fondo"><Swatches colors={BGS} value={value.bg} onPick={(i) => set({ bg: i })} /></Row>
          </>
        )}
        {tab === 'pelo' && (
          <>
            <Row title="Peinado"><Chips names={HAIR_NAMES} value={value.hair} onPick={(i) => set({ hair: i })} /></Row>
            <Row title="Color de pelo"><Swatches colors={HAIR_COLORS} value={value.hairColor} onPick={(i) => set({ hairColor: i })} /></Row>
            <Row title="Barba"><Chips names={BEARD_NAMES} value={value.beard} onPick={(i) => set({ beard: i })} /></Row>
          </>
        )}
        {tab === 'cara' && (
          <>
            <Row title={`Color de ojos · ${EYE_NAMES[value.eyes]}`}><Swatches colors={EYE_COLORS} value={value.eyes} onPick={(i) => set({ eyes: i })} /></Row>
            <Row title="Expresión"><Chips names={FACE_NAMES} value={value.face} onPick={(i) => set({ face: i })} /></Row>
            <Row title="Pecas"><Chips names={['No', 'Sí']} value={value.freckles} onPick={(i) => set({ freckles: i })} /></Row>
          </>
        )}
        {tab === 'estilo' && (
          <>
            <Row title="Cabeza"><Chips names={HEAD_NAMES} value={value.head} onPick={(i) => set({ head: i })} /></Row>
            {value.head > 0 && <Row title="Color"><Swatches colors={ACC_COLORS} value={value.headColor} onPick={(i) => set({ headColor: i })} /></Row>}
            <Row title="Anteojos"><Chips names={GLASSES_NAMES} value={value.glasses} onPick={(i) => set({ glasses: i })} /></Row>
            <Row title="Orejas"><Chips names={EAR_NAMES} value={value.ear} onPick={(i) => set({ ear: i })} /></Row>
          </>
        )}
      </Animated.View>
    </View>
  );
}
