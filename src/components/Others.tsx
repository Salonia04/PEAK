import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { EASE } from '../motion';
import { useStore } from '../store';
import { Icon, Press, T, haptic } from './ui';
import { PrimaryButton } from './inputs';
import { dayLabel } from './DayBar';
import { ActKind, INTENSITY, Intensity, KINDS, TRACKABLE, fmtClock, fmtDur, fmtKm, fmtPace, fmtSpeed, kindOf, makeActivity } from '../lib/cardio';
import { askGps } from '../lib/gps';
import { fmt } from '../lib/ranking';
import { C } from '../theme';

function Num({ value, onChange, placeholder, width = 90, suffix }: { value?: number; onChange: (n: number | undefined) => void; placeholder?: string; width?: number; suffix?: string }) {
  const [txt, setTxt] = useState(value != null ? String(value) : '');
  useEffect(() => { setTxt(value != null ? String(value).replace('.', ',') : ''); }, [value]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <TextInput
        value={txt}
        onChangeText={(t) => {
          const c = t.replace(',', '.').replace(/[^0-9.]/g, '');
          setTxt(t.replace(/[^0-9.,]/g, ''));
          onChange(c === '' || c === '.' ? undefined : parseFloat(c));
        }}
        keyboardType="decimal-pad" placeholder={placeholder} placeholderTextColor={C.mute} selectTextOnFocus
        style={{ width, textAlign: 'center', backgroundColor: C.surface3, color: C.text, fontSize: 20, fontWeight: '800', borderRadius: 14, paddingVertical: 11 }}
      />
      {!!suffix && <T size={14} weight="700" color={C.sub}>{suffix}</T>}
    </View>
  );
}

function Pill({ label, active, onPress, color = C.primary }: { label: string; active: boolean; onPress: () => void; color?: string }) {
  return (
    <Press onPress={onPress} scale={0.94} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14, borderWidth: 1, backgroundColor: active ? color + '26' : 'transparent', borderColor: active ? color : C.line }}>
      <T size={13} weight="800" color={active ? color : C.sub}>{label}</T>
    </Press>
  );
}

