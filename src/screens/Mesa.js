import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useVoltarFisico } from '../contexto';
import { C, Tela, Cabecalho, Botao, Chip, Chips, Cartao, Rotulo } from '../theme';
import { cancelarItem, contaAberta, entregarProntos, itensConta, lancarItens, listarProdutos } from '../db';
import { CATEGORIAS, FUNCAO_IMPRESSA, NOME_DESTINO, SABORES } from '../menu';
import { imprimirOuAvisar, ticketPedido } from '../printer';
import { R$, horaBR, r2 } from '../utils';

const ROTULO = { caixa: 'Caixa', admin: 'Admin', cozinha: 'Cozinha', bar: 'Bar', balcao: 'Balcão' };
const STATUS = {
  pendente: ['Preparando', C.aviso, C.avisoTexto],
  pronto: ['Pronto', C.verdeSuave, C.verde],
  entregue: ['Entregue', C.cinza, C.sub],
};

function Passo({ valor, onMais, onMenos }) {
  const b = { width: 38, height: 38, borderRadius: 19, backgroundColor: C.cinza, alignItems: 'center', justifyContent: 'center' };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable onPress={onMenos} style={b}><Ionicons name="remove" size={20} color={C.texto} /></Pressable>
      <Text style={{ fontSize: 20, fontWeight: '800', minWidth: 28, textAlign: 'center', color: C.texto }}>{valor}</Text>
      <Pressable onPress={onMais} style={b}><Ionicons name="add" size={20} color={C.texto} /></Pressable>
    </View>
  );
}

function ItemForm({ produto, onCancelar, onAdicionar }) {
  const [qtd, setQtd] = useState(1);
  const [sabor, setSabor] = useState('');
  const [gelo, setGelo] = useState('');
  const [obs, setObs] = useState('');
  const opcoes = produto.sabores && produto.sabores !== 'gelo' ? SABORES[produto.sabores] : null;
  const comGelo = produto.sabores === 'gelo' || produto.sabores === 'refrigerantes';
  const saborFinal = [sabor, gelo].filter(Boolean).join(' · ');
  useVoltarFisico(true, onCancelar);
  return (
    <Tela>
      <Cabecalho titulo={produto.nome} sub={R$(produto.preco)} voltar={onCancelar} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.texto }}>Quantidade</Text>
            <Passo valor={qtd} onMenos={() => setQtd((q) => Math.max(1, q - 1))} onMais={() => setQtd((q) => q + 1)} />
          </View>
          {opcoes ? (
            <View>
              <Rotulo>Sabor (obrigatório)</Rotulo>
              <Chips itens={opcoes} valor={sabor} onChange={setSabor} quebra />
            </View>
          ) : null}
          {comGelo ? (
            <View>
              <Rotulo>Gelo (opcional)</Rotulo>
              <Chips itens={['Sem gelo', ...SABORES.gelo]} valor={gelo || 'Sem gelo'} onChange={(v) => setGelo(v === 'Sem gelo' ? '' : v)} quebra />
            </View>
          ) : null}
          <View>
            <Rotulo>Observação</Rotulo>
            <TextInput
              value={obs}
              onChangeText={setObs}
              placeholder="Ex.: sem cebola, bem gelada"
              placeholderTextColor="#A5A5A5"
              style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.borda, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.texto }}
            />
          </View>
        </ScrollView>
        <View style={{ padding: 16 }}>
          <Botao texto={`Adicionar · ${R$(produto.preco * qtd)}`} desabilitado={!!opcoes && !sabor} onPress={() => onAdicionar(qtd, saborFinal, obs.trim())} />
        </View>
      </KeyboardAvoidingView>
    </Tela>
  );
}

