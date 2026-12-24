import React, { useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../store';
import { enableReminders } from '../lib/reminders';
import { Card, Icon, Press, T, haptic } from './ui';
import { C } from '../theme';

const pad = (n: number) => String(n).padStart(2, '0');

/** Recordatorio diario para entrenar (solo los días que entrenás, nunca los cerrados). */
export function RemindersSection() {
  const rem = useStore((s) => s.reminders);
  const setRem = useStore((s) => s.setReminders);
  const [msg, setMsg] = useState('');
  const toggle = async () => {
    haptic('light');
    if (rem.on) { setRem({ on: false }); setMsg('Recordatorios desactivados.'); return; }
    const ok = await enableReminders();
    if (ok) { setRem({ on: true }); setMsg(`Listo, te aviso a las ${pad(rem.hour)}:${pad(rem.minute)} los días que entrenás.`); }
    else setMsg('No pude activar los avisos. Revisá el permiso de notificaciones del celular (en el navegador y en Expo Go pueden no estar disponibles).');
  };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Press onPress={toggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: rem.on ? C.primary + '2A' : C.surface2 }}>
          <Icon name="bell" size={16} color={rem.on ? C.primary2 : C.sub} />
          <T size={13} weight="800" color={rem.on ? C.primary2 : C.sub}>{rem.on ? `Aviso a las ${pad(rem.hour)}:${pad(rem.minute)}` : 'Activar recordatorios'}</T>
        </Press>
        {rem.on && [-30, 30].map((dm) => (
          <Press key={dm} onPress={() => { haptic('light'); const t = (((rem.hour * 60 + rem.minute + dm) % 1440) + 1440) % 1440; setRem({ hour: Math.floor(t / 60), minute: t % 60 }); }} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: C.surface2 }}>
            <T size={13} weight="800" color={C.sub}>{dm < 0 ? '−30 min' : '+30 min'}</T>
          </Press>
        ))}
      </View>
      <T size={12} color={C.sub} style={{ marginTop: 10, lineHeight: 17 }}>{msg || 'Te recuerdo entrenar con frases del avatar, solo los días de tu plan.'}</T>
    </Card>
  );
}
