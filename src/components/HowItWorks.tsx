import React, { useState } from 'react';
import { Modal, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Press, T } from './ui';
import { PrimaryButton } from './inputs';
import { C } from '../theme';

const STEPS = [
  { e: '🏋️', t: 'Entrená y anotá', d: 'En la pestaña del medio cargás tus ejercicios, kilos y repeticiones. Al terminar, tocás "Finalizar".' },
  { e: '🏅', t: 'Subís de rango', d: 'Cada ejercicio te da un tier (E a SSS) y cada músculo un rango (Hierro a Leyenda). Se calcula según tu peso y altura, así es justo para vos.' },
  { e: '🧠', t: 'El entrenador te guía', d: 'Te arma el plan de la semana y cada semana te propone una meta: igualar tu marca, hacer más repeticiones con menos peso, y romper tu récord.' },
  { e: '🍎', t: 'Comé y seguí tu racha', d: 'En Nutrición elegís lo que comés y ves si te alcanza. Entrenar seguido suma racha y experiencia.' },
];

export function HowItWorks({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const ins = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const s = STEPS[i];
  const last = i === STEPS.length - 1;
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000C', justifyContent: 'center', padding: 22, paddingTop: ins.top + 22 }}>
        <Animated.View key={i} entering={FadeIn.duration(250)} style={{ backgroundColor: C.surface, borderRadius: 28, padding: 24, borderWidth: 1, borderColor: C.line, alignItems: 'center' }}>
          <T size={56}>{s.e}</T>
          <T size={22} weight="900" style={{ marginTop: 12, textAlign: 'center' }}>{s.t}</T>
          <T size={15} color={C.sub} style={{ marginTop: 10, textAlign: 'center', lineHeight: 22 }}>{s.d}</T>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 20 }}>
            {STEPS.map((_, k) => <View key={k} style={{ width: k === i ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: k === i ? C.primary : C.surface3 }} />)}
          </View>
          <View style={{ alignSelf: 'stretch', marginTop: 22 }}>
            <PrimaryButton label={last ? 'ENTENDIDO' : 'SIGUIENTE'} onPress={() => { if (last) { setI(0); onClose(); } else setI(i + 1); }} />
          </View>
          {!last && <Press onPress={() => { setI(0); onClose(); }} style={{ paddingTop: 14 }}><T size={13} weight="700" color={C.mute}>Saltar</T></Press>}
        </Animated.View>
      </View>
    </Modal>
  );
}
