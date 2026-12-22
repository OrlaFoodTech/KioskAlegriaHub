// ESC/POS para térmica 58 mm (32 colunas) via Bluetooth clássico (SPP).
// Só funciona no app Android instalado (APK/dev build) — não no Expo Go.
import { Alert, PermissionsAndroid, Platform } from 'react-native';
import Constants from 'expo-constants';
import { Buffer } from 'buffer';
import { cfg } from './db';
import { agoraISO, dataBR, dataHoraBR, fmt } from './utils';

const W = 32;
const ESC = 0x1b;
const GS = 0x1d;
const ROT = { dinheiro: 'Dinheiro', pix: 'PIX', debito: 'Debito', credito: 'Credito' };

// Impressoras baratas costumam errar acentos; por segurança imprimimos sem acento.
const DE = 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç';
const PARA = 'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc';
export const limpa = (s) =>
  String(s ?? '').replace(/[^\x20-\x7E\n]/g, (c) => {
    const i = DE.indexOf(c);
    return i >= 0 ? PARA[i] : '?';
  });

function quebrar(s, w) {
  const out = [];
  let l = '';
  for (const p of limpa(s).split(' ')) {
    if (!l) l = p;
    else if ((l + ' ' + p).length <= w) l += ' ' + p;
    else { out.push(l); l = p; }
    while (l.length > w) { out.push(l.slice(0, w)); l = l.slice(w); }
  }
  if (l) out.push(l);
  return out.length ? out : [''];
}

class T {
  constructor() { this.p = [Buffer.from([ESC, 0x40])]; }
  raw(...b) { this.p.push(Buffer.from(b)); return this; }
  alinhar(a) { return this.raw(ESC, 0x61, a); } // 0 esq, 1 centro
  negrito(on) { return this.raw(ESC, 0x45, on ? 1 : 0); }
  tam(n) { return this.raw(GS, 0x21, n); } // 0 normal, 0x01 altura x2, 0x11 largura+altura x2
  txt(s = '') { this.p.push(Buffer.from(limpa(s) + '\n', 'latin1')); return this; }
  linha(ch = '-') { return this.txt(ch.repeat(W)); }
  titulo(s) { return this.alinhar(1).negrito(1).tam(0x11).txt(s).tam(0).negrito(0).alinhar(0); }
  duas(e, d) {
    const a = limpa(e), b = limpa(d);
    return this.txt(a + ' '.repeat(Math.max(1, W - a.length - b.length)) + b);
  }
  fim() { return Buffer.concat([...this.p, Buffer.from([ESC, 0x64, 4])]); }
}

// Rodapé de identidade nos papéis de conta, relatório e teste
function rodape(t) {
  return t.alinhar(1).txt('Kiosk Alegria Hub').txt('OrlaFoodTech - Food Service Solutions').alinhar(0);
}

function linhaItem(t, texto, valor) {
  const ls = quebrar(texto, W - valor.length - 1);
  ls.forEach((l, k) => (k < ls.length - 1 ? t.txt(l) : t.duas(l, valor)));
}

// Função (COZINHA / BAR) sempre no topo do papel
export function ticketPedido({ funcao, mesa, itens, quem }) {
  const t = new T();
  t.titulo(funcao).linha('=');
  t.alinhar(1).negrito(1).tam(0x11).txt(`MESA ${mesa}`).tam(0).negrito(0).alinhar(0);
  t.txt(dataHoraBR(agoraISO())).txt(`Lancado por: ${quem}`).linha();
  for (const i of itens) {
    t.negrito(1);
    quebrar(`${i.qtd}x ${i.nome}`, W - 3).forEach((l, k) => t.txt(k ? '   ' + l : l));
    t.negrito(0);
    if (i.sabor) quebrar(`Sabor: ${i.sabor}`, W - 3).forEach((l) => t.txt('   ' + l));
    if (i.obs) quebrar(`Obs: ${i.obs}`, W - 3).forEach((l) => t.txt('   ' + l));
  }
  t.linha().txt(`Total de itens: ${itens.reduce((a, i) => a + i.qtd, 0)}`);
  return t.fim();
}

export function ticketConta(d) {
  const t = new T();
  t.titulo(d.titulo || 'CAIXA').alinhar(1).txt(d.subtitulo || 'CONTA DA MESA');
  t.negrito(1).txt(d.nome).negrito(0).alinhar(0).linha('=');
  t.alinhar(1).negrito(1).tam(0x11).txt(`MESA ${d.mesa}`).tam(0).negrito(0).alinhar(0);
  t.txt(`Abertura: ${dataHoraBR(d.abertaEm)}`);
  if (d.fechadaEm) t.txt(`Fechamento: ${dataHoraBR(d.fechadaEm)}`);
  t.linha();
  for (const i of d.itens) {
    linhaItem(t, `${i.qtd}x ${i.nome}${i.sabor ? ' (' + i.sabor + ')' : ''}`, fmt(i.qtd * i.preco));
  }
  t.linha().duas('Subtotal', fmt(d.subtotal));
  if (d.taxa > 0) t.duas(`Servico ${d.taxaPct}%`, fmt(d.taxa));
  if (d.desconto > 0) t.duas('Desconto', '-' + fmt(d.desconto));
  t.negrito(1).tam(0x01).duas('TOTAL', 'R$ ' + fmt(d.total)).tam(0).negrito(0);
  if (d.pagamentos && d.pagamentos.length) {
    t.linha();
    d.pagamentos.forEach((p) => t.duas(ROT[p.forma] || p.forma, fmt(p.valor)));
    if (d.troco > 0) t.duas('Troco', fmt(d.troco));
  }
  t.linha().alinhar(1).txt('Obrigado pela preferencia!').txt('Volte sempre!').txt('Sem valor fiscal').alinhar(0);
  rodape(t.linha());
  return t.fim();
}

