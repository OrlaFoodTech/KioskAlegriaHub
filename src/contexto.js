import { createContext, useContext, useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

// Faz o botão "voltar" do Android fechar sobreposições (cardápio, formulários) antes de sair da tela.
export function useVoltarFisico(ativo, fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!ativo) return undefined;
    const h = BackHandler.addEventListener('hardwareBackPress', () => {
      ref.current();
      return true;
    });
    return () => h.remove();
  }, [ativo]);
}