function Cardapio({ fechar, adicionar, qtdCarrinho }) {
  const [prods, setProds] = useState([]);
  const [cat, setCat] = useState('Todos');
  const [busca, setBusca] = useState('');
  const [sel, setSel] = useState(null);
  useEffect(() => { listarProdutos().then(setProds); }, []);
  useVoltarFisico(!sel, fechar);

  const lista = useMemo(() => {
    const b = busca.trim().toLowerCase();
    return prods.filter((p) => (cat === 'Todos' || p.categoria === cat) && (!b || p.nome.toLowerCase().includes(b) || p.codigo === b));
  }, [prods, cat, busca]);

  if (sel) {
    return <ItemForm produto={sel} onCancelar={() => setSel(null)} onAdicionar={(q, s, o) => { adicionar(sel, q, s, o); setSel(null); }} />;
  }
  return (
    <Tela>
      <Cabecalho titulo="Cardápio" sub="Toque no item para adicionar" voltar={fechar} />
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar por nome ou número"
          placeholderTextColor="#A5A5A5"
          style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.borda, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: C.texto }}
        />
      </View>
      <Chips itens={['Todos', ...CATEGORIAS]} valor={cat} onChange={setCat} />
      <FlatList
        data={lista}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: p }) => {
          const esgotado = p.controla && p.estoque <= 0;
          return (
            <Pressable onPress={() => setSel(p)} style={({ pressed }) => ({ backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.borda, padding: 14, flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.texto }}>{p.nome}</Text>
                <Text style={{ fontSize: 12, color: esgotado ? C.primaria : C.sub, marginTop: 2 }}>
                  {p.codigo ? `Nº ${p.codigo} · ` : ''}{p.categoria}{p.controla ? (esgotado ? ' · Estoque zerado' : ` · ${p.estoque} em estoque`) : ''}
                </Text>
              </View>
              <Text style={{ fontSize: 16, fontWeight: '800', color: C.texto }}>{R$(p.preco)}</Text>
            </Pressable>
          );
        }}
      />
      {qtdCarrinho > 0 ? (
        <View style={{ padding: 16 }}>
          <Botao tipo="escuro" icone="receipt-outline" texto={`Ver pedido (${qtdCarrinho})`} onPress={fechar} />
        </View>
      ) : null}
    </Tela>
  );
}

