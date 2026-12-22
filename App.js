import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { iniciarBanco } from './src/db';
import { Ctx } from './src/contexto';
import Abertura from './src/screens/Abertura';
import Login from './src/screens/Login';
import Mesas from './src/screens/Mesas';
import Mesa from './src/screens/Mesa';
import Fechar from './src/screens/Fechar';
import Fila from './src/screens/Fila';
import Produtos from './src/screens/Produtos';
import Impressora from './src/screens/Impressora';
import Relatorios from './src/screens/Relatorios';
import Admin, { Config } from './src/screens/Admin';

const TELAS = { Abertura, Login, Mesas, Mesa, Fechar, Fila, Produtos, Impressora, Relatorios, Admin, Config };
const INICIO = {
  caixa: { nome: 'Mesas' },
  admin: { nome: 'Mesas' },
  cozinha: { nome: 'Fila', params: { destino: 'cozinha' } },
  bar: { nome: 'Fila', params: { destino: 'bar' } },
  balcao: { nome: 'Fila', params: { destino: 'balcao' } },
};

export default function App() {
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [usuario, setUsuario] = useState(null);
  const [pilha, setPilha] = useState([{ nome: 'Abertura' }]);

  useEffect(() => {
    iniciarBanco().then(() => setPronto(true)).catch((e) => setErro(String((e && e.message) || e)));
  }, []);

  const ir = useCallback((nome, params = {}) => setPilha((p) => [...p, { nome, params }]), []);
  const voltar = useCallback((n) => {
    const k = typeof n === 'number' ? n : 1;
    setPilha((p) => (p.length > k ? p.slice(0, p.length - k) : [p[0]]));
  }, []);
  const entrar = useCallback((papel) => { setUsuario(papel); setPilha([INICIO[papel]]); }, []);
  const sair = useCallback(() => { setUsuario(null); setPilha([{ nome: 'Login' }]); }, []);

  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pilha.length > 1) { voltar(); return true; }
      return pilha[0].nome !== 'Login'; // na tela inicial da função não sai do app; no login, sai
    });
    return () => h.remove();
  }, [pilha, voltar]);

  if (erro) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontSize: 16 }}>Não foi possível abrir o banco de dados: {erro}</Text>
      </View>
    );
  }
  const topo = pilha[pilha.length - 1];
  const Tela = TELAS[topo.nome];
  return (
    <SafeAreaProvider>
      <StatusBar style="light" hidden={topo.nome === 'Abertura'} />
      <Ctx.Provider value={{ usuario, pronto, ir, voltar, entrar, sair }}>
        <Tela key={`${pilha.length}-${topo.nome}`} {...(topo.params || {})} />
      </Ctx.Provider>
    </SafeAreaProvider>
  );
}
