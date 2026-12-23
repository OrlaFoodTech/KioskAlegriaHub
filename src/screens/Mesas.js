import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useApp } from '../contexto';
import { C, Tela, Cabecalho, Botao, Aviso } from '../theme';
import { cfg, qtdEstoqueBaixo, statusMesas } from '../db';
import { R$ } from '../utils';

export default function Mesas() {
  const { usuario, ir, sair } = useApp();
  const [mesas, setMesas] = useState([]);
  const [baixo, setBaixo] = useState(0);

  const carregar = useCallback(async () => {
    const n = parseInt(await cfg('mesas'), 10) || 60;
    const st = await statusMesas();
    const l = Array.from({ length: n }, (_, i) => ({ n: i + 1, ...(st[i + 1] || {}) }));
    while (l.length % 3) l.push(null); // completa a última linha da grade
    setMesas(l);
    setBaixo(await qtdEstoqueBaixo());
  }, []);

  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 4000);
    return () => clearInterval(t);
  }, [carregar]);

  const reais = mesas.filter(Boolean);
  const ocupadas = reais.filter((m) => m.contaId).length;
  const admin = usuario === 'admin';

  const Legenda = ({ borda, fundo, texto }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 14, height: 14, borderRadius: 4, borderWidth: 1.5, borderColor: borda, backgroundColor: fundo }} />
      <Text style={{ fontSize: 13, color: C.sub }}>{texto}</Text>
    </View>
  );

  const renderCelula = ({ item: m }) => {
    if (!m) return <View style={{ flex: 1 }} />;
    const pronta = m.contaId && m.prontos > 0;
    const est = pronta
      ? { fundo: C.verdeSuave, borda: C.verde, txt: 'Pedido pronto', cor: C.verde }
      : m.contaId
      ? { fundo: C.vermelhoSuave, borda: C.primaria, txt: R$(m.total), cor: C.primaria }
      : { fundo: C.card, borda: C.borda, txt: 'Livre', cor: C.sub };
    return (
      <Pressable onPress={() => ir('Mesa', { mesa: m.n })} style={({ pressed }) => ({ flex: 1, backgroundColor: est.fundo, borderWidth: 1.5, borderColor: est.borda, borderRadius: 14, padding: 12, opacity: pressed ? 0.8 : 1 })}>
        <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 1, color: C.sub }}>MESA</Text>
        <Text style={{ fontSize: 32, fontWeight: '800', color: C.texto, marginTop: 2 }}>{m.n}</Text>
        <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: est.cor, marginTop: 2 }}>{est.txt}</Text>
      </Pressable>
    );
  };

  return (
    <Tela>
      <Cabecalho
        titulo="Mesas"
        logo
        sub={`${ocupadas} ocupada(s) · ${reais.length - ocupadas} livre(s)`}
        direita={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {admin ? <Botao pequeno tipo="suave" icone="settings-outline" texto="Admin" onPress={() => ir('Admin')} /> : null}
            <Botao pequeno tipo="suave" icone="log-out-outline" texto="Sair" onPress={sair} />
          </View>
        }
      />
      <FlatList
        data={mesas}
        numColumns={3}
        keyExtractor={(m, i) => (m ? String(m.n) : 'v' + i)}
        renderItem={renderCelula}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 4 }}>
            {baixo > 0 ? <Aviso titulo={`${baixo} produto(s) com estoque baixo ou zerado`} onPress={admin ? () => ir('Produtos', { filtro: 'Estoque baixo' }) : undefined} /> : null}
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Legenda borda={C.borda} fundo={C.card} texto="Livre" />
              <Legenda borda={C.primaria} fundo={C.vermelhoSuave} texto="Ocupada" />
              <Legenda borda={C.verde} fundo={C.verdeSuave} texto="Pedido pronto" />
            </View>
          </View>
        }
      />
    </Tela>
  );
}
