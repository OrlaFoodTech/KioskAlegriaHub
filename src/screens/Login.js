import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../contexto';
import { cfg } from '../db';
import { C } from '../theme';

const LINHAS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', '<']];

const PADRAO_PINS = {
  caixa: '1357',
  cozinha: '2468',
  bar: '9753',
  balcao: '3186',
  admin: '4826',
};

export default function Login() {
  const { entrar } = useApp();
  const ins = useSafeAreaInsets();
  const [pin, setPin] = useState('');
  const [erro, setErro] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [nome, setNome] = useState('Kiosk da Alegria');

  useEffect(() => {
    cfg('nome')
      .then((n) => n && setNome(n))
      .catch(() => {});
  }, []);

  const apagar = () => {
    if (verificando) return;
    setErro('');
    setPin((p) => p.slice(0, -1));
  };

  const digitar = async (d) => {
    if (verificando || pin.length >= 4) return;
    const novo = pin + d;
    setPin(novo);
    setErro('');
    if (novo.length < 4) return;

    setVerificando(true);
    try {
      const chaves = Object.keys(PADRAO_PINS);
      const leituras = await Promise.all(
        chaves.map(async (papel) => {
          const lido = await cfg(`pin_${papel}`);
          const limpo = String(lido ?? '').trim();
          const final = /^\d{4}$/.test(limpo) ? limpo : PADRAO_PINS[papel];
          return { papel, lido, final };
        })
      );

      const pins = Object.fromEntries(leituras.map((item) => [item.papel, item.final]));
      const papel = chaves.find((k) => pins[k] === novo);

      if (papel) {
        entrar(papel);
      } else {
        setErro('PIN incorreto');
        // DIAGNÓSTICO TEMPORÁRIO (remova após testar):
        Alert.alert(
          'Debug PIN',
          leituras
            .map((i) => `${i.papel}: lido=${JSON.stringify(i.lido)} -> usando=${i.final}`)
            .join('\n')
        );
        setTimeout(() => {
          setPin('');
          setVerificando(false);
        }, 300);
      }
    } catch (e) {
      setErro('Erro ao ler PIN');
      Alert.alert('Debug Erro PIN', String(e?.message || e));
      setTimeout(() => {
        setPin('');
        setVerificando(false);
      }, 300);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#F2A33A' }}>
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: 24, paddingTop: ins.top + 24 }}>
        <Text style={{ fontSize: 56 }}>🏖️</Text>
        <Text style={{ color: '#fff', fontSize: 34, fontWeight: '800' }}>{nome}</Text>
        <Text style={{ color: '#FFF3DC', fontSize: 14, marginTop: 4 }}>Pedidos · Cozinha · Bar · Balcão · Caixa</Text>
      </View>
      <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: ins.bottom + 20 }}>
        <Text style={{ textAlign: 'center', fontSize: 22, fontWeight: '800', color: C.texto }}>Digite seu PIN</Text>
        <Text style={{ textAlign: 'center', color: C.sub, marginTop: 4 }}>Cada função tem um PIN de 4 dígitos</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginVertical: 18 }}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                borderWidth: 1.5,
                borderColor: erro ? C.primaria : C.sub,
                backgroundColor: i < pin.length ? (erro ? C.primaria : C.texto) : 'transparent',
              }}
            />
          ))}
        </View>
        <Text style={{ textAlign: 'center', color: C.primaria, fontWeight: '700', height: 20, marginTop: -8, marginBottom: 6 }}>
          {erro}
        </Text>
        {LINHAS.map((linha, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
            {linha.map((t, i) =>
              t === '' ? (
                <View key={i} style={{ flex: 1 }} />
              ) : (
                <Pressable
                  key={i}
                  onPress={() => (t === '<' ? apagar() : digitar(t))}
                  style={({ pressed }) => ({
                    flex: 1,
                    height: 62,
                    borderRadius: 14,
                    backgroundColor: pressed ? '#DADADA' : C.cinza,
                    alignItems: 'center',
                    justifyContent: 'center',
                  })}
                >
                  {t === '<' ? (
                    <Ionicons name="backspace-outline" size={26} color={C.texto} />
                  ) : (
                    <Text style={{ fontSize: 26, fontWeight: '700', color: C.texto }}>{t}</Text>
                  )}
                </Pressable>
              )
            )}
          </View>
        ))}
      </View>
    </View>
  );
}