/** Cronómetro + GPS: queda guardado en la app, así que podés cerrar la pantalla y volver. */
function RunTracker({ kind, onFinish }: { kind: ActKind; onFinish: (minutes: number, km?: number) => void }) {
  const run = useStore((s) => s.run);
  const st = useStore();
  const [now, setNow] = useState(Date.now());
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    if (!run?.runningSince) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [run?.runningSince]);
  const ms = run ? run.accMs + (run.runningSince ? now - run.runningSince : 0) : 0;
  const running = !!run?.runningSince;
  const k = kindOf(kind);
  if (!run) {
    return (
      <View style={{ alignItems: 'center', paddingVertical: 8 }}>
        <Press onPress={async () => { if (starting) return; setStarting(true); const g = await askGps(); setStarting(false); haptic('success'); st.startRun(kind, g); }} scale={0.94} style={{ width: 150, height: 150, borderRadius: 75, backgroundColor: k.color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 6, borderBottomColor: 'rgba(0,0,0,.3)' }}>
          <Icon name="bolt" size={42} color="#06101F" />
          <T size={16} weight="900" color="#06101F" style={{ marginTop: 4, letterSpacing: 0.8 }}>{starting ? '...' : 'INICIAR'}</T>
        </Press>
        <T size={13} color={C.sub} style={{ marginTop: 14, textAlign: 'center', paddingHorizontal: 12, lineHeight: 18 }}>Tocá iniciar y salí. La app mide los km con el GPS: dejá la app abierta y la pantalla prendida (queda prendida sola).</T>
      </View>
    );
  }
  const km = run.distM / 1000;
  const minutes = ms / 60000;
  const gpsTxt = run.gps === 'on' ? (run.acc == null ? 'Buscando señal de GPS…' : run.acc <= 20 ? `GPS ok · ±${Math.round(run.acc)} m` : `GPS con poca precisión · ±${Math.round(run.acc)} m`)
    : run.gps === 'denied' ? 'Sin permiso de ubicación: cargás los km al terminar' : 'GPS apagado: cargás los km al terminar';
  const gpsCol = run.gps === 'on' ? (run.acc != null && run.acc <= 20 ? C.mint : C.gold) : C.danger;
  return (
    <View style={{ alignItems: 'center', paddingVertical: 8 }}>
      <T size={12} weight="900" color={running ? C.mint : C.gold} style={{ letterSpacing: 1.2 }}>{running ? 'EN MARCHA' : 'EN PAUSA'}</T>
      <T size={60} weight="900" style={{ marginTop: 4, fontVariant: ['tabular-nums'] }}>{fmtClock(ms)}</T>
      {run.gps === 'on' && (
        <View style={{ flexDirection: 'row', gap: 26, marginTop: 6 }}>
          <View style={{ alignItems: 'center' }}><T size={26} weight="900">{fmtKm(run.distM)}</T><T size={11} color={C.sub} weight="700">km</T></View>
          <View style={{ alignItems: 'center' }}><T size={26} weight="900">{kind === 'bici' ? fmtSpeed(minutes, km).replace(' km/h', '') : fmtPace(minutes, km).replace(' /km', '')}</T><T size={11} color={C.sub} weight="700">{kind === 'bici' ? 'km/h' : 'min/km'}</T></View>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: gpsCol }} />
        <T size={12} color={C.sub} weight="700">{gpsTxt}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 18, alignSelf: 'stretch' }}>
        <Press onPress={() => { haptic('medium'); running ? st.pauseRun() : st.resumeRun(); }} style={{ flex: 1, backgroundColor: C.surface3, borderRadius: 18, paddingVertical: 16, alignItems: 'center' }}>
          <T size={15} weight="900">{running ? 'PAUSAR' : 'SEGUIR'}</T>
        </Press>
        <Press onPress={() => { haptic('success'); const t = Date.now(); const total = run.accMs + (run.runningSince ? t - run.runningSince : 0); st.pauseRun(); onFinish(Math.max(0.1, Math.round(total / 6000) / 10), run.gps === 'on' && run.distM > 20 ? Math.round(run.distM / 10) / 100 : undefined); }} style={{ flex: 1.4, backgroundColor: C.mint, borderRadius: 18, paddingVertical: 16, alignItems: 'center', borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,.28)' }}>
          <T size={15} weight="900" color="#06101F">TERMINAR</T>
        </Press>
      </View>
      <Pressable onPress={() => st.cancelRun()} style={{ marginTop: 14, padding: 8 }}><T size={12} weight="700" color={C.danger}>Cancelar</T></Pressable>
    </View>
  );
}

