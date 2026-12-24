import React, { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { EASE } from '../motion';
import { randomPhrase } from '../data/phrases';
import { T } from './ui';
import { C } from '../theme';

// una frase por apertura de la app (y otra distinta si volvés a abrirla desde segundo plano)
let current = randomPhrase();

/** Cartel de frase motivacional: aparece cuando no estás en tu mejor momento (si estás en tu peak sale ese cartel). */
export function MotivationCard() {
  const [phrase, setPhrase] = useState(current);
  useEffect(() => {
    let was: string = AppState.currentState ?? 'active';
    const sub = AppState.addEventListener('change', (st) => {
      if (was.match(/inactive|background/) && st === 'active') { current = randomPhrase(); setPhrase(current); }
      was = st;
    });
    return () => sub.remove();
  }, []);
  return (
    <Animated.View entering={FadeInDown.duration(420).easing(EASE)} style={{ marginTop: 16, borderRadius: 24, overflow: 'hidden', borderWidth: 1.5, borderColor: C.primary + '55' }}>
      <LinearGradient colors={[C.primary + '30', C.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 18 }}>
        <T size={11} weight="900" color={C.primary2} style={{ letterSpacing: 2.2 }}>PARA HOY</T>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          <T size={40} weight="900" color={C.primary + 'AA'} style={{ lineHeight: 40, marginTop: -2 }}>“</T>
          <T size={19} weight="800" style={{ flex: 1, lineHeight: 26 }}>{phrase}</T>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}
