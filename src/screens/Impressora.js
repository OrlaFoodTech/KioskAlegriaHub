import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../contexto';
import { C, Tela, Cabecalho, Botao, Cartao, Aviso } from '../theme';
import { cfg, setCfg } from '../db';
import { bluetoothDisponivel, imprimirOuAvisar, listarPareadas, ticketTeste } from '../printer';

export default function Impressora() {
  const { voltar } = useApp();
  const [salva, setSalva] = useState(null);
  const [pareadas, setPareadas] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const disp = bluetoothDisponivel();

  useEffect(() => {
    (async () => {
      const endereco = await cfg('impressora_endereco');
      if (endereco) setSalva({ nome: await cfg('impressora_nome'), endereco });
    })();
  }, []);

  const buscar = async () => {
    setBuscando(true);
    try { setPareadas(await listarPareadas()); }
    catch (e) { Alert.alert('Bluetooth', String((e && e.message) || e)); }
    setBuscando(false);
  };
  const escolher = async (p) => {
    await setCfg('impressora_nome', p.nome);
    await setCfg('impressora_endereco', p.endereco);
    setSalva(p);
  };
  const testar = async () => {
    const nome = await cfg('nome');
    const ok = await imprimirOuAvisar(() => [ticketTeste(nome)], 'Teste de impressão', true);
    if (ok) Alert.alert('Teste enviado', 'Confira o papel na impressora.');
  };

  return (
    <Tela>
      <Cabecalho titulo="Impressora Bluetooth" sub="Térmica 58 mm (ESC/POS)" voltar={voltar} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Cartao>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Ionicons name="print" size={22} color={C.texto} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: C.texto }}>{salva ? salva.nome : 'Nenhuma impressora salva'}</Text>
              {salva ? <Text style={{ color: C.sub, fontSize: 12 }}>{salva.endereco}</Text> : null}
            </View>
          </View>
          <Botao icone="document-text-outline" texto="Imprimir teste" desabilitado={!salva || !disp} onPress={testar} />
        </Cartao>

        {!disp ? (
          <Aviso
            titulo="Impressão disponível só no app Android instalado"
            texto="No Expo Go e na prévia web não há acesso ao Bluetooth. Gere o APK (veja o LEIAME) para imprimir. Os pedidos continuam indo para as telas normalmente."
            icone="information-circle"
          />
        ) : (
          <Cartao>
            <Text style={{ fontSize: 17, fontWeight: '800', color: C.texto }}>Impressoras pareadas</Text>
            <Text style={{ color: C.sub, marginVertical: 6, lineHeight: 19 }}>
              Primeiro pareie a impressora em Configurações › Bluetooth do Android (senha 0000 ou 1234). Depois toque em Buscar e escolha.
            </Text>
            <Botao tipo="suave" icone="bluetooth" texto={buscando ? 'Buscando...' : 'Buscar pareadas'} onPress={buscar} desabilitado={buscando} />
            {pareadas.map((p) => (
              <Pressable key={p.endereco} onPress={() => escolher(p)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.borda, marginTop: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: C.texto }}>{p.nome}</Text>
                  <Text style={{ color: C.sub, fontSize: 12 }}>{p.endereco}</Text>
                </View>
                {salva && salva.endereco === p.endereco ? <Ionicons name="checkmark-circle" size={22} color={C.verde} /> : <Text style={{ color: C.primaria, fontWeight: '700' }}>Usar</Text>}
              </Pressable>
            ))}
          </Cartao>
        )}
      </ScrollView>
    </Tela>
  );
}
