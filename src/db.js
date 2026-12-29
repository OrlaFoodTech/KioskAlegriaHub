import * as SQLite from 'expo-sqlite';
import { CARDAPIO, CATEGORIAS, SABORES } from './menu';
import { agoraISO, diaISO, r2 } from './utils';

let _p = null;
export function db() {
  if (!_p) _p = SQLite.openDatabaseAsync('kiosk-da-alegria.db');
  return _p;
}

const PADRAO = {
  nome: 'Kiosk da Alegria',
  mesas: '60',
  taxa: '10',
  pin_caixa: '1357',
  pin_cozinha: '2468',
  pin_bar: '9753',
  pin_balcao: '3186',
  imprimir: '1',
  pin_admin: '4826',
  impressora_nome: '',
  impressora_endereco: '',
};

export async function iniciarBanco() {
  const d = await db();
  await d.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT);
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT, nome TEXT NOT NULL, categoria TEXT NOT NULL,
      destino TEXT NOT NULL, preco REAL NOT NULL DEFAULT 0, estoque INTEGER NOT NULL DEFAULT 0,
      minimo INTEGER NOT NULL DEFAULT 0, controla INTEGER NOT NULL DEFAULT 0, sabores TEXT,
      ativo INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS contas (
      id INTEGER PRIMARY KEY AUTOINCREMENT, mesa INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'aberta',
      aberta_em TEXT NOT NULL, fechada_em TEXT, dia TEXT, subtotal REAL DEFAULT 0, taxa REAL DEFAULT 0,
      desconto REAL DEFAULT 0, total REAL DEFAULT 0, troco REAL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS itens (
      id INTEGER PRIMARY KEY AUTOINCREMENT, conta_id INTEGER NOT NULL, produto_id INTEGER, nome TEXT NOT NULL,
      destino TEXT NOT NULL, preco REAL NOT NULL, qtd INTEGER NOT NULL, sabor TEXT, obs TEXT,
      status TEXT NOT NULL DEFAULT 'pendente', criado_em TEXT NOT NULL, pronto_em TEXT,
      cancelado INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS pagamentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT, conta_id INTEGER NOT NULL, forma TEXT NOT NULL, valor REAL NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_itens_conta ON itens(conta_id);
    CREATE INDEX IF NOT EXISTS idx_contas_dia ON contas(dia, status);
  `);
  for (const [k, v] of Object.entries(PADRAO)) {
    await d.runAsync('INSERT OR IGNORE INTO config(chave, valor) VALUES (?, ?)', [k, v]);
  }
  const { n } = await d.getFirstAsync('SELECT COUNT(*) AS n FROM produtos');
  if (n === 0) {
    await d.withTransactionAsync(async () => {
      for (const [codigo, nome, categoria, destino, preco, sabores] of CARDAPIO) {
        await d.runAsync(
          'INSERT INTO produtos(codigo, nome, categoria, destino, preco, sabores) VALUES (?,?,?,?,?,?)',
          [codigo, nome, categoria, destino, preco, sabores || null]
        );
      }
    });
  }
  await migrarBalcao();
  await migrarRefriSabores();
  await migrarSaboresIndividuais();
  await migrarSalgadinhosDiversos();
  await sincronizarCardapio();
}

// Refrigerante lata exige sabor (Coca, Fanta, etc.). Gelo fica opcional na tela do pedido.
async function migrarRefriSabores() {
  const d = await db();
  if ((await cfg('migr_refri_sabores')) === '1') return;
  await d.runAsync(
    "UPDATE produtos SET sabores = 'refrigerantes' WHERE codigo = '102' OR nome = 'Refrigerante Lata'"
  );
  await setCfg('migr_refri_sabores', '1');
}

// Cada sabor de refrigerante vira produto próprio. Schweppes, águas e latas pedem gelo só se o cliente quiser.
async function migrarSaboresIndividuais() {
  const d = await db();
  if ((await cfg('migr_sabores_individuais')) === '1') return;
  const existentes = await d.getAllAsync('SELECT id, nome FROM produtos');
  const porNome = new Map(existentes.map((p) => [p.nome, p.id]));
  await d.withTransactionAsync(async () => {
    await d.runAsync("UPDATE produtos SET ativo = 0 WHERE nome = 'Refrigerante Lata'");
    for (const nome of SABORES.refrigerantes) {
      const id = porNome.get(nome);
      if (id) {
        await d.runAsync(
          "UPDATE produtos SET categoria = 'Refrigerantes', destino = 'balcao', sabores = 'gelo', ativo = 1 WHERE id = ?",
          [id]
        );
      } else {
        await d.runAsync(
          "INSERT INTO produtos(codigo, nome, categoria, destino, preco, sabores, ativo) VALUES (?,?,?,?,?,?,1)",
          ['', nome, 'Refrigerantes', 'balcao', 8, 'gelo']
        );
      }
    }
    await d.runAsync(
      "UPDATE produtos SET sabores = 'gelo' WHERE nome IN ('Schweppes Tônica', 'Schweppes Citrus', 'Água Mineral Natural', 'Água Mineral com Gás')"
    );
    const zero = porNome.get('Schweppes Citrus Zero');
    if (zero) {
      await d.runAsync(
        "UPDATE produtos SET categoria = 'Refrigerantes', destino = 'balcao', sabores = 'gelo', ativo = 1 WHERE id = ?",
        [zero]
      );
    } else {
      await d.runAsync(
        "INSERT INTO produtos(codigo, nome, categoria, destino, preco, sabores, ativo) VALUES (?,?,?,?,?,?,1)",
        ['', 'Schweppes Citrus Zero', 'Refrigerantes', 'balcao', 9, 'gelo']
      );
    }
  });
  await setCfg('migr_sabores_individuais', '1');
}

// Sabores de salgadinho e os demais Diversos viram produtos com controle de estoque.
async function migrarSalgadinhosDiversos() {
  const d = await db();
  if ((await cfg('migr_salgadinhos_diversos')) === '1') return;
  const existentes = await d.getAllAsync('SELECT id, nome FROM produtos');
  const porNome = new Map(existentes.map((p) => [p.nome, p.id]));
  const itens = [
    ...SABORES.salgadinhop.map((nome) => [nome, 8, 'balcao']),
    ...SABORES.salgadinhog.map((nome) => [`${nome} Grande`, 14, 'balcao']),
    ['Chiclete Poosh', 0.3, 'caixa'],
    ['Bem Bolado (Seda)', 5, 'caixa'],
    ['Amendoim', 5, 'balcao'],
  ];
  await d.withTransactionAsync(async () => {
    await d.runAsync("UPDATE produtos SET ativo = 0 WHERE nome IN ('Salgadinho Pequeno', 'Salgadinho Grande')");
    for (const [nome, preco, destino] of itens) {
      const id = porNome.get(nome);
      if (id) {
        await d.runAsync(
          "UPDATE produtos SET categoria = 'Diversos', destino = ?, controla = 1, ativo = 1 WHERE id = ?",
          [destino, id]
        );
      } else {
        await d.runAsync(
          'INSERT INTO produtos(codigo, nome, categoria, destino, preco, estoque, minimo, controla, sabores, ativo) VALUES (?,?,?,?,?,0,0,1,NULL,1)',
          ['', nome, 'Diversos', destino, preco]
        );
      }
    }
  });
  await setCfg('migr_salgadinhos_diversos', '1');
}

// Nomes que saíram do cardápio antes de existir o registro 'cardapio_sincronizado'.
const OBSOLETOS_ANTIGOS = [
  'Linguado',
  'Palito de Queijo',
  'Malzibier Lata',
  'Cabaré Puro Malte 600ml',
  'Cacildes Puro Malte 600ml',
  'Batida de Pinga',
  'Batida de Smirnoff',
  'Batida de Saquê',
  'Batida Espanhola (500ml)',
  'Rum Montila / Rum Bacardi',
  'Refrigerante Lata',
  'Suco com Água',
  'Suco com Leite',
  'Salgadinho Pequeno',
  'Salgadinho Grande',
];

// Roda em toda abertura do app e grava só o que mudou em menu.js desde a última vez.
// Assim, um preço ajustado na tela Produtos não é desfeito enquanto o código não mudar esse item.
// Estoque, mínimo e controle nunca são alterados.
async function sincronizarCardapio() {
  const d = await db();
  const salvo = await cfg('cardapio_sincronizado');
  const anterior = salvo ? JSON.parse(salvo) : {};
  const atual = {};
  for (const [codigo, nome, categoria, destino, preco, sabores] of CARDAPIO) {
    atual[nome] = [codigo || '', categoria, destino, preco, sabores || null];
  }
  if (JSON.stringify(atual) === salvo) return;

  const removidos = salvo
    ? Object.keys(anterior).filter((nome) => !atual[nome])
    : OBSOLETOS_ANTIGOS.filter((nome) => !atual[nome]);

  await d.withTransactionAsync(async () => {
    const existentes = await d.getAllAsync('SELECT id, nome FROM produtos');
    const porNome = new Map(existentes.map((p) => [p.nome, p.id]));

    for (const [nome, valores] of Object.entries(atual)) {
      const id = porNome.get(nome);
      if (!id) {
        await d.runAsync(
          'INSERT INTO produtos(codigo, categoria, destino, preco, sabores, nome, ativo) VALUES (?,?,?,?,?,?,1)',
          [...valores, nome]
        );
      } else if (JSON.stringify(anterior[nome]) !== JSON.stringify(valores)) {
        // item novo no registro volta a ficar ativo; item já conhecido mantém o que o ADM escolheu
        const reativar = anterior[nome] ? '' : ', ativo = 1';
        await d.runAsync(
          `UPDATE produtos SET codigo = ?, categoria = ?, destino = ?, preco = ?, sabores = ?${reativar} WHERE id = ?`,
          [...valores, id]
        );
      }
    }

    for (const nome of removidos) {
      await d.runAsync('UPDATE produtos SET ativo = 0 WHERE nome = ?', [nome]);
    }

    await setCfg('cardapio_sincronizado', JSON.stringify(atual));
  });
}

// Migração: bebidas (exceto caipirinha, suco e batida) passam do bar para o balcão
async function migrarBalcao() {
  const d = await db();
  if ((await cfg('migr_balcao')) === '1') return;
  await d.withTransactionAsync(async () => {
    await d.runAsync("UPDATE produtos SET categoria = 'Adicionais', destino = 'bar' WHERE nome = 'Opcional Limão'");
    await d.runAsync("UPDATE produtos SET destino = 'balcao' WHERE destino = 'bar' AND categoria NOT IN ('Caipirinha','Batidas','Sucos','Adicionais')");
    await d.runAsync("UPDATE itens SET destino = 'balcao' WHERE destino = 'bar' AND produto_id IN (SELECT id FROM produtos WHERE destino = 'balcao')");
  });
  await setCfg('migr_balcao', '1');
}

// ---------- configurações ----------
export async function cfg(chave) {
  const d = await db();
  const r = await d.getFirstAsync('SELECT valor FROM config WHERE chave = ?', [chave]);
  return r ? r.valor : PADRAO[chave] ?? '';
}
export async function setCfg(chave, valor) {
  const d = await db();
  await d.runAsync(
    'INSERT INTO config(chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor',
    [chave, String(valor)]
  );
}

// ---------- produtos e estoque ----------
export async function listarProdutos(todos = false) {
  const d = await db();
  const l = await d.getAllAsync(`SELECT * FROM produtos ${todos ? '' : 'WHERE ativo = 1'} ORDER BY id`);
  const ord = (c) => {
    const i = CATEGORIAS.indexOf(c);
    return i < 0 ? 99 : i;
  };
  return l.sort((a, b) => ord(a.categoria) - ord(b.categoria) || a.id - b.id);
}

export async function salvarProduto(p) {
  const d = await db();
  const v = [
    p.codigo || '', p.nome.trim(), p.categoria, p.destino, r2(p.preco),
    parseInt(p.estoque, 10) || 0, parseInt(p.minimo, 10) || 0, p.controla ? 1 : 0, p.sabores || null, p.ativo ? 1 : 0,
  ];
  if (p.id) {
    await d.runAsync(
      'UPDATE produtos SET codigo=?, nome=?, categoria=?, destino=?, preco=?, estoque=?, minimo=?, controla=?, sabores=?, ativo=? WHERE id=?',
      [...v, p.id]
    );
  } else {
    await d.runAsync(
      'INSERT INTO produtos(codigo, nome, categoria, destino, preco, estoque, minimo, controla, sabores, ativo) VALUES (?,?,?,?,?,?,?,?,?,?)',
      v
    );
  }
}

export async function qtdEstoqueBaixo() {
  const d = await db();
  const r = await d.getFirstAsync('SELECT COUNT(*) AS n FROM produtos WHERE ativo = 1 AND controla = 1 AND estoque <= minimo');
  return r.n;
}

// ---------- mesas e contas ----------
export async function statusMesas() {
  const d = await db();
  const rows = await d.getAllAsync(`
    SELECT c.mesa AS mesa, c.id AS contaId,
      COALESCE(SUM(CASE WHEN i.cancelado = 0 AND i.status = 'pronto' THEN 1 ELSE 0 END), 0) AS prontos,
      COALESCE(SUM(CASE WHEN i.cancelado = 0 THEN i.preco * i.qtd ELSE 0 END), 0) AS total
    FROM contas c LEFT JOIN itens i ON i.conta_id = c.id
    WHERE c.status = 'aberta' GROUP BY c.id`);
  const m = {};
  rows.forEach((r) => { m[r.mesa] = r; });
  return m;
}

export async function contaAberta(mesa) {
  const d = await db();
  return d.getFirstAsync("SELECT * FROM contas WHERE mesa = ? AND status = 'aberta'", [mesa]);
}
export async function contaPorId(id) {
  const d = await db();
  return d.getFirstAsync('SELECT * FROM contas WHERE id = ?', [id]);
}
export async function itensConta(contaId) {
  const d = await db();
  return d.getAllAsync('SELECT * FROM itens WHERE conta_id = ? AND cancelado = 0 ORDER BY id', [contaId]);
}

// Salva o pedido, baixa o estoque e devolve os itens criados (para imprimir)
export async function lancarItens(mesa, carrinho) {
  const d = await db();
  let contaId = null;
  const novos = [];
  await d.withTransactionAsync(async () => {
    const c = await d.getFirstAsync("SELECT id FROM contas WHERE mesa = ? AND status = 'aberta'", [mesa]);
    if (c) contaId = c.id;
    else {
      const r = await d.runAsync('INSERT INTO contas(mesa, status, aberta_em) VALUES (?,?,?)', [mesa, 'aberta', agoraISO()]);
      contaId = r.lastInsertRowId;
    }
    for (const it of carrinho) {
      const p = it.produto;
      const r = await d.runAsync(
        'INSERT INTO itens(conta_id, produto_id, nome, destino, preco, qtd, sabor, obs, criado_em) VALUES (?,?,?,?,?,?,?,?,?)',
        [contaId, p.id, p.nome, p.destino, p.preco, it.qtd, it.sabor || null, it.obs || null, agoraISO()]
      );
      if (p.controla) await d.runAsync('UPDATE produtos SET estoque = MAX(0, estoque - ?) WHERE id = ?', [it.qtd, p.id]);
      novos.push({ id: r.lastInsertRowId, nome: p.nome, destino: p.destino, qtd: it.qtd, sabor: it.sabor || null, obs: it.obs || null });
    }
  });
  return { contaId, itens: novos };
}

export async function cancelarItem(id) {
  const d = await db();
  await d.withTransactionAsync(async () => {
    const i = await d.getFirstAsync('SELECT * FROM itens WHERE id = ? AND cancelado = 0', [id]);
    if (!i) return;
    await d.runAsync('UPDATE itens SET cancelado = 1 WHERE id = ?', [id]);
    await d.runAsync('UPDATE produtos SET estoque = estoque + ? WHERE id = ? AND controla = 1', [i.qtd, i.produto_id]);
  });
}

export async function entregarProntos(contaId) {
  const d = await db();
  await d.runAsync("UPDATE itens SET status = 'entregue' WHERE conta_id = ? AND status = 'pronto' AND cancelado = 0", [contaId]);
}

// ---------- cozinha / bar ----------
export async function filaDestino(destino) {
  const d = await db();
  return d.getAllAsync(
    `SELECT i.*, c.mesa AS mesa FROM itens i JOIN contas c ON c.id = i.conta_id
     WHERE i.destino = ? AND i.status = 'pendente' AND i.cancelado = 0 AND c.status = 'aberta' ORDER BY i.id`,
    [destino]
  );
}
export async function marcarPronto(ids) {
  if (!ids.length) return;
  const d = await db();
  await d.runAsync(`UPDATE itens SET status = 'pronto', pronto_em = ? WHERE id IN (${ids.map(() => '?').join(',')})`, [agoraISO(), ...ids]);
}

// ---------- fechamento ----------
export async function fecharConta(contaId, { subtotal, taxa, desconto, total, troco, pagamentos }) {
  const d = await db();
  await d.withTransactionAsync(async () => {
    for (const p of pagamentos) {
      await d.runAsync('INSERT INTO pagamentos(conta_id, forma, valor) VALUES (?,?,?)', [contaId, p.forma, p.valor]);
    }
    await d.runAsync(
      'UPDATE contas SET status=?, fechada_em=?, dia=?, subtotal=?, taxa=?, desconto=?, total=?, troco=? WHERE id=?',
      [total > 0 ? 'fechada' : 'cancelada', agoraISO(), diaISO(), subtotal, taxa, desconto, total, troco, contaId]
    );
  });
}

// ---------- relatórios ----------
export async function relatorio(de, ate, topN = 8) {
  const d = await db();
  const a = [de, ate];
  const t = await d.getFirstAsync(
    `SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS total, COALESCE(SUM(taxa),0) AS taxa, COALESCE(SUM(desconto),0) AS desconto
     FROM contas WHERE status = 'fechada' AND dia BETWEEN ? AND ?`, a);
  const pg = await d.getAllAsync(
    `SELECT p.forma AS forma, SUM(p.valor) AS v FROM pagamentos p JOIN contas c ON c.id = p.conta_id
     WHERE c.status = 'fechada' AND c.dia BETWEEN ? AND ? GROUP BY p.forma`, a);
  const ds = await d.getAllAsync(
    `SELECT i.destino AS destino, SUM(i.preco * i.qtd) AS v FROM itens i JOIN contas c ON c.id = i.conta_id
     WHERE c.status = 'fechada' AND i.cancelado = 0 AND c.dia BETWEEN ? AND ? GROUP BY i.destino`, a);
  const dias = await d.getAllAsync(
    `SELECT dia, SUM(total) AS v, COUNT(*) AS n FROM contas WHERE status = 'fechada' AND dia BETWEEN ? AND ? GROUP BY dia ORDER BY dia`, a);
  const top = await d.getAllAsync(
    `SELECT i.nome AS nome, SUM(i.qtd) AS q, SUM(i.preco * i.qtd) AS v FROM itens i JOIN contas c ON c.id = i.conta_id
     WHERE c.status = 'fechada' AND i.cancelado = 0 AND c.dia BETWEEN ? AND ? GROUP BY i.nome ORDER BY q DESC, v DESC LIMIT ?`, [de, ate, topN]);
  const horas = await d.getAllAsync(
    `SELECT substr(fechada_em, 12, 2) AS h, SUM(total) AS v, COUNT(*) AS n FROM contas
     WHERE status = 'fechada' AND dia BETWEEN ? AND ? GROUP BY h ORDER BY h`, a);
  const cats = await d.getAllAsync(
    `SELECT COALESCE(p.categoria, 'Outros') AS categoria, SUM(i.preco * i.qtd) AS v, SUM(i.qtd) AS q
     FROM itens i JOIN contas c ON c.id = i.conta_id LEFT JOIN produtos p ON p.id = i.produto_id
     WHERE c.status = 'fechada' AND i.cancelado = 0 AND c.dia BETWEEN ? AND ? GROUP BY categoria ORDER BY v DESC`, a);
  const pag = {};
  pg.forEach((x) => { pag[x.forma] = x.v; });
  const dest = {};
  ds.forEach((x) => { dest[x.destino] = x.v; });
  return { n: t.n, total: t.total, taxa: t.taxa, desconto: t.desconto, pag, dest, dias, top, horas, cats };
}