export function ticketRelatorio({ nome, de, ate, r }) {
  const t = new T();
  t.titulo('ADMIN').alinhar(1).txt('RELATORIO DE VENDAS').txt(nome).alinhar(0).linha('=');
  t.txt(`Periodo: ${dataBR(de)} a ${dataBR(ate)}`).linha();
  t.duas('Total vendido', 'R$ ' + fmt(r.total)).duas('Contas', String(r.n));
  t.duas('Ticket medio', 'R$ ' + fmt(r.n ? r.total / r.n : 0)).linha();
  ['dinheiro', 'pix', 'debito', 'credito'].forEach((f) => t.duas(ROT[f], fmt(r.pag[f] || 0)));
  t.linha().duas('Taxa de servico', fmt(r.taxa)).duas('Descontos', fmt(r.desconto)).linha();
  t.duas('Cozinha', fmt(r.dest.cozinha || 0)).duas('Bar', fmt(r.dest.bar || 0)).duas('Balcao', fmt(r.dest.balcao || 0));
  rodape(t.linha());
  return t.fim();
}

export function ticketTeste(nome) {
  const t = new T();
  t.titulo('TESTE').alinhar(1).txt('ADMIN - IMPRESSORA').negrito(1).txt(nome).negrito(0).alinhar(0).linha('=');
  t.txt('12345678901234567890123456789012').txt('Papel 58 mm - 32 colunas').txt('Acentos: acao, coracao, pao');
  t.linha().alinhar(1).txt('Impressora funcionando!').alinhar(0);
  rodape(t.linha());
  return t.fim();
}

// ---------- Bluetooth ----------
let _bt;
function modulo() {
  if (_bt === undefined) {
    try { _bt = require('react-native-bluetooth-classic').default || null; } catch (e) { _bt = null; }
  }
  return _bt;
}
export const bluetoothDisponivel = () =>
  Platform.OS === 'android' && Constants.executionEnvironment !== 'storeClient' && !!modulo();

async function permissoes() {
  if (Platform.OS !== 'android' || Platform.Version < 31) return true;
  const r = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
  ]);
  return Object.values(r).every((v) => v === 'granted');
}
async function garantirBluetooth(bt) {
  if (!(await permissoes())) throw new Error('Permissão de Bluetooth negada.');
  if (!(await bt.isBluetoothEnabled())) await bt.requestBluetoothEnabled();
}

export async function listarPareadas() {
  const bt = modulo();
  if (!bt) return [];
  await garantirBluetooth(bt);
  const l = await bt.getBondedDevices();
  return l.map((d) => ({ nome: d.name || d.address, endereco: d.address }));
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let fila = Promise.resolve(); // um trabalho por vez na impressora

async function enviar(buffers, endereco) {
  const bt = modulo();
  await garantirBluetooth(bt);
  let dev = null;
  try { dev = await bt.getConnectedDevice(endereco); } catch (e) { dev = null; }
  if (!dev) dev = await bt.connectToDevice(endereco);
  try {
    for (const b of buffers) {
      for (let i = 0; i < b.length; i += 256) {
        await dev.write(Buffer.from(b.slice(i, i + 256)));
        await espera(40);
      }
    }
    await espera(600); // deixa a impressora esvaziar o buffer antes de fechar
  } finally {
    try { await dev.disconnect(); } catch (e) { /* ignora */ }
  }
}

export async function imprimir(buffers) {
  const endereco = await cfg('impressora_endereco');
  if (!endereco) throw new Error('Nenhuma impressora salva. Vá em Admin > Impressora Bluetooth.');
  if (!bluetoothDisponivel()) throw new Error('Bluetooth indisponível neste ambiente.');
  const job = fila.then(() => enviar(buffers, endereco));
  fila = job.catch(() => {});
  return job;
}

// Imprime; se falhar, avisa e oferece tentar de novo. No Expo Go/prévia, segue sem imprimir.
export async function imprimirOuAvisar(gerar, contexto, forcar = false) {
  if (!forcar && (await cfg('imprimir')) !== '1') return false; // impressão automática desligada
  if (!bluetoothDisponivel()) return false;
  try {
    await imprimir(gerar());
    return true;
  } catch (e) {
    return new Promise((ok) =>
      Alert.alert(
        'Impressão não concluída',
        `${contexto}: salvo no app, mas não imprimiu.\n\n${(e && e.message) || e}`,
        [
          { text: 'Fechar', style: 'cancel', onPress: () => ok(false) },
          { text: 'Tentar de novo', onPress: () => ok(imprimirOuAvisar(gerar, contexto, forcar)) },
        ],
        { cancelable: false }
      )
    );
  }
}
