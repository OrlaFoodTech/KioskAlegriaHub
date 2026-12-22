// Exporta dashboards (HTML) e o backup do banco de dados, e abre o compartilhamento do Android.
import { Alert } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { cfg, db, listarProdutos, relatorio } from './db';
import { htmlEstoque, htmlFluxo } from './dashboard';
import { agoraISO, diaISO } from './utils';

async function compartilhar(nomeArquivo, conteudo, mime, titulo) {
  const arq = new File(Paths.cache, nomeArquivo);
  if (arq.exists) arq.delete();
  arq.create();
  await arq.write(conteudo);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhamento indisponível neste aparelho.');
  await Sharing.shareAsync(arq.uri, { mimeType: mime, dialogTitle: titulo });
}

export async function exportarFluxo(de, ate) {
  const nome = await cfg('nome');
  const r = await relatorio(de, ate, 10);
  const html = htmlFluxo({ nome, de, ate, r, geradoEm: agoraISO() });
  await compartilhar(`fluxo-de-caixa_${de}_a_${ate}.html`, html, 'text/html', 'Dashboard do fluxo de caixa');
}

export async function exportarEstoque() {
  const nome = await cfg('nome');
  const produtos = await listarProdutos(true);
  const html = htmlEstoque({ nome, produtos, geradoEm: agoraISO() });
  await compartilhar(`estoque_${diaISO()}.html`, html, 'text/html', 'Dashboard do estoque');
}

// Cópia consistente do banco SQLite (todas as vendas, produtos e configurações)
export async function exportarBanco() {
  const d = await db();
  const arq = new File(Paths.cache, `kiosk-da-alegria_${diaISO()}.db`);
  if (arq.exists) arq.delete();
  const caminho = decodeURI(arq.uri.replace(/^file:\/\//, ''));
  await d.execAsync(`VACUUM INTO '${caminho.replace(/'/g, "''")}'`);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhamento indisponível neste aparelho.');
  await Sharing.shareAsync(arq.uri, { mimeType: 'application/vnd.sqlite3', dialogTitle: 'Backup do banco de dados' });
}

export async function tentar(fn) {
  try {
    await fn();
  } catch (e) {
    Alert.alert('Não foi possível exportar', String((e && e.message) || e));
  }
}
