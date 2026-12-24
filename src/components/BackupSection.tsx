import React, { useState } from 'react';
import { Modal, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Press, T } from './ui';
import { PrimaryButton } from './inputs';
import { exportBackup, importBackup, pickBackupFile } from '../lib/backup';
import { C } from '../theme';

/** Copia de seguridad: guardá todo (perfiles, entrenos, medallas, gymbros) y restauralo si reinstalás o cambiás de celu. */
export function BackupSection() {
  const ins = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [txt, setTxt] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [out, setOut] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const doExport = async () => {
    setBusy(true);
    const r = await exportBackup();
    setBusy(false);
    if (r.text && (Platform.OS === 'web' || r.error)) setOut(r.text);
    setMsg(r.ok && !r.error ? { ok: true, t: Platform.OS === 'web' ? 'Copia lista: copiá el texto de abajo y guardalo.' : 'Listo. Guardá el archivo en Drive o mandátelo por WhatsApp.' } : { ok: false, t: 'No pude abrir el menú de compartir. Copiá el texto de abajo y guardalo en un lugar seguro.' });
  };
  const doFile = async () => {
    try { const t = await pickBackupFile(); if (t) setTxt(t); } catch { setMsg({ ok: false, t: 'No pude leer ese archivo. Probá pegando el texto.' }); }
  };
  const doImport = async () => {
    setBusy(true);
    const r = await importBackup(txt);
    setBusy(false);
    if (r.ok) { setOpen(false); setTxt(''); } else setMsg({ ok: false, t: r.error ?? 'No se pudo restaurar.' });
  };

  const Row = ({ icon, title, sub, onPress, color = C.primary2 }: { icon: string; title: string; sub: string; onPress: () => void; color?: string }) => (
    <Press onPress={onPress} style={{ backgroundColor: C.surface, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Icon name={icon} size={20} color={color} />
      <View style={{ flex: 1 }}><T size={15} weight="800">{title}</T><T size={12} color={C.sub}>{sub}</T></View>
    </Press>
  );

  return (
    <View style={{ gap: 10 }}>
      <Row icon="down" title="Guardar copia de seguridad" sub="Un archivo con todos tus perfiles y progreso. Hacelo antes de reinstalar." onPress={doExport} />
      <Row icon="swap" title="Restaurar copia de seguridad" sub="Recuperá todo desde un archivo o texto guardado." onPress={() => { setMsg(null); setOpen(true); }} />
      {msg && !open && <T size={12} weight="700" color={msg.ok ? C.mint : C.danger} style={{ marginLeft: 6 }}>{msg.t}</T>}
      {out && !open && <TextInput value={out} editable={false} multiline selectTextOnFocus style={{ backgroundColor: C.surface3, borderRadius: 12, padding: 10, color: C.sub, fontSize: 10, maxHeight: 110 }} />}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 }}>
            <T size={24} weight="900">Restaurar copia</T>
            <Press onPress={() => setOpen(false)} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
          </View>
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <T size={13} color={C.sub} style={{ lineHeight: 19 }}>Elegí el archivo de la copia (peak-copia-….json) o pegá su contenido. Esto reemplaza lo que hay ahora en este celular por lo que tenga la copia.</T>
            <View style={{ marginTop: 14 }}><PrimaryButton label="Elegir archivo" onPress={doFile} /></View>
            <TextInput value={txt} onChangeText={(t) => { setTxt(t); setMsg(null); }} placeholder="…o pegá acá el texto de la copia" placeholderTextColor={C.mute} multiline
              style={{ marginTop: 14, minHeight: 120, backgroundColor: C.surface3, borderRadius: 14, padding: 12, color: C.text, fontSize: 12 }} />
            {!!msg && <T size={12} weight="700" color={msg.ok ? C.mint : C.danger} style={{ marginTop: 8 }}>{msg.t}</T>}
            <View style={{ marginTop: 14 }}><PrimaryButton label={busy ? 'Restaurando…' : 'Restaurar'} onPress={doImport} disabled={busy || txt.trim().length < 20} /></View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
