import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../contexto';
import { C, Tela, Cabecalho, Botao, Cartao, Chips, Linha } from '../theme';
import { cfg, relatorio } from '../db';
import { imprimirOuAvisar, ticketRelatorio } from '../printer';
import { exportarFluxo, tentar } from '../exportar';
import { R$, brParaISO, dataBR, fmt, periodo } from '../utils';

const OPCOES = { Hoje: 'hoje', Ontem: 'ontem', 'Esta semana': 'semana', 'Este mês': 'mes', Personalizado: 'custom' };
const vazioR = { n: 0, total: 0, taxa: 0, desconto: 0, pag: {}, dest: {}, dias: [], top: [] };

export default function Relatorios() {
  const { voltar } = useApp();
  const [rot, setRot] = useState('Este mês');
  const [inter, setInter] = useState(periodo('mes'));
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [r, setR] = useState(vazioR);

  useEffect(() => { relatorio(inter.de, inter.ate).then(setR); }, [inter]);

  const escolher = (t) => {
    setRot(t);
    if (OPCOES[t] !== 'custom') setInter(periodo(OPCOES[t]));
  };
  const aplicar = () => {
    const a = brParaISO(de), b = brParaISO(ate);
    if (!a || !b || a > b) return Alert.alert('Datas inválidas', 'Use o formato DD/MM/AAAA e deixe a data inicial antes da final.');
    setInter({ de: a, ate: b });
  };
  const imprimir = async () => {
    const nome = await cfg('nome');
    imprimirOuAvisar(() => [ticketRelatorio({ nome, de: inter.de, ate: inter.ate, r })], 'Relatório');
  };

  const ticket = r.n ? r.total / r.n : 0;
  const cozinha = r.dest.cozinha || 0;
  const bar = r.dest.bar || 0;
  const balcao = r.dest.balcao || 0;
  const soma = cozinha + bar + balcao || 1;
  const maxDia = Math.max(1, ...r.dias.map((d) => d.v));
  const campo = { flex: 1, backgroundColor: C.card, borderWidth: 1, borderColor: C.borda, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: C.texto };

  return (
    <Tela>
      <Cabecalho
        titulo="Relatórios"
        sub={`${rot}: ${dataBR(inter.de)} a ${dataBR(inter.ate)}`}
        voltar={voltar}
        direita={<Pressable onPress={imprimir} hitSlop={10}><Ionicons name="print-outline" size={26} color={C.texto} /></Pressable>}
      />
      <Chips itens={Object.keys(OPCOES)} valor={rot} onChange={escolher} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Botao tipo="escuro" icone="download-outline" texto="Exportar dashboard (fluxo de caixa)" onPress={() => tentar(() => exportarFluxo(inter.de, inter.ate))} />
        {rot === 'Personalizado' ? (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput value={de} onChangeText={setDe} placeholder="DD/MM/AAAA" placeholderTextColor="#A5A5A5" keyboardType="number-pad" maxLength={10} style={campo} />
            <TextInput value={ate} onChangeText={setAte} placeholder="DD/MM/AAAA" placeholderTextColor="#A5A5A5" keyboardType="number-pad" maxLength={10} style={campo} />
            <Botao pequeno texto="Aplicar" onPress={aplicar} />
          </View>
        ) : null}

        <View style={{ backgroundColor: C.escuro, borderRadius: 18, padding: 20 }}>
          <Text style={{ color: '#BDBDBD', fontSize: 12, fontWeight: '700' }}>Total vendido</Text>
          <Text style={{ color: '#fff', fontSize: 38, fontWeight: '800', marginVertical: 4 }}>{R$(r.total)}</Text>
          <View style={{ flexDirection: 'row', gap: 28 }}>
            <View><Text style={{ color: '#BDBDBD', fontSize: 12, fontWeight: '700' }}>Contas</Text><Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>{r.n}</Text></View>
            <View><Text style={{ color: '#BDBDBD', fontSize: 12, fontWeight: '700' }}>Ticket médio</Text><Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>{R$(ticket)}</Text></View>
          </View>
        </View>

        <Cartao>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.texto, marginBottom: 6 }}>Formas de pagamento</Text>
          <Linha rotulo="Dinheiro" valor={R$(r.pag.dinheiro || 0)} />
          <Linha rotulo="PIX" valor={R$(r.pag.pix || 0)} />
          <Linha rotulo="Débito" valor={R$(r.pag.debito || 0)} />
          <Linha rotulo="Crédito" valor={R$(r.pag.credito || 0)} />
          <View style={{ height: 1, backgroundColor: C.borda, marginVertical: 8 }} />
          <Linha rotulo="Taxa de serviço" valor={R$(r.taxa)} />
          <Linha rotulo="Descontos" valor={R$(r.desconto)} />
        </Cartao>

        <Cartao>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.texto, marginBottom: 10 }}>Cozinha x Bar x Balcão</Text>
          <View style={{ height: 12, borderRadius: 6, backgroundColor: C.cinza, flexDirection: 'row', overflow: 'hidden', marginBottom: 10 }}>
            <View style={{ flex: cozinha / soma, backgroundColor: C.primaria }} />
            <View style={{ flex: bar / soma, backgroundColor: C.laranja }} />
            <View style={{ flex: balcao / soma, backgroundColor: C.oceano }} />
          </View>
          <Linha rotulo="Cozinha" valor={R$(cozinha)} cor={C.primaria} />
          <Linha rotulo="Bar" valor={R$(bar)} cor={C.laranja} />
          <Linha rotulo="Balcão" valor={R$(balcao)} cor={C.oceano} />
        </Cartao>

        <Cartao>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.texto, marginBottom: 10 }}>Vendas por dia</Text>
          {r.dias.length === 0 ? <Text style={{ color: C.sub }}>Nenhuma venda neste período.</Text> : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 160 }}>
                {r.dias.map((d) => (
                  <View key={d.dia} style={{ width: 52, alignItems: 'center', justifyContent: 'flex-end' }}>
                    <Text style={{ fontSize: 10, color: C.sub }}>{fmt(d.v)}</Text>
                    <View style={{ width: 26, height: Math.max(4, (d.v / maxDia) * 100), backgroundColor: C.primaria, borderRadius: 6, marginVertical: 3 }} />
                    <Text style={{ fontSize: 11, color: C.texto, fontWeight: '600' }}>{d.dia.slice(8)}/{d.dia.slice(5, 7)}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
        </Cartao>

        {r.top.length ? (
          <Cartao>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.texto, marginBottom: 6 }}>Mais vendidos</Text>
            {r.top.map((t) => <Linha key={t.nome} rotulo={`${t.q}x ${t.nome}`} valor={R$(t.v)} />)}
          </Cartao>
        ) : null}
      </ScrollView>
    </Tela>
  );
}
