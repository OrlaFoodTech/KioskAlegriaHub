import React from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LOGO_KIOSK } from './logos';

export const C = {
  bg: '#F4F6F9', card: '#FFFFFF', borda: '#E2E8F0', texto: '#0F172A', sub: '#64748B',
  marinho: '#0B1F3A', oceano: '#0284C7', amarelo: '#FACC15', laranja: '#F97316',
  primaria: '#D62828', primariaSuave: '#F1B9B9', vermelhoSuave: '#FDE8E8',
  verde: '#15803D', verdeSuave: '#DCFCE7', aviso: '#FDE68A', avisoTexto: '#713F12',
  escuro: '#0B1F3A', cinza: '#E9EDF3', azul: '#0284C7', azulSuave: '#E0F2FE',
};

export function Tela({ children }) {
  const i = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.marinho, paddingTop: i.top }}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingBottom: i.bottom }}>{children}</View>
    </View>
  );
}

export function Cabecalho({ titulo, sub, voltar, direita, logo }) {
  return (
    <View style={{ backgroundColor: C.marinho, borderBottomWidth: 3, borderBottomColor: C.amarelo, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center' }}>
      {voltar ? (
        <Pressable onPress={() => voltar()} hitSlop={12} style={{ marginRight: 12 }}>
          <Ionicons name="chevron-back" size={26} color="#FFFFFF" />
        </Pressable>
      ) : logo ? (
        <Image source={LOGO_KIOSK} style={{ width: 40, height: 40, marginRight: 12 }} resizeMode="contain" />
      ) : null}
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>{titulo}</Text>
        {sub ? <Text numberOfLines={1} style={{ fontSize: 12, color: '#B9C7DC', marginTop: 1 }}>{sub}</Text> : null}
      </View>
      {direita}
    </View>
  );
}

export function Botao({ texto, onPress, tipo = 'primario', icone, desabilitado, style, pequeno }) {
  const est = {
    primario: { bg: C.primaria, fg: '#fff' },
    escuro: { bg: C.escuro, fg: '#fff' },
    verde: { bg: C.verde, fg: '#fff' },
    suave: { bg: C.cinza, fg: C.texto },
    contorno: { bg: 'transparent', fg: C.texto, borda: C.borda },
  }[tipo];
  const bg = desabilitado ? (tipo === 'primario' ? C.primariaSuave : '#D9D9D9') : est.bg;
  const fg = desabilitado ? (tipo === 'primario' ? '#FBEFEC' : '#9A9A9A') : est.fg;
  return (
    <Pressable
      disabled={desabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, borderRadius: 14, paddingVertical: pequeno ? 9 : 15, paddingHorizontal: pequeno ? 14 : 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.85 : 1, borderWidth: est.borda ? 1 : 0, borderColor: est.borda },
        style,
      ]}
    >
      {icone ? <Ionicons name={icone} size={pequeno ? 16 : 20} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: pequeno ? 14 : 16 }}>{texto}</Text>
    </Pressable>
  );
}

export function Chip({ texto, ativo, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ backgroundColor: ativo ? C.laranja : C.card, borderWidth: 1, borderColor: ativo ? C.laranja : C.borda, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }}>
      <Text style={{ color: ativo ? '#fff' : C.texto, fontWeight: '600', fontSize: 14 }}>{texto}</Text>
    </Pressable>
  );
}

// Faixa horizontal de chips (itens = lista de textos)
export function Chips({ itens, valor, onChange, quebra }) {
  const conteudo = itens.map((t) => <Chip key={t} texto={t} ativo={valor === t} onPress={() => onChange(t)} />);
  if (quebra) return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{conteudo}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }} style={{ flexGrow: 0 }}>
      {conteudo}
    </ScrollView>
  );
}

export const Cartao = ({ children, style }) => (
  <View style={[{ backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.borda, padding: 16 }, style]}>{children}</View>
);

export function Aviso({ titulo, texto, icone = 'warning', onPress }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={{ backgroundColor: C.aviso, borderRadius: 14, padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name={icone} size={18} color={C.avisoTexto} />
        <Text style={{ flex: 1, color: C.avisoTexto, fontWeight: '700', fontSize: 15 }}>{titulo}</Text>
      </View>
      {texto ? <Text style={{ color: C.avisoTexto, marginTop: 6, lineHeight: 19 }}>{texto}</Text> : null}
    </Pressable>
  );
}

export const Linha = ({ rotulo, valor, forte, cor }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}>
    <Text style={{ color: forte ? C.texto : C.sub, fontSize: forte ? 17 : 15, fontWeight: forte ? '800' : '400' }}>{rotulo}</Text>
    <Text style={{ color: cor || C.texto, fontSize: forte ? 17 : 15, fontWeight: forte ? '800' : '600' }}>{valor}</Text>
  </View>
);

export const Rotulo = ({ children }) => (
  <Text style={{ fontSize: 13, fontWeight: '700', color: C.sub, marginBottom: 6 }}>{children}</Text>
);

export function Campo({ rotulo, ...props }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Rotulo>{rotulo}</Rotulo>
      <TextInput
        placeholderTextColor="#A5A5A5"
        {...props}
        style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.borda, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.texto }}
      />
    </View>
  );
}
