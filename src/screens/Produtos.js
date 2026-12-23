import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useVoltarFisico } from '../contexto';
import { C, Tela, Cabecalho, Botao, Chip, Chips, Campo, Rotulo } from '../theme';
import { listarProdutos, salvarProduto } from '../db';
import { CATEGORIAS, NOME_DESTINO } from '../menu';
import { exportarEstoque, tentar } from '../exportar';
import { R$, num } from '../utils';

const vazio = { id: null, codigo: '', nome: '', preco: '', categoria: CATEGORIAS[0], destino: 'cozinha', controla: false, estoque: '0', minimo: '0', sabores: '', ativo: true };
const baixo = (p) => p.controla && p.estoque <= p.minimo;
const SAB = { Nenhum: '', Polpa: 'polpa', Fruta: 'fruta', 'Gelo (opcional)': 'gelo' };

function Formulario({ inicial, onCancelar, onSalvo }) {
  const [f, setF] = useState(inicial);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  useVoltarFisico(true, onCancelar);

  const salvar = async () => {
    if (!f.nome.trim()) return Alert.alert('Informe o nome do produto');
    if (f.preco === '' || num(f.preco) < 0) return Alert.alert('Informe o preço');
    await salvarProduto({ ...f, preco: num(f.preco) });
    onSalvo();
  };
  const entrada = (n) => set('estoque')(String((parseInt(f.estoque, 10) || 0) + n));

  return (
    <Tela>
      <Cabecalho titulo={f.id ? 'Editar produto' : 'Novo produto'} voltar={onCancelar} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          <Campo rotulo="Nome" value={f.nome} onChangeText={set('nome')} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Campo rotulo="Preço (R$)" value={f.preco} onChangeText={set('preco')} keyboardType="decimal-pad" placeholder="0,00" /></View>
            <View style={{ flex: 1 }}><Campo rotulo="Número do cardápio" value={f.codigo} onChangeText={set('codigo')} keyboardType="number-pad" /></View>
          </View>
          <Rotulo>Categoria</Rotulo>
          <View style={{ marginBottom: 14 }}><Chips itens={CATEGORIAS} valor={f.categoria} onChange={set('categoria')} quebra /></View>
          <Rotulo>Enviar o pedido para</Rotulo>
          <View style={{ marginBottom: 14 }}>
            <Chips itens={Object.values(NOME_DESTINO)} valor={NOME_DESTINO[f.destino]} onChange={(v) => set('destino')(Object.keys(NOME_DESTINO).find((k) => NOME_DESTINO[k] === v))} quebra />
          </View>
          <Rotulo>Sabores obrigatórios</Rotulo>
          <View style={{ marginBottom: 14 }}>
            <Chips itens={Object.keys(SAB)} valor={Object.keys(SAB).find((k) => SAB[k] === (f.sabores || ''))} onChange={(v) => set('sabores')(SAB[v])} quebra />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.texto }}>Controlar estoque</Text>
            <Switch value={f.controla} onValueChange={set('controla')} trackColor={{ true: C.primaria }} />
          </View>
          {f.controla ? (
            <View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}><Campo rotulo="Estoque atual" value={f.estoque} onChangeText={set('estoque')} keyboardType="number-pad" /></View>
                <View style={{ flex: 1 }}><Campo rotulo="Estoque mínimo (alerta)" value={f.minimo} onChangeText={set('minimo')} keyboardType="number-pad" /></View>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {[1, 6, 12, 24].map((n) => <Chip key={n} texto={`+${n}`} onPress={() => entrada(n)} />)}
              </View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.texto }}>Aparece no cardápio</Text>
            <Switch value={f.ativo} onValueChange={set('ativo')} trackColor={{ true: C.primaria }} />
          </View>
        </ScrollView>
        <View style={{ padding: 16, flexDirection: 'row', gap: 10 }}>
          <Botao style={{ flex: 1 }} tipo="suave" texto="Cancelar" onPress={onCancelar} />
          <Botao style={{ flex: 1 }} texto="Salvar" onPress={salvar} />
        </View>
      </KeyboardAvoidingView>
    </Tela>
  );
}

export default function Produtos({ filtro: filtroInicial = 'Todos' }) {
  const { voltar } = useApp();
  const [lista, setLista] = useState([]);
  const [filtro, setFiltro] = useState(filtroInicial);
  const [busca, setBusca] = useState('');
  const [form, setForm] = useState(null);

  const carregar = useCallback(() => listarProdutos(true).then(setLista), []);
  useEffect(() => { carregar(); }, [carregar]);

  const itens = useMemo(() => {
    const b = busca.trim().toLowerCase();
    return lista.filter((p) => {
      const okF = filtro === 'Todos' ? true : filtro === 'Estoque baixo' ? baixo(p) : p.categoria === filtro;
      return okF && (!b || p.nome.toLowerCase().includes(b) || p.codigo === b);
    });
  }, [lista, filtro, busca]);

  const editar = (p) =>
    setForm({ ...p, preco: String(p.preco).replace('.', ','), estoque: String(p.estoque), minimo: String(p.minimo), controla: !!p.controla, ativo: !!p.ativo, sabores: p.sabores || '', codigo: p.codigo || '' });

  if (form) return <Formulario inicial={form} onCancelar={() => setForm(null)} onSalvo={() => { setForm(null); carregar(); }} />;

  return (
    <Tela>
      <Cabecalho titulo="Produtos e estoque" sub={`${lista.length} produtos`} voltar={voltar} direita={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => tentar(exportarEstoque)} hitSlop={8} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.cinza, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="download-outline" size={20} color={C.texto} />
            </Pressable>
            <Botao pequeno tipo="suave" icone="add" texto="Novo" onPress={() => setForm(vazio)} />
          </View>
        } />
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TextInput value={busca} onChangeText={setBusca} placeholder="Buscar produto" placeholderTextColor="#A5A5A5" style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.borda, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: C.texto }} />
      </View>
      <Chips itens={['Todos', 'Estoque baixo', ...CATEGORIAS]} valor={filtro} onChange={setFiltro} />
      <FlatList
        data={itens}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: C.sub, marginTop: 30 }}>Nenhum produto neste filtro.</Text>}
        renderItem={({ item: p }) => {
          const b = baixo(p);
          return (
            <Pressable onPress={() => editar(p)} style={({ pressed }) => ({ backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.borda, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: p.ativo ? (pressed ? 0.8 : 1) : 0.5 })}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.texto }}>{p.nome}</Text>
                <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{p.categoria} · {NOME_DESTINO[p.destino] || p.destino} · {R$(p.preco)}{p.ativo ? '' : ' · oculto'}</Text>
              </View>
              <View style={{ minWidth: 70, alignItems: 'center', borderRadius: 12, paddingVertical: 6, paddingHorizontal: 8, backgroundColor: b ? C.vermelhoSuave : C.cinza }}>
                {p.controla ? (
                  <>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: b ? C.primaria : C.texto }}>{p.estoque}</Text>
                    <Text style={{ fontSize: 11, color: C.sub }}>mín {p.minimo}</Text>
                  </>
                ) : (
                  <Text style={{ fontSize: 11, color: C.sub, textAlign: 'center' }}>sem{'\n'}controle</Text>
                )}
              </View>
            </Pressable>
          );
        }}
      />
    </Tela>
  );
}
