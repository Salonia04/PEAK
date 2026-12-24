import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Icon, Press, SectionTitle, T, haptic } from './ui';
import { PrimaryButton, TextField } from './inputs';
import { LOCK_DAYS, MIN_PW, checkPassword, logout, removePassword, setPassword, useAcc } from '../lib/accounts';
import { C } from '../theme';

type Mode = null | 'set' | 'change' | 'remove';

/** Cuenta: contraseña opcional y cerrar sesión */
export function AccountSection() {
  const activeId = useAcc((s) => s.activeId);
  const acc = useAcc((s) => s.accounts.find((a) => a.id === s.activeId));
  const [mode, setMode] = useState<Mode>(null);
  const [cur, setCur] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  if (!activeId || !acc) return null;
  const has = !!acc.pw;

  const open = (m: Mode) => { haptic('light'); setMode(mode === m ? null : m); setCur(''); setP1(''); setP2(''); setErr(''); setDone(''); };
  const save = () => {
    if (mode === 'remove') {
      if (!removePassword(activeId, cur)) { setErr('La contraseña actual no coincide'); return; }
      setMode(null); setDone('Contraseña quitada. Ya no te la vamos a pedir.'); return;
    }
    if (has && !checkPassword(activeId, cur)) { setErr('La contraseña actual no coincide'); return; }
    if (p1.length < MIN_PW) { setErr(`Tiene que tener al menos ${MIN_PW} caracteres`); return; }
    if (p1 !== p2) { setErr('Las contraseñas no coinciden'); return; }
    if (!setPassword(activeId, p1, cur)) { setErr('No se pudo guardar'); return; }
    setMode(null); setDone(has ? 'Contraseña cambiada.' : `Listo. Te la pedimos solo si pasan ${LOCK_DAYS} días sin usar la app.`);
  };

  return (
    <View>
      <SectionTitle>Cuenta</SectionTitle>
      <View style={{ backgroundColor: C.surface, borderRadius: 18, overflow: 'hidden' }}>
        <Press onPress={() => open(has ? 'change' : 'set')} style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="lock" size={20} color={C.primary2} />
          <View style={{ flex: 1 }}>
            <T size={15} weight="800">{has ? 'Cambiar contraseña' : 'Poner contraseña'}</T>
            <T size={12} color={C.sub}>{has ? `Activa: te la pedimos si pasan ${LOCK_DAYS} días sin usar la app.` : `Opcional. Si la ponés, solo te la pedimos si pasan ${LOCK_DAYS} días sin usar la app.`}</T>
          </View>
        </Press>
        {has && (
          <Press onPress={() => open('remove')} style={{ paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 20 }} />
            <T size={13} weight="800" color={C.danger}>Quitar contraseña</T>
          </Press>
        )}
        {mode && (
          <Animated.View entering={FadeInDown.duration(260)} style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }}>
            {(mode === 'change' || mode === 'remove') && <TextField label="Contraseña actual" value={cur} onChange={(v) => { setCur(v); setErr(''); }} secure />}
            {mode !== 'remove' && (
              <>
                <TextField label="Contraseña nueva" value={p1} onChange={(v) => { setP1(v); setErr(''); }} secure />
                <TextField label="Repetila" value={p2} onChange={(v) => { setP2(v); setErr(''); }} secure />
              </>
            )}
            {!!err && <T size={12} weight="800" color={C.danger}>{err}</T>}
            <PrimaryButton label={mode === 'remove' ? 'Quitar contraseña' : 'Guardar contraseña'} color={mode === 'remove' ? C.danger : C.primary} textColor={mode === 'remove' ? '#fff' : '#06101F'} onPress={save} disabled={mode === 'remove' ? !cur : !p1 || (has && !cur)} />
            <T size={11} color={C.mute} style={{ lineHeight: 15 }}>Se guarda solo en este celular. Si te la olvidás, no se puede recuperar: habría que borrar el perfil.</T>
          </Animated.View>
        )}
        {!!done && !mode && <T size={12} weight="800" color={C.mint} style={{ paddingHorizontal: 16, paddingBottom: 14 }}>{done}</T>}
      </View>

      <Press onPress={() => { haptic('medium'); logout(); }} style={{ marginTop: 10, backgroundColor: C.surface, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="left" size={20} color={C.primary2} />
        <View style={{ flex: 1 }}>
          <T size={15} weight="800">Cerrar sesión</T>
          <T size={12} color={C.sub}>Volvés a la pantalla de perfiles de este celular. Tus datos quedan guardados.</T>
        </View>
      </Press>
    </View>
  );
}
