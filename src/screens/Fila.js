import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useApp } from '../contexto';
import { C, Tela, Cabecalho, Botao, Cartao } from '../theme';
import { filaDestino, marcarPronto } from '../db';
import { FUNCAO_IMPRESSA, NOME_DESTINO } from '../menu';
import { imprimirOuAvisar, ticketPedido } from '../printer';
import { minutosDesde } from '../utils';

// Tela da Cozinha e do Bar: pedidos pendentes por mesa
export default function Fila({ destino }) {
  const { usuario, voltar, sair } = useApp();
  const [grupos, setGrupos] = useState([]);
  const cor = { cozinha: C.primaria, bar: C.laranja, balcao: C.oceano }[destino] || C.primaria;

  const carregar = useCallback(async () => {
    const l = await filaDestino(destino);
    const m = new Map();
    l.forEach((i) => {
      if (!m.has(i.conta_id)) m.set(i.conta_id, { contaId: i.conta_id, mesa: i.mesa, desde: i.criado_em, itens: [] });
      m.get(i.conta_id).itens.push(i);
    });
    setGrupos([...m.values()]);
  }, [destino]);

  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 3000);
    return () => clearInterval(t);
  }, [carregar]);

  const pronto = async (g) => { await marcarPronto(g.itens.map((i) => i.id)); carregar(); };
  const reimprimir = (g) =>
    imprimirOuAvisar(() => [ticketPedido({ funcao: FUNCAO_IMPRESSA[destino], mesa: g.mesa, itens: g.itens, quem: 'Reimpressao' })], `Mesa ${g.mesa}`);

  const proprio = usuario === destino; // cozinha/bar entram direto; admin só visita
  return (
    <Tela>
      <Cabecalho
        titulo={NOME_DESTINO[destino]}
        logo
        sub={`${grupos.length} pedido(s) pendente(s)`}
        voltar={proprio ? undefined : voltar}
        direita={proprio ? <Botao pequeno tipo="suave" icone="log-out-outline" texto="Sair" onPress={sair} /> : null}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {grupos.length === 0 ? (
          <Text style={{ textAlign: 'center', color: C.sub, marginTop: 40, fontSize: 16 }}>Nenhum pedido pendente.</Text>
        ) : null}
        {grupos.map((g) => (
          <Cartao key={g.contaId} style={{ borderLeftWidth: 5, borderLeftColor: cor }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={{ fontSize: 24, fontWeight: '800', color: C.texto }}>Mesa {g.mesa}</Text>
              <Text style={{ color: minutosDesde(g.desde) >= 15 ? C.primaria : C.sub, fontWeight: '700' }}>há {minutosDesde(g.desde)} min</Text>
            </View>
            <View style={{ marginVertical: 10, gap: 6 }}>
              {g.itens.map((i) => (
                <View key={i.id}>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: C.texto }}>{i.qtd}x {i.nome}</Text>
                  {i.sabor ? <Text style={{ color: C.sub }}>   Sabor: {i.sabor}</Text> : null}
                  {i.obs ? <Text style={{ color: C.sub }}>   Obs: {i.obs}</Text> : null}
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Botao style={{ flex: 1 }} tipo="suave" icone="print-outline" texto="Reimprimir" onPress={() => reimprimir(g)} />
              <Botao style={{ flex: 1 }} tipo="verde" icone="checkmark" texto="Pronto" onPress={() => pronto(g)} />
            </View>
          </Cartao>
        ))}
      </ScrollView>
    </Tela>
  );
}
