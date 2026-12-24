import React, { useEffect, useMemo, useState } from 'react';
import { EASE } from '../motion';
import { useNav } from '../nav';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import Animated, {
  Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarConfig, Profile as ProfileT, defaultAvatarFor, useStore } from '../store';
import Compare from './Compare';
import { useDerived } from '../lib/derived';
import { FireAvatar } from '../components/FireAvatar';
import { Avatar } from '../components/Avatar';
import { AvatarCreator } from '../components/AvatarCreator';
import { RankBadge } from '../components/badges';
import { LineChart } from '../components/charts';
import { NumField, PrimaryButton, TextField } from '../components/inputs';
import { Bar, Card, Chip, Count, Icon, Press, Screen, SectionTitle, Segmented, T } from '../components/ui';
import { EXERCISES, GROUPS, byId, groupName } from '../data/exercises';
import { ACTIVITIES, GOALS } from '../lib/nutrition';
import { addDays, dayKey, fmt, fromKey, predictDays, rankInfo } from '../lib/ranking';
import { C, RANKS, RANK_MIN } from '../theme';
import { dayLabel } from '../components/DayBar';
import { AccountSection } from '../components/AccountSection';
import { MedalsSection } from '../components/Medals';
import { BackupSection } from '../components/BackupSection';
import { RemindersSection } from '../components/Reminders';
import { fmtDur, kindOf } from '../lib/cardio';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WD = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export default function Profile() {
  const ins = useSafeAreaInsets();
  const st = useStore();
  const { profile, workouts, exHistory, scoreHistory, weightLog } = st;
  const d = useDerived();
  const [edit, setEdit] = useState(false);
  const [cmp, setCmp] = useState(false);
  const onFire = d.streak.current >= 3;
  const [draftP, setDraftP] = useState<ProfileT>(profile);
  const [dAge, setDAge] = useState('');
  const [dHeight, setDHeight] = useState('');
  const openEdit = () => { setDraftP(profile); setDAge(String(profile.age)); setDHeight(String(profile.height)); setEdit(true); };
  const saveEdit = () => { st.updateProfile({ ...draftP, age: +dAge || profile.age, height: +dHeight || profile.height, weight: profile.weight }); setEdit(false); };

  return (
    <Screen>
      {/* Cabecera avatar */}
      <View style={{ alignItems: 'center' }}>
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View entering={ZoomIn.duration(380).easing(EASE)}>
            <FireAvatar cfg={profile.avatar} size={150} ring={d.rank.c1} fire={onFire} ringWidth={5} />
          </Animated.View>
          <View style={{ position: 'absolute', right: -14, bottom: -6 }}>
            <RankBadge idx={d.rank.idx} div={d.rank.div} size={58} unranked={d.overall === 0} />
          </View>
          <Press onPress={openEdit} style={{ position: 'absolute', left: -10, bottom: 0, width: 38, height: 38, borderRadius: 19, backgroundColor: C.surface2, borderWidth: 2, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="edit" size={17} />
          </Press>
        </View>
        <T size={26} weight="900" style={{ marginTop: 26 }}>{profile.name || 'Atleta'}</T>
        <T size={14} color={C.sub}>{d.overall === 0 ? 'Sin rango todavía' : d.rank.label} · {profile.height} cm · {profile.weight} kg</T>
      </View>

      {/* Nivel */}
      <Card delay={80} style={{ marginTop: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T size={22} weight="900" color={C.violet}>Nivel {d.lvl.level}</T>
          <T size={13} weight="700" color={C.sub}>{d.lvl.into} / {d.lvl.need} XP</T>
        </View>
        <View style={{ marginTop: 10 }}><Bar value={d.lvl.pct} color={C.violet} height={12} /></View>
        <T size={12} color={C.mute} style={{ marginTop: 8 }}>Ganás XP con cada serie, récord, subida de tier y de rango.</T>
      </Card>

      <SectionTitle>Medallas</SectionTitle>
      <MedalsSection />

      <SectionTitle>Ayuda</SectionTitle>
      <Press onPress={() => useNav.getState().openTour(true)} style={{ backgroundColor: C.surface, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: C.line }}>
        <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: C.primary + '22', alignItems: 'center', justifyContent: 'center' }}><Icon name="spark" size={22} color={C.primary} /></View>
        <View style={{ flex: 1 }}>
          <T size={16} weight="900">¿Cómo funciona PEAK?</T>
          <T size={12} color={C.sub} style={{ marginTop: 2 }}>Una guía rápida de 4 pasos.</T>
        </View>
        <Icon name="right" size={18} color={C.mute} />
      </Press>

      {/* Comparar */}
      <SectionTitle>Comparar</SectionTitle>
      <Press onPress={() => setCmp(true)} style={{ backgroundColor: C.surface, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: C.line }}>
        <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: C.fire + '22', alignItems: 'center', justifyContent: 'center' }}><Icon name="swap" size={22} color={C.fire} /></View>
        <View style={{ flex: 1 }}>
          <T size={16} weight="900">Compará tu fuerza</T>
          <T size={12} color={C.sub} style={{ marginTop: 2 }}>Compará rangos, músculos y marcas con amigos, sin importar altura ni peso.</T>
        </View>
        <Icon name="right" size={20} color={C.mute} />
      </Press>

      {/* Ajustes */}
      <SectionTitle>Ajustes</SectionTitle>
      <View style={{ gap: 10 }}>
        <View style={{ backgroundColor: C.surface, borderRadius: 18, padding: 16 }}>
          <T size={15} weight="800">Escala de rangos y tiers</T>
          <T size={12} color={C.sub} style={{ marginTop: 3, marginBottom: 12, lineHeight: 17 }}>
            {profile.scale === 'universal' ? 'Universal: kilos absolutos, iguales para todos.' : `Mi cuerpo: se ajusta a tu altura (${profile.height} cm) y peso (${profile.weight} kg).`}
          </T>
          <Segmented options={[{ id: 'personal', label: 'Mi cuerpo' }, { id: 'universal', label: 'Universal' }]} value={profile.scale ?? 'personal'} onChange={(v) => st.updateProfile({ scale: v as 'personal' | 'universal' })} />
        </View>
        <Press onPress={() => st.loadDemo()} style={{ backgroundColor: C.surface, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="spark" size={20} color={C.primary2} />
          <View style={{ flex: 1 }}>
            <T size={15} weight="800">Cargar datos de ejemplo</T>
            <T size={12} color={C.sub}>Simula 7 semanas de entrenamiento para ver rangos, rachas y gráficos.</T>
          </View>
        </Press>
        <Press onPress={() => st.reset()} style={{ backgroundColor: C.surface, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="trash" size={20} color={C.danger} />
          <View style={{ flex: 1 }}>
            <T size={15} weight="800" color={C.danger}>Borrar todo y empezar de cero</T>
            <T size={12} color={C.sub}>Elimina tu progreso y vuelve a la pantalla inicial.</T>
          </View>
        </Press>
      </View>

      <Press onPress={() => st.setAccentAuto(!st.accentAuto)} style={{ backgroundColor: C.surface, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="hex" size={20} color={C.primary2} />
        <View style={{ flex: 1 }}>
          <T size={15} weight="800">Color según tu rango</T>
          <T size={12} color={C.sub}>{st.accentAuto ? 'Activado: desde Oro la app toma el color de tu rango.' : 'Desactivado: la app queda siempre en azul.'}</T>
        </View>
        <View style={{ width: 46, height: 26, borderRadius: 13, backgroundColor: st.accentAuto ? C.primary : C.surface3, padding: 3, alignItems: st.accentAuto ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' }} />
        </View>
      </Press>

      <SectionTitle>Recordatorios</SectionTitle>
      <RemindersSection />

      <SectionTitle>Copia de seguridad</SectionTitle>
      <BackupSection />

      <AccountSection />

      <Compare visible={cmp} onClose={() => setCmp(false)} />
      <Modal visible={edit} animationType="slide" onRequestClose={() => setEdit(false)}>
        <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 }}>
            <T size={24} weight="900">Editar perfil</T>
            <Press onPress={() => setEdit(false)} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
          </View>
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <TextField label="Nombre" value={draftP.name} onChange={(v) => setDraftP({ ...draftP, name: v })} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <NumField label="Edad" value={dAge} onChange={setDAge} unit="años" />
              <NumField label="Altura" value={dHeight} onChange={setDHeight} unit="cm" />
            </View>
            <T size={12} weight="700" color={C.sub} style={{ marginTop: 16, marginBottom: 8, marginLeft: 4 }}>Sexo</T>
            <Segmented options={[{ id: 'M', label: 'Hombre' }, { id: 'F', label: 'Mujer' }, { id: 'X', label: 'Otro' }]} value={draftP.sex} onChange={(v) => { const sex = v as ProfileT['sex']; const was = JSON.stringify(draftP.avatar) === JSON.stringify(defaultAvatarFor(draftP.sex)); setDraftP({ ...draftP, sex, avatar: was && sex !== 'X' ? defaultAvatarFor(sex) : { ...draftP.avatar, body: sex === 'F' ? 1 : sex === 'M' ? 0 : draftP.avatar.body } }); }} />
            <T size={12} weight="700" color={C.sub} style={{ marginTop: 16, marginBottom: 8, marginLeft: 4 }}>Objetivo</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>{GOALS.map((g) => <Chip key={g.id} label={g.name} active={draftP.goal === g.id} onPress={() => setDraftP({ ...draftP, goal: g.id })} />)}</View>
            <T size={12} weight="700" color={C.sub} style={{ marginTop: 14, marginBottom: 8, marginLeft: 4 }}>Actividad</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>{ACTIVITIES.map((g) => <Chip key={g.id} label={g.name} active={draftP.activity === g.id} onPress={() => setDraftP({ ...draftP, activity: g.id })} />)}</View>
            <View style={{ marginTop: 26 }}><T size={20} weight="900" style={{ marginBottom: 6 }}>Avatar</T>
              <AvatarCreator value={draftP.avatar} onChange={(a: AvatarConfig) => setDraftP({ ...draftP, avatar: a })} />
            </View>
            <View style={{ marginTop: 26 }}><PrimaryButton label="Guardar cambios" onPress={saveEdit} /></View>
          </ScrollView>
        </View>
      </Modal>
    </Screen>
  );
}
