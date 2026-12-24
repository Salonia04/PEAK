import React from 'react';
import { StyleProp, TextInput, View, ViewStyle } from 'react-native';
import { C } from '../theme';
import { Press, T } from './ui';

export function NumField({ label, value, onChange, unit, style, width }: {
  label?: string; value: string; onChange: (v: string) => void; unit?: string; style?: StyleProp<ViewStyle>; width?: number;
}) {
  return (
    <View style={[{ flex: width ? undefined : 1, width }, style]}>
      {label ? <T size={12} weight="700" color={C.sub} style={{ marginBottom: 6, marginLeft: 4 }}>{label}</T> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface2, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12 }}>
        <TextInput
          value={value}
          onChangeText={(t) => onChange(t.replace(',', '.').replace(/[^0-9.]/g, ''))}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={C.mute}
          style={{ flex: 1, color: C.text, fontSize: 17, fontWeight: '800', paddingVertical: 12, minWidth: 0 }}
          selectTextOnFocus
        />
        {unit ? <T size={13} weight="700" color={C.mute}>{unit}</T> : null}
      </View>
    </View>
  );
}

export function TextField({ label, value, onChange, placeholder, secure }: { label?: string; value: string; onChange: (v: string) => void; placeholder?: string; secure?: boolean }) {
  return (
    <View>
      {label ? <T size={12} weight="700" color={C.sub} style={{ marginBottom: 6, marginLeft: 4 }}>{label}</T> : null}
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={C.mute}
        secureTextEntry={secure}
        autoCapitalize={secure ? 'none' : undefined}
        autoCorrect={secure ? false : undefined}
        style={{ backgroundColor: C.surface2, borderRadius: 14, borderWidth: 1, borderColor: C.line, color: C.text, fontSize: 17, fontWeight: '700', paddingHorizontal: 14, paddingVertical: 12 }}
      />
    </View>
  );
}

export function PrimaryButton({ label, onPress, disabled, color = C.primary, textColor = '#06101F' }: { label: string; onPress: () => void; disabled?: boolean; color?: string; textColor?: string }) {
  return (
    <Press onPress={onPress} disabled={disabled} style={{
      backgroundColor: color, borderRadius: 18, paddingVertical: 16, alignItems: 'center',
      borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.28)',
    }}>
      <T size={16} weight="900" color={textColor} style={{ letterSpacing: 0.6 }}>{label.toUpperCase()}</T>
    </Press>
  );
}