export function Others() {
  const st = useStore();
  const { profile, activities, run, logDay } = st;
  const [kind, setKind] = useState<ActKind>('correr');
  const [sub, setSub] = useState<string | undefined>();
  const [minutes, setMinutes] = useState<number | undefined>();
  const [km, setKm] = useState<number | undefined>();
  const [inten, setInten] = useState<Intensity>(2);
  const [label, setLabel] = useState('');
  const [finishing, setFinishing] = useState(false); // terminó la actividad: falta confirmar
  const [gpsKm, setGpsKm] = useState(false);
  const k = kindOf(kind);

  useEffect(() => { setSub(k.subs?.[0]?.id); setKm(undefined); }, [kind]);
  // si hay una carrera en curso, mostrar "Correr"
  useEffect(() => { if (run) setKind(run.kind); }, [!!run]);

  const preview = useMemo(() => {
    if (!minutes || minutes <= 0) return null;
    return makeActivity({ kind, sub, label, minutes, km, intensity: inten }, profile.weight, new Date(), 'p');
  }, [kind, sub, minutes, km, inten, profile.weight]);

  const reset = () => { setMinutes(undefined); setKm(undefined); setLabel(''); setFinishing(false); setGpsKm(false); };
  const save = () => {
    if (!minutes || minutes <= 0) return;
    haptic('success');
    st.addActivity({ kind, sub, label: label.trim() || undefined, minutes, km: km && km > 0 ? km : undefined, intensity: inten });
    reset();
  };

  const recent = [...activities].sort((a, b) => b.t - a.t).slice(0, 8);

  return (
    <View>
      <T size={13} weight="800" color={C.sub} style={{ marginTop: 20, letterSpacing: 0.8 }}>¿QUÉ HICISTE?</T>
      <View style={{ gap: 10, marginTop: 10 }}>
        {[KINDS.slice(0, 4), KINDS.slice(4)].map((row, ri) => (
          <View key={ri} style={{ flexDirection: 'row', gap: 10 }}>
            {row.map((x) => {
              const on = x.id === kind;
              const locked = !!run && x.id !== 'correr';
              return (
                <Press key={x.id} onPress={() => { if (locked) return; setKind(x.id); setFinishing(false); }} scale={0.95}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 18, backgroundColor: on ? x.color + '26' : C.surface, borderWidth: 1.5, borderColor: on ? x.color : C.line, opacity: locked ? 0.35 : 1 }}>
                  <T size={26}>{x.emoji}</T>
                  <T size={12} weight="800" color={on ? x.color : C.sub} style={{ marginTop: 4 }} numberOfLines={1}>{x.name}</T>
                </Press>
              );
            })}
            {row.length < 4 && Array.from({ length: 4 - row.length }, (_, i) => <View key={`sp${i}`} style={{ flex: 1 }} />)}
          </View>
        ))}
      </View>

      <Animated.View key={kind} entering={FadeInDown.duration(300).easing(EASE)} layout={LinearTransition.duration(300).easing(EASE)} style={{ marginTop: 16, backgroundColor: C.surface, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: '#1B2030' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={28}>{k.emoji}</T>
          <View style={{ flex: 1 }}>
            <T size={18} weight="900">{k.name}</T>
            <T size={12} color={C.sub}>{k.hint}</T>
          </View>
        </View>

        {TRACKABLE.includes(kind) && !finishing && <View style={{ marginTop: 10 }}><RunTracker kind={kind} onFinish={(m, d) => { setMinutes(m); if (d) { setKm(d); setGpsKm(true); } setFinishing(true); }} /></View>}

        {(!TRACKABLE.includes(kind) || finishing || !run) && (
          <View style={{ marginTop: 14 }}>
            {finishing && <T size={14} weight="800" color={C.mint} style={{ marginBottom: 10 }}>{gpsKm ? '¡Terminaste! Medimos los km con el GPS: si algo no cierra, corregilo.' : '¡Terminaste! Cargá cuántos km hiciste.'}</T>}
            {TRACKABLE.includes(kind) && !finishing && !run && <T size={12} weight="800" color={C.mute} style={{ letterSpacing: 0.8, marginBottom: 10 }}>O CARGÁ UNA YA HECHA (SIN GPS)</T>}
            {!!k.subs && (
              <>
                <T size={12} weight="800" color={C.mute} style={{ letterSpacing: 0.8 }}>{k.subLabel?.toUpperCase()}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 14 }}>
                  {k.subs.map((o) => <Pill key={o.id} label={o.name} active={sub === o.id} color={k.color} onPress={() => setSub(o.id)} />)}
                </View>
              </>
            )}
            {kind === 'otro' && (
              <>
                <T size={12} weight="800" color={C.mute} style={{ letterSpacing: 0.8 }}>NOMBRE</T>
                <TextInput value={label} onChangeText={setLabel} placeholder="Ej: Pádel, Tenis, Escalada" placeholderTextColor={C.mute} maxLength={24}
                  style={{ marginTop: 8, marginBottom: 14, backgroundColor: C.surface3, color: C.text, fontSize: 16, fontWeight: '700', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 }} />
              </>
            )}
            <View style={{ flexDirection: 'row', gap: 18, alignItems: 'flex-end' }}>
              <View>
                <T size={12} weight="800" color={C.mute} style={{ letterSpacing: 0.8, marginBottom: 8 }}>{kind === 'futbol' ? 'MINUTOS JUGADOS' : kind === 'boxeo' ? 'TIEMPO ENTRENADO' : 'MINUTOS'}</T>
                <Num value={minutes} onChange={setMinutes} placeholder="0" suffix="min" />
              </View>
              {!!k.distance && (
                <View>
                  <T size={12} weight="800" color={C.mute} style={{ letterSpacing: 0.8, marginBottom: 8 }}>DISTANCIA</T>
                  <Num value={km} onChange={(n) => { setKm(n); setGpsKm(false); }} placeholder="0" width={80} suffix="km" />
                </View>
              )}
            </View>
            {!finishing && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                {(kind === 'futbol' ? [30, 45, 60, 90] : kind === 'correr' ? [20, 30, 45, 60] : [30, 45, 60, 90]).map((m) => (
                  <Pill key={m} label={`${m} min`} active={minutes === m} color={k.color} onPress={() => setMinutes(m)} />
                ))}
              </View>
            )}
            {!(kind === 'correr' && km && km > 0) && (
              <>
                <T size={12} weight="800" color={C.mute} style={{ letterSpacing: 0.8, marginTop: 16 }}>INTENSIDAD</T>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  {INTENSITY.map((i) => <Pill key={i.id} label={i.name} active={inten === i.id} color={k.color} onPress={() => setInten(i.id)} />)}
                </View>
              </>
            )}
            {preview && (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, backgroundColor: C.surface2, borderRadius: 16, padding: 12, justifyContent: 'space-around' }}>
                <View style={{ alignItems: 'center' }}><T size={16} weight="900">{fmt(preview.kcal)}</T><T size={11} color={C.sub}>kcal</T></View>
                <View style={{ alignItems: 'center' }}><T size={16} weight="900" color={C.violet}>+{preview.xp}</T><T size={11} color={C.sub}>XP</T></View>
                {kind === 'correr' && !!km && !!minutes && <View style={{ alignItems: 'center' }}><T size={16} weight="900" color={C.mint}>{fmtPace(minutes, km)}</T><T size={11} color={C.sub}>ritmo</T></View>}
              </View>
            )}
            <View style={{ marginTop: 16 }}>
              <PrimaryButton label={logDay ? `Guardar el ${dayLabel(logDay).toLowerCase()}` : 'Guardar actividad'} color={C.mint} disabled={!minutes} onPress={save} />
            </View>
            {finishing && <Pressable onPress={() => { reset(); st.cancelRun(); }} style={{ alignItems: 'center', padding: 10 }}><T size={12} weight="700" color={C.danger}>Descartar carrera</T></Pressable>}
          </View>
        )}
      </Animated.View>

      {recent.length > 0 && (
        <View style={{ marginTop: 22 }}>
          <T size={13} weight="800" color={C.sub} style={{ letterSpacing: 0.8 }}>ÚLTIMAS ACTIVIDADES</T>
          <View style={{ gap: 8, marginTop: 10 }}>
            {recent.map((a) => {
              const ki = kindOf(a.kind);
              const subName = ki.subs?.find((x) => x.id === a.sub)?.name;
              return (
                <Animated.View key={a.id} layout={LinearTransition.duration(300).easing(EASE)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#1B2030' }}>
                  <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: ki.color + '22', alignItems: 'center', justifyContent: 'center' }}><T size={22}>{ki.emoji}</T></View>
                  <View style={{ flex: 1 }}>
                    <T size={14} weight="800" numberOfLines={1}>{a.kind === 'otro' && a.label ? a.label : ki.name}{subName ? ` · ${subName}` : ''}</T>
                    <T size={12} color={C.sub} numberOfLines={1}>{dayLabel(a.day)} · {fmtDur(a.minutes)}{a.km ? ` · ${String(a.km).replace('.', ',')} km` : ''}{a.kind === 'correr' && a.km ? ` · ${fmtPace(a.minutes, a.km)}` : ''}</T>
                  </View>
                  <T size={12} weight="800" color={C.violet}>+{a.xp} XP</T>
                  <Press onPress={() => st.removeActivity(a.id)} style={{ padding: 6 }}><Icon name="trash" size={16} color={C.mute} /></Press>
                </Animated.View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}
