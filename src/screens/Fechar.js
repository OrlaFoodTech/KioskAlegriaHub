import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useApp } from '../contexto';
import { C, Tela, Cabecalho, Botao, Cartao, Linha } from '../theme';
import { cfg, contaPorId, fecharConta, itensConta } from '../db';
import { imprimirOuAvisar, ticketConta } from '../printer';
import { R$, agoraISO, agrupar, num, r2 } from '../utils';

const FORMAS = [['dinheiro', 'Dinheiro'], ['pix', 'PIX'], ['debito', 'Débito'], ['credito', 'Crédito']];
const vazio = { dinheiro: '', pix: '', debito: '', credito: '' };
const txt = (v) => String(r2(v)).replace('.', ',');

export default function Fechar({ contaId, mesa }) {
  const { voltar } = useApp();
  const [conta, setConta] = useState(null);
  const [itens, setItens] = useState([]);
  const [pct, setPct] = useState(10);
  const [taxaOn, setTaxaOn] = useState(true);
  const [desconto, setDesconto] = useState('');
  const [pg, setPg] = useState(vazio);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    (async () => {
      setConta(await contaPorId(contaId));
      setItens(agrupar(await itensConta(contaId)));
      setPct(num(await cfg('taxa')));
    })();
  }, [contaId]);

  // ---- cálculo automático ----
  const subtotal = r2(itens.reduce((a, i) => a + i.preco * i.qtd, 0));
  const taxa = taxaOn ? r2((subtotal * pct) / 100) : 0;
  const desc = Math.min(Math.max(0, num(desconto)), r2(subtotal + taxa));
  const total = r2(subtotal + taxa - desc);
  const din = num(pg.dinheiro);
  const outros = r2(num(pg.pix) + num(pg.debito) + num(pg.credito));
  const dinNecessario = Math.max(0, r2(total - outros));
  const troco = Math.max(0, r2(din - dinNecessario));
  const falta = Math.max(0, r2(total - outros - din));
  const excesso = outros > total + 0.001;
  const pode = !!conta && !excesso && falta < 0.005;

  const resto = (forma) => {
    const demais = FORMAS.filter(([f]) => f !== forma).reduce((a, [f]) => a + num(pg[f]), 0);
    setPg((p) => ({ ...p, [forma]: txt(Math.max(0, total - demais)) }));
  };

  const dadosImpressao = (extra = {}) => ({
    nome: '', mesa, abertaEm: conta.aberta_em, itens, subtotal, taxa, taxaPct: pct, desconto: desc, total, ...extra,
  });

  const previa = async () => {
    const nome = await cfg('nome');
    imprimirOuAvisar(() => [ticketConta({ ...dadosImpressao({ nome }), titulo: 'CAIXA', subtitulo: 'CONFERENCIA - NAO PAGO' })], `Conferência da mesa ${mesa}`);
  };

  const fechar = async () => {
    if (!pode || salvando) return;
    setSalvando(true);
    try {
      const regs = [['dinheiro', r2(din - troco)], ['pix', num(pg.pix)], ['debito', num(pg.debito)], ['credito', num(pg.credito)]]
        .filter(([, v]) => v > 0)
        .map(([forma, valor]) => ({ forma, valor }));
      await fecharConta(contaId, { subtotal, taxa, desconto: desc, total, troco, pagamentos: regs });
      const nome = await cfg('nome');
      const fechadaEm = agoraISO();
      await imprimirOuAvisar(() => [ticketConta({ ...dadosImpressao({ nome }), fechadaEm, pagamentos: regs, troco })], `Conta da mesa ${mesa}`);
      voltar(2);
    } catch (e) {
      setSalvando(false);
      Alert.alert('Erro ao fechar a conta', String((e && e.message) || e));
    }
  };

  const campo = { backgroundColor: '#fff', borderWidth: 1, borderColor: C.borda, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 16, color: C.texto, textAlign: 'right' };

  return (
    <Tela>
      <Cabecalho titulo={`Fechar mesa ${mesa}`} sub="Total calculado automaticamente" voltar={voltar} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
          <Cartao>
            {itens.map((i, k) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 10 }}>
                <Text style={{ flex: 1, color: C.texto }}>{i.qtd}x {i.nome}{i.sabor ? ` (${i.sabor})` : ''}</Text>
                <Text style={{ color: C.texto, fontWeight: '600' }}>{R$(i.qtd * i.preco)}</Text>
              </View>
            ))}
            <View style={{ height: 1, backgroundColor: C.borda, marginVertical: 8 }} />
            <Linha rotulo="Subtotal" valor={R$(subtotal)} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: C.sub, fontSize: 15 }}>Taxa de serviço ({pct}%)</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontWeight: '600', color: C.texto }}>{R$(taxa)}</Text>
                <Switch value={taxaOn} onValueChange={setTaxaOn} trackColor={{ true: C.primaria }} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={{ color: C.sub, fontSize: 15 }}>Desconto (R$)</Text>
              <TextInput value={desconto} onChangeText={setDesconto} keyboardType="decimal-pad" placeholder="0,00" placeholderTextColor="#A5A5A5" style={[campo, { width: 110 }]} />
            </View>
            <View style={{ height: 1, backgroundColor: C.borda, marginVertical: 10 }} />
            <Linha forte rotulo="TOTAL" valor={R$(total)} />
          </Cartao>

          <Cartao>
            <Text style={{ fontSize: 17, fontWeight: '800', color: C.texto, marginBottom: 8 }}>Pagamento</Text>
            {FORMAS.map(([f, rot]) => (
              <View key={f} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Text style={{ width: 78, color: C.texto, fontWeight: '600' }}>{rot}</Text>
                <TextInput value={pg[f]} onChangeText={(v) => setPg((p) => ({ ...p, [f]: v }))} keyboardType="decimal-pad" placeholder="0,00" placeholderTextColor="#A5A5A5" style={[campo, { flex: 1 }]} />
                <Pressable onPress={() => resto(f)} style={{ backgroundColor: C.cinza, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11 }}>
                  <Text style={{ fontWeight: '700', color: C.texto, fontSize: 13 }}>Restante</Text>
                </Pressable>
              </View>
            ))}
            {excesso ? <Text style={{ color: C.primaria, fontWeight: '700' }}>PIX/cartão maior que o total da conta.</Text> : falta > 0.005 ? (
              <Linha forte cor={C.primaria} rotulo="Falta" valor={R$(falta)} />
            ) : troco > 0 ? (
              <Linha forte cor={C.verde} rotulo="Troco" valor={R$(troco)} />
            ) : (
              <Linha forte cor={C.verde} rotulo="Pagamento completo" valor="OK" />
            )}
          </Cartao>
        </ScrollView>
        <View style={{ padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: C.borda, backgroundColor: C.card }}>
          <Botao tipo="suave" icone="print-outline" texto="Imprimir conferência" onPress={previa} desabilitado={!conta || !itens.length} />
          <Botao icone="checkmark-circle-outline" texto={total > 0 ? 'Fechar conta e imprimir' : 'Liberar mesa'} desabilitado={!pode || salvando} onPress={fechar} />
        </View>
      </KeyboardAvoidingView>
    </Tela>
  );
}
