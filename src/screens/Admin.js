import React, { useEffect, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { APP_NOME, DEV_LEMA, DEV_NOME, LOGO_ORLA } from '../logos';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../contexto';
import { C, Tela, Cabecalho, Botao, Campo, Cartao, Rotulo } from '../theme';
import { cfg, setCfg } from '../db';
import { exportarBanco, exportarEstoque, tentar } from '../exportar';

export default function Admin() {
  const { voltar, ir } = useApp();
  const itens = [
    ['stats-chart-outline', 'Relatórios', 'Vendas por dia, mês ou período', () => ir('Relatorios')],
    ['cube-outline', 'Produtos e estoque', 'Preços, estoque e alertas', () => ir('Produtos')],
    ['print-outline', 'Impressora Bluetooth', 'Escolher e testar a térmica 58 mm', () => ir('Impressora')],
    ['restaurant-outline', 'Fila da cozinha', 'Ver pedidos pendentes', () => ir('Fila', { destino: 'cozinha' })],
    ['beer-outline', 'Fila do bar', 'Caipirinhas, sucos e batidas', () => ir('Fila', { destino: 'bar' })],
    ['storefront-outline', 'Fila do balcão', 'Cervejas, refrigerantes e demais bebidas', () => ir('Fila', { destino: 'balcao' })],
    ['download-outline', 'Exportar estoque (dashboard)', 'Painel colorido em HTML para abrir no navegador', () => tentar(exportarEstoque)],
    ['server-outline', 'Backup do banco de dados', 'Arquivo .db com vendas, produtos e configurações', () => tentar(exportarBanco)],
    ['settings-outline', 'Configurações e PINs', 'Nome, taxa de serviço, mesas e PINs', () => ir('Config')],
  ];
  return (
    <Tela>
      <Cabecalho titulo="Administração" voltar={voltar} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {itens.map(([icone, titulo, sub, fn]) => (
          <Pressable key={titulo} onPress={fn} style={({ pressed }) => ({ backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.borda, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.8 : 1 })}>
            <Ionicons name={icone} size={24} color={C.texto} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.texto }}>{titulo}</Text>
              <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={C.sub} />
          </Pressable>
        ))}
        <View style={{ alignItems: 'center', marginTop: 20, gap: 4 }}>
          <Image source={LOGO_ORLA} style={{ width: 130, height: 101 }} resizeMode="contain" />
          <Text style={{ fontSize: 12, color: C.sub }}>Desenvolvido por {DEV_NOME} · {DEV_LEMA}</Text>
          <Text style={{ fontSize: 12, color: C.sub }}>{APP_NOME} · versão {(Constants.expoConfig && Constants.expoConfig.version) || '1.0.0'}</Text>
        </View>
      </ScrollView>
    </Tela>
  );
}

const CAMPOS = ['nome', 'taxa', 'mesas', 'imprimir', 'pin_caixa', 'pin_cozinha', 'pin_bar', 'pin_balcao', 'pin_admin'];

export function Config() {
  const { voltar } = useApp();
  const [v, setV] = useState(null);
  useEffect(() => {
    (async () => {
      const o = {};
      for (const k of CAMPOS) o[k] = await cfg(k);
      setV(o);
    })();
  }, []);
  if (!v) return <Tela><Cabecalho titulo="Configurações" voltar={voltar} /></Tela>;
  const set = (k) => (t) => setV((x) => ({ ...x, [k]: t }));
  const pin = (k) => ({ value: v[k], onChangeText: (t) => set(k)(t.replace(/\D/g, '').slice(0, 4)), keyboardType: 'number-pad', maxLength: 4 });

  const salvar = async () => {
    const pins = [v.pin_caixa, v.pin_cozinha, v.pin_bar, v.pin_balcao, v.pin_admin];
    if (pins.some((p) => !/^\d{4}$/.test(p))) return Alert.alert('PIN inválido', 'Cada PIN precisa ter exatamente 4 números.');
    if (new Set(pins).size !== 5) return Alert.alert('PINs repetidos', 'Cada função precisa de um PIN diferente.');
    const mesas = parseInt(v.mesas, 10);
    const taxa = parseFloat(String(v.taxa).replace(',', '.'));
    if (!(mesas >= 1 && mesas <= 200)) return Alert.alert('Quantidade de mesas', 'Use um número entre 1 e 200.');
    if (!(taxa >= 0 && taxa <= 30)) return Alert.alert('Taxa de serviço', 'Use um valor entre 0 e 30%.');
    await setCfg('nome', v.nome.trim() || 'Kiosk da Alegria');
    await setCfg('mesas', mesas);
    await setCfg('taxa', taxa);
    await setCfg('imprimir', v.imprimir === '1' ? '1' : '0');
    for (const k of ['pin_caixa', 'pin_cozinha', 'pin_bar', 'pin_balcao', 'pin_admin']) await setCfg(k, v[k]);
    Alert.alert('Salvo', 'Configurações atualizadas.', [{ text: 'OK', onPress: () => voltar() }]);
  };

  return (
    <Tela>
      <Cabecalho titulo="Configurações" voltar={voltar} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: 16, gap: 6 }} keyboardShouldPersistTaps="handled">
          <Campo rotulo="Nome do quiosque" value={v.nome} onChangeText={set('nome')} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Campo rotulo="Taxa de serviço (%)" value={String(v.taxa)} onChangeText={set('taxa')} keyboardType="decimal-pad" /></View>
            <View style={{ flex: 1 }}><Campo rotulo="Quantidade de mesas" value={String(v.mesas)} onChangeText={set('mesas')} keyboardType="number-pad" /></View>
          </View>
          <Cartao style={{ marginTop: 4, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: C.texto }}>Imprimir automaticamente</Text>
              <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>Desligue para testar o app sem impressora (emulador).</Text>
            </View>
            <Switch value={v.imprimir === '1'} onValueChange={(b) => set('imprimir')(b ? '1' : '0')} trackColor={{ true: C.primaria }} />
          </Cartao>
          <Cartao style={{ marginTop: 4 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: C.texto, marginBottom: 12 }}>PINs de acesso</Text>
            <Campo rotulo="Caixa" {...pin('pin_caixa')} />
            <Campo rotulo="Cozinha" {...pin('pin_cozinha')} />
            <Campo rotulo="Bar" {...pin('pin_bar')} />
            <Campo rotulo="Balcão" {...pin('pin_balcao')} />
            <Campo rotulo="Admin" {...pin('pin_admin')} />
          </Cartao>
        </ScrollView>
        <View style={{ padding: 16 }}><Botao texto="Salvar" onPress={salvar} /></View>
      </KeyboardAvoidingView>
    </Tela>
  );
}