export default function Mesa({ mesa }) {
  const { voltar, ir, usuario } = useApp();
  const [conta, setConta] = useState(null);
  const [itens, setItens] = useState([]);
  const [carrinho, setCarrinho] = useState([]);
  const [cardapio, setCardapio] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    const c = await contaAberta(mesa);
    setConta(c);
    setItens(c ? await itensConta(c.id) : []);
  }, [mesa]);
  useEffect(() => { carregar(); }, [carregar]);

  const subtotal = r2(itens.reduce((a, i) => a + i.preco * i.qtd, 0));
  const totalCarrinho = r2(carrinho.reduce((a, i) => a + i.produto.preco * i.qtd, 0));
  const qtdCarrinho = carrinho.reduce((a, i) => a + i.qtd, 0);
  const prontos = itens.filter((i) => i.status === 'pronto').length;

  const adicionar = (produto, qtd, sabor, obs) =>
    setCarrinho((c) => {
      const k = `${produto.id}|${sabor || ''}|${obs || ''}`;
      return c.find((i) => i.k === k)
        ? c.map((i) => (i.k === k ? { ...i, qtd: i.qtd + qtd } : i))
        : [...c, { k, produto, qtd, sabor, obs }];
    });
  const mudarQtd = (k, d) => setCarrinho((c) => c.map((i) => (i.k === k ? { ...i, qtd: i.qtd + d } : i)).filter((i) => i.qtd > 0));

  const enviar = () => {
    if (!carrinho.length || enviando) return;
    const seguir = async () => {
      setEnviando(true);
      try {
        const { itens: novos } = await lancarItens(mesa, carrinho);
        setCarrinho([]);
        await carregar();
        const grupos = ['cozinha', 'bar', 'balcao'].map((d) => ({ d, lista: novos.filter((i) => i.destino === d) })).filter((g) => g.lista.length);
        await imprimirOuAvisar(
          () => grupos.map((g) => ticketPedido({ funcao: FUNCAO_IMPRESSA[g.d], mesa, itens: g.lista, quem: ROTULO[usuario] || '-' })),
          `Pedido da mesa ${mesa}`
        );
      } catch (e) {
        Alert.alert('Erro ao enviar o pedido', String((e && e.message) || e));
      } finally {
        setEnviando(false);
      }
    };
    const faltam = carrinho.filter((i) => i.produto.controla && i.produto.estoque < i.qtd);
    if (faltam.length) {
      Alert.alert('Estoque insuficiente', faltam.map((i) => `• ${i.produto.nome}: restam ${i.produto.estoque}`).join('\n') + '\n\nEnviar mesmo assim?', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Enviar', onPress: seguir },
      ]);
    } else seguir();
  };

  const cancelar = (i) =>
    Alert.alert('Cancelar item?', `${i.qtd}x ${i.nome}\nO estoque será devolvido.`, [
      { text: 'Não', style: 'cancel' },
      { text: 'Cancelar item', style: 'destructive', onPress: async () => { await cancelarItem(i.id); carregar(); } },
    ]);

  const entregar = async () => { await entregarProntos(conta.id); carregar(); };

  if (cardapio) return <Cardapio fechar={() => setCardapio(false)} adicionar={adicionar} qtdCarrinho={qtdCarrinho} />;

  return (
    <Tela>
      <Cabecalho
        titulo={`Mesa ${mesa}`}
        sub={conta ? `Aberta às ${horaBR(conta.aberta_em)} · ${R$(subtotal)}` : 'Livre'}
        voltar={voltar}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Botao icone="add-circle-outline" texto="Adicionar item" onPress={() => setCardapio(true)} />

        {carrinho.length ? (
          <Cartao>
            <Text style={{ fontSize: 17, fontWeight: '800', color: C.texto, marginBottom: 8 }}>Novo pedido</Text>
            {carrinho.map((i) => (
              <View key={i.k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.borda }}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontWeight: '700', color: C.texto }}>{i.produto.nome}</Text>
                  {i.sabor ? <Text style={{ color: C.sub, fontSize: 13 }}>Sabor: {i.sabor}</Text> : null}
                  {i.obs ? <Text style={{ color: C.sub, fontSize: 13 }}>Obs: {i.obs}</Text> : null}
                  <Text style={{ color: C.sub, fontSize: 13 }}>{R$(i.produto.preco * i.qtd)}</Text>
                </View>
                <Passo valor={i.qtd} onMenos={() => mudarQtd(i.k, -1)} onMais={() => mudarQtd(i.k, 1)} />
              </View>
            ))}
          </Cartao>
        ) : null}

        <Cartao>
          <Text style={{ fontSize: 17, fontWeight: '800', color: C.texto, marginBottom: 4 }}>Consumo da mesa</Text>
          {itens.length === 0 ? <Text style={{ color: C.sub, paddingVertical: 8 }}>Nenhum item enviado ainda.</Text> : null}
          {itens.map((i) => {
            const [rot, fundo, cor] = STATUS[i.status] || STATUS.pendente;
            return (
              <View key={i.id} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.borda, gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: C.texto, fontSize: 15 }}>{i.qtd}x {i.nome}</Text>
                  {i.sabor ? <Text style={{ color: C.sub, fontSize: 13 }}>Sabor: {i.sabor}</Text> : null}
                  {i.obs ? <Text style={{ color: C.sub, fontSize: 13 }}>Obs: {i.obs}</Text> : null}
                  <View style={{ alignSelf: 'flex-start', backgroundColor: fundo, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2, marginTop: 4 }}>
                    <Text style={{ color: cor, fontSize: 12, fontWeight: '700' }}>{NOME_DESTINO[i.destino] || i.destino} · {rot}</Text>
                  </View>
                </View>
                <Text style={{ fontWeight: '700', color: C.texto }}>{R$(i.preco * i.qtd)}</Text>
                <Pressable onPress={() => cancelar(i)} hitSlop={10}><Ionicons name="close-circle-outline" size={22} color={C.sub} /></Pressable>
              </View>
            );
          })}
        </Cartao>
      </ScrollView>

      <View style={{ padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: C.borda, backgroundColor: C.card }}>
        {carrinho.length ? (
          <Botao icone="send" texto={enviando ? 'Enviando...' : `Enviar pedido · ${R$(totalCarrinho)}`} desabilitado={enviando} onPress={enviar} />
        ) : conta && itens.length ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {prontos > 0 ? <Botao style={{ flex: 1 }} tipo="verde" icone="checkmark-done" texto="Entregar prontos" onPress={entregar} /> : null}
            <Botao style={{ flex: 1 }} tipo="escuro" icone="cash-outline" texto="Fechar conta" onPress={() => ir('Fechar', { contaId: conta.id, mesa })} />
          </View>
        ) : (
          <Text style={{ textAlign: 'center', color: C.sub }}>Adicione itens para abrir a conta desta mesa.</Text>
        )}
      </View>
    </Tela>
  );
}
