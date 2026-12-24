import React, { useState } from 'react';
import { Modal, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { Chip, Icon, Press, T } from './ui';
import { TierBadge } from './badges';
import { EQUIP_LABEL, EXERCISES, Exercise, GROUPS, groupName, isTest } from '../data/exercises';
import { tierIndex } from '../lib/ranking';
import { C } from '../theme';

export function Picker({ visible, mode, onClose, onPick, added }: { visible: boolean; mode: 'musculacion' | 'pliometria'; onClose: () => void; onPick: (id: string) => void; added: string[] }) {
  const ins = useSafeAreaInsets();
  const bests = useStore((s) => s.bests);
  const [q, setQ] = useState('');
  const [g, setG] = useState('todos');
  const [eqf, setEqf] = useState<string>('todos');
  const list = EXERCISES.filter((e: Exercise) => {
    if ((mode === 'pliometria') !== isTest(e)) return false;
    const hay = (e.name + ' ' + (e.kind === 'weight' ? e.eq.map((x) => EQUIP_LABEL[x]).join(' ') : '')).toLowerCase();
    if (q && !hay.includes(q.toLowerCase())) return false;
    if (g !== 'todos' && e.group && e.group !== g) return false;
    if (eqf !== 'todos' && e.kind === 'weight' && !e.eq.includes(eqf as never)) return false;
    return true;
  });
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 }}>
          <T size={24} weight="900">{mode === 'musculacion' ? 'Elegí un ejercicio' : 'Elegí un test'}</T>
          <Press onPress={onClose} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 16, paddingHorizontal: 14, margin: 18, marginBottom: 10 }}>
          <Icon name="search" size={19} color={C.mute} />
          <TextInput value={q} onChangeText={setQ} placeholder="Buscar" placeholderTextColor={C.mute} style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: '600', paddingVertical: 12, paddingHorizontal: 10 }} />
        </View>
        {mode === 'musculacion' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: 18, alignItems: 'center' }}>
            <Chip label="Todos" active={g === 'todos'} onPress={() => setG('todos')} />
            {GROUPS.map((x) => <Chip key={x.id} label={x.name} active={g === x.id} onPress={() => setG(x.id)} />)}
          </ScrollView>
        )}
        {mode === 'musculacion' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, marginTop: 4 }} contentContainerStyle={{ paddingHorizontal: 18, alignItems: 'center' }}>
            <Chip label="Cualquier equipo" active={eqf === 'todos'} onPress={() => setEqf('todos')} color={C.violet} />
            {(['barra', 'mancuerna', 'maquina', 'polea', 'corporal'] as const).map((x) => <Chip key={x} label={EQUIP_LABEL[x]} active={eqf === x} onPress={() => setEqf(x)} color={C.violet} />)}
          </ScrollView>
        )}
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 60, gap: 10 }}>
          {list.length === 0 && <T size={14} color={C.mute} style={{ textAlign: 'center', marginTop: 30 }}>No hay ejercicios con ese filtro</T>}
          {list.map((e) => {
            const b = bests[e.id];
            const isAdded = added.includes(e.id);
            return (
              <Press key={e.id} onPress={() => !isAdded && onPick(e.id)} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 18, padding: 12, opacity: isAdded ? 0.4 : 1 }}>
                <TierBadge idx={b ? tierIndex(b.score) : 0} size={44} locked={!b} />
                <View style={{ flex: 1 }}>
                  <T size={15} weight="800">{e.name}</T>
                  <T size={12} color={C.sub}>{e.kind === 'plyo' ? (e.group ? `${groupName(e.group)} · aguante · ${e.unit === 's' ? 'segundos' : e.unit}` : e.hint) : `${groupName(e.group)} · ${e.eq.map((x) => EQUIP_LABEL[x]).join(' / ')}`}</T>
                </View>
                <Icon name={isAdded ? 'check' : 'plus'} size={20} color={isAdded ? C.mint : C.primary2} />
              </Press>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}
