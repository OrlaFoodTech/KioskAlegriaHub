import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useApp } from '../contexto';
import { GIF_KIOSK, GIF_ORLA } from '../logos';

// Abertura do app: 1) logo animado da desenvolvedora (OrlaFoodTech)  2) logo animado do estabelecimento (Kiosk Alegria 42)
const DURACAO_ORLA = 3000;
const DURACAO_KIOSK = 3000;

function Entrada({ cor, children }) {
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(o, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, [o]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: cor, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', opacity: o }]}>
      {children}
    </Animated.View>
  );
}

export default function Abertura() {
  const { pronto, sair } = useApp();
  const { width } = useWindowDimensions();
  const [fase, setFase] = useState(1);
  const [fim, setFim] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setFase(2), DURACAO_ORLA);
    const t2 = setTimeout(() => setFim(true), DURACAO_ORLA + DURACAO_KIOSK);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // só segue para o login quando a animação termina E o banco de dados está pronto
  useEffect(() => { if (fim && pronto) sair(); }, [fim, pronto, sair]);

  const larOrla = Math.min(width * 1.3, 780); // o GIF tem margens; ampliar deixa o logo maior
  const larKiosk = Math.min(width * 1.78, 1100); // o selo ocupa ~45% da largura do quadro

  return (
    <Pressable style={{ flex: 1, backgroundColor: '#F8FBFC' }} onPress={() => setFim(true)}>
      <Entrada cor="#F8FBFC">
        <Image source={GIF_ORLA} style={{ width: larOrla, height: (larOrla * 9) / 16 }} contentFit="contain" />
      </Entrada>
      {fase === 2 ? (
        <Entrada cor="#010101">
          <Image source={GIF_KIOSK} style={{ width: larKiosk, height: (larKiosk * 9) / 16 }} contentFit="contain" />
        </Entrada>
      ) : null}
      <Text style={{ position: 'absolute', bottom: 30, alignSelf: 'center', fontSize: 12, color: fase === 2 ? '#8A94A6' : '#94A3B8' }}>
        Toque para pular
      </Text>
    </Pressable>
  );
}
