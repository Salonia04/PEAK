import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE } from '../motion';
import { Account, LOCK_DAYS, checkPassword, createProfile, daysSince, deleteProfile, needsPassword, openProfile, useAcc } from '../lib/accounts';
import { Avatar } from '../components/Avatar';
import { Icon, Press, T, haptic } from '../components/ui';
import { PrimaryButton, TextField } from '../components/inputs';
import { defaultAvatarFor } from '../store';
import { C } from '../theme';

const ago = (t: number) => { const d = daysSince(t); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };

/** Pantalla de perfiles guardados en este dispositivo.  */
export default function Profiles() {
  const ins = useSafeAreaInsets();
  const accounts = useAcc((s) => s.accounts);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(!accounts.length);
  const [name, setName] = useState('');
  const [manage, setManage] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [unlock, setUnlock] = useState<string | null>(null);
  const [pw, setPw] = useState('');
  const [wrong, setWrong] = useState(false);
  const [forgot, setForgot] = useState(false);

  const pick = async (a: Account) => {
    haptic('light');
    // con contraseña puesta, solo se pide si pasaron 3 días sin usar el perfil
    if (needsPassword(a)) { setUnlock(unlock === a.id ? null : a.id); setPw(''); setWrong(false); setForgot(false); return; }
    setBusy(true); await openProfile(a.id); setBusy(false);
  };
  const tryUnlock = async (a: Account) => {
    if (!checkPassword(a.id, pw)) { setWrong(true); haptic('medium'); return; }
    setBusy(true); await openProfile(a.id); setBusy(false); setUnlock(null); setPw('');
  };
  const create = async () => {
    if (!name.trim()) return;
    setBusy(true); await createProfile(name); setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={['#0F2A55', C.bg]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 320 }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingTop: ins.top + 40, paddingHorizontal: 20, paddingBottom: ins.bottom + 40 }} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(420).easing(EASE)} style={{ alignItems: 'center' }}>
            <View style={{ width: 66, height: 66, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <LinearGradient colors={[C.primary2, C.primary]} style={{ width: 66, height: 66, alignItems: 'center', justifyContent: 'center' }}><Icon name="hex" size={36} color="#06101F" stroke={2.4} /></LinearGradient>
            </View>
            <T size={30} weight="900" style={{ marginTop: 14 }}>PEAK</T>
            <T size={15} color={C.sub} style={{ marginTop: 4 }}>{accounts.length && !creating ? '¿Quién entrena hoy?' : 'Creá tu perfil para empezar'}</T>
          </Animated.View>

          {!creating && (
            <View style={{ marginTop: 28, gap: 12 }}>
              {accounts.map((a, i) => {
                return (
                  <Animated.View key={a.id} entering={FadeInDown.delay(60 + i * 50).duration(360).easing(EASE)} style={{ backgroundColor: C.surface, borderRadius: 24, borderWidth: 1.5, borderColor: C.line, overflow: 'hidden' }}>
                    <Press onPress={() => (manage ? setConfirmDel(confirmDel === a.id ? null : a.id) : pick(a))} scale={0.98} disabled={busy} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
                      <Avatar cfg={a.avatar ?? defaultAvatarFor('X')} size={62} ring={C.primary} ringWidth={2} />
                      <View style={{ flex: 1 }}>
                        <T size={18} weight="900" numberOfLines={1}>{a.name}</T>
                        <T size={12} color={C.sub} style={{ marginTop: 2 }}>{a.sub ? `${a.sub} · ` : ''}{ago(a.lastUsed)}</T>
                      </View>
                      {manage ? <Icon name="trash" size={20} color={C.danger} /> : needsPassword(a) ? <Icon name="lock" size={20} color={C.mute} /> : <Icon name="right" size={20} color={C.mute} />}
                    </Press>
                    {unlock === a.id && !manage && (
                      <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 10 }}>
                        <T size={12} color={C.sub} style={{ lineHeight: 17 }}>Pasaron {daysSince(a.lastUsed)} días sin usar este perfil (más de {LOCK_DAYS}), así que te pedimos la contraseña.</T>
                        <TextField value={pw} onChange={(v) => { setPw(v); setWrong(false); }} placeholder="Contraseña" secure />
                        {wrong && <T size={12} weight="800" color={C.danger}>Contraseña incorrecta</T>}
                        <PrimaryButton label="Entrar" onPress={() => tryUnlock(a)} disabled={!pw || busy} />
                        <Press onPress={() => setForgot(!forgot)} style={{ alignItems: 'center' }}><T size={12} weight="800" color={C.mute}>Olvidé mi contraseña</T></Press>
                        {forgot && (
                          <View style={{ gap: 10 }}>
                            <T size={12} color={C.sub} style={{ lineHeight: 17 }}>Los datos viven solo en este celular, así que no se puede recuperar. Lo único posible es borrar este perfil y crear uno nuevo.</T>
                            <PrimaryButton label="Borrar perfil" color={C.danger} onPress={async () => { setUnlock(null); setForgot(false); await deleteProfile(a.id); if (useAcc.getState().accounts.length === 0) setCreating(true); }} />
                          </View>
                        )}
                      </View>
                    )}
                    {confirmDel === a.id && (
                      <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 10 }}>
                        <T size={12} color={C.sub} style={{ lineHeight: 17 }}>
                          Se borra este perfil y todos sus datos de este celular. No se puede deshacer.
                        </T>
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                          <View style={{ flex: 1 }}><PrimaryButton label="Cancelar" onPress={() => setConfirmDel(null)} color={C.surface2} textColor={C.text} /></View>
                          <View style={{ flex: 1 }}><PrimaryButton label="Borrar perfil" onPress={async () => { setConfirmDel(null); await deleteProfile(a.id); if (useAcc.getState().accounts.length === 0) { setCreating(true); setManage(false); } }} color={C.danger} /></View>
                        </View>
                      </View>
                    )}
                  </Animated.View>
                );
              })}
              <Press onPress={() => { setCreating(true); setManage(false); }} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 24, borderWidth: 2, borderStyle: 'dashed', borderColor: C.primary + '77' }}>
                <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: C.primary + '22', alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={28} color={C.primary2} stroke={2.6} /></View>
                <T size={17} weight="900" color={C.primary2}>Nuevo perfil</T>
              </Press>
              <Press onPress={() => { setManage(!manage); setConfirmDel(null); }} style={{ alignItems: 'center', paddingTop: 8 }}>
                <T size={13} weight="800" color={manage ? C.primary2 : C.mute}>{manage ? 'Listo' : 'Administrar perfiles'}</T>
              </Press>
              <T size={11} color={C.mute} style={{ textAlign: 'center', lineHeight: 16 }}>Los perfiles se guardan solo en este celular, no en internet.</T>
            </View>
          )}

          {creating && (
            <Animated.View entering={FadeInDown.duration(360).easing(EASE)} style={{ marginTop: 28, backgroundColor: C.surface, borderRadius: 24, padding: 16, gap: 14, borderWidth: 1, borderColor: C.line }}>
              <T size={18} weight="900">Nuevo perfil</T>
              <TextField label="Tu nombre" value={name} onChange={setName} placeholder="Ej: Agus" />
              <PrimaryButton label="Crear perfil" onPress={create} disabled={!name.trim() || busy} />
              {accounts.length > 0 && <Press onPress={() => setCreating(false)} style={{ alignItems: 'center' }}><T size={13} weight="800" color={C.sub}>Volver a los perfiles</T></Press>}
            </Animated.View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
