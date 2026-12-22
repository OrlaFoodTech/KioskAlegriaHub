// Gera dashboards HTML (um único arquivo, sem internet, abre em qualquer navegador).
import { dataBR, dataHoraBR, fmt } from './utils';
import { LOGO_KIOSK_B64, LOGO_ORLA_B64 } from './logosBase64';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R = (v) => 'R$ ' + fmt(v);
const compacto = (v) => {
  const a = Math.abs(v);
  if (a >= 1e6) return 'R$ ' + (v / 1e6).toFixed(1).replace('.', ',') + ' mi';
  if (a >= 1e4) return 'R$ ' + Math.round(v / 1e3) + ' mil';
  if (a >= 1e3) return 'R$ ' + (v / 1e3).toFixed(1).replace('.', ',') + ' mil';
  return 'R$ ' + Math.round(v);
};
const pct = (v, t) => (t > 0 ? Math.round((v / t) * 100) : 0) + '%';
const teto = (max) => {
  if (max <= 0) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(max)));
  const m = max / e;
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => m <= x) || 10) * e;
};

const PALETA = ['#D62828', '#0284C7', '#F97316', '#15803D', '#FACC15', '#0B1F3A', '#8B5CF6', '#64748B'];
const PAG = [['dinheiro', 'Dinheiro', '#15803D'], ['pix', 'PIX', '#0284C7'], ['debito', 'Débito', '#F97316'], ['credito', 'Crédito', '#0B1F3A']];
const AREAS = [['cozinha', 'Cozinha', '#D62828'], ['bar', 'Bar', '#F97316'], ['balcao', 'Balcão', '#0284C7']];

const ICONES = {
  dinheiro: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5v11M9.2 9.4c0-1.1 1.2-1.8 2.8-1.8s2.8.7 2.8 1.9c0 2.7-5.6 1.4-5.6 4.1 0 1.2 1.3 1.9 2.8 1.9s2.8-.7 2.8-1.8"/>',
  recibo: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  grafico: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  percentual: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  etiqueta: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  caixa: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  zero: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
};
const icone = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONES[n]}</svg>`;

const LOGO = `<img class="logo" alt="Kiosk Alegria 42" src="${LOGO_KIOSK_B64}">`;

const CSS = `
:root{--ink:#0F172A;--mut:#64748B;--bg:#EEF2F9;--line:#E3E9F3}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;background:var(--bg);color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact;font-variant-numeric:tabular-nums}
.wrap{max-width:1180px;margin:0 auto;padding:0 20px}
.hero{background:linear-gradient(115deg,#0B1F3A 0%,#0A4A7A 60%,#0284C7 150%);color:#fff;padding:34px 0 92px;position:relative;overflow:hidden}
.hero:after{content:"";position:absolute;right:-90px;top:-120px;width:380px;height:380px;border-radius:50%;background:radial-gradient(circle,rgba(250,204,21,.5),rgba(250,204,21,0) 68%)}
.hero .wrap{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;position:relative;z-index:1}
.brand{display:flex;align-items:center;gap:16px}
.logo{width:60px;height:60px;flex:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.35))}
h1{font-size:30px;font-weight:800;letter-spacing:-.02em}
.brand p{opacity:.8;margin-top:4px;font-size:14px}
.stamp{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);border-radius:999px;padding:8px 14px;font-size:12px;font-weight:600}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-top:-58px;position:relative;z-index:2}
.kpi{border-radius:20px;padding:18px 20px;color:#fff;box-shadow:0 14px 28px rgba(15,23,42,.16);position:relative;overflow:hidden}
.kpi small{display:block;font-size:11px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;opacity:.9}
.kpi b{display:block;font-size:28px;font-weight:800;margin-top:8px;letter-spacing:-.01em}
.kpi span{display:block;font-size:12px;opacity:.88;margin-top:4px}
.kpi svg{position:absolute;right:14px;bottom:14px;width:36px;height:36px;padding:8px;border-radius:12px;background:rgba(255,255,255,.2)}
.k1{background:linear-gradient(135deg,#D62828,#F97316)}.k2{background:linear-gradient(135deg,#0284C7,#38BDF8)}
.k3{background:linear-gradient(135deg,#0B1F3A,#1E4E8C)}.k4{background:linear-gradient(135deg,#F97316,#FACC15)}
.k5{background:linear-gradient(135deg,#475569,#94A3B8)}.k6{background:linear-gradient(135deg,#15803D,#4ADE80)}
.k7{background:linear-gradient(135deg,#D97706,#FACC15)}.k8{background:linear-gradient(135deg,#B91C1C,#F87171)}
.grid{display:grid;grid-template-columns:repeat(12,1fr);gap:18px;margin-top:20px}
.card{background:#fff;border:1px solid var(--line);border-radius:20px;padding:22px 24px;box-shadow:0 6px 18px rgba(15,23,42,.05);min-width:0}
.c12{grid-column:span 12}.c8{grid-column:span 8}.c6{grid-column:span 6}.c4{grid-column:span 4}
@media(max-width:900px){.c8,.c6,.c4{grid-column:span 12}h1{font-size:24px}}
.card h2{font-size:16px;font-weight:800;display:flex;align-items:center;gap:10px}
.card h2:before{content:"";width:6px;height:18px;border-radius:3px;background:linear-gradient(#D62828,#F97316)}
.card .sub{color:var(--mut);font-size:12.5px;margin:4px 0 16px 16px}
.vazio{color:var(--mut);padding:26px 0;text-align:center;font-size:14px}
.scroll{overflow-x:auto}
.chart{display:grid;grid-template-columns:74px 1fr;grid-template-rows:240px auto;gap:0}
.yaxis{position:relative}.yaxis span{position:absolute;right:10px;transform:translateY(50%);font-size:11px;color:var(--mut);white-space:nowrap}
.plot{position:relative;border-bottom:2px solid #CBD5E1;background:repeating-linear-gradient(to top,transparent 0,transparent calc(25% - 1px),#E8EDF5 calc(25% - 1px),#E8EDF5 25%)}
.bars{display:flex;align-items:flex-end;gap:10px;height:100%;padding:0 8px}
.b{flex:1;min-width:22px;border-radius:10px 10px 0 0;position:relative}
.b u{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);font-size:11px;font-weight:700;color:#334155;text-decoration:none;white-space:nowrap;padding-bottom:5px}
.dense .b u{display:none}.dense .b.pk u{display:block;color:#C2410C}
.xl{grid-column:2;display:flex;gap:10px;padding:8px 8px 0}
.xl span{flex:1;min-width:22px;text-align:center;font-size:11px;color:var(--mut)}
.donut-wrap{display:flex;flex-direction:column;align-items:center;gap:14px}
.donut{width:190px;height:190px}.dt{font-size:11px;fill:#64748B;font-weight:700;letter-spacing:.06em}.dv{font-size:19px;font-weight:800;fill:#0F172A}
.leg{width:100%;display:grid;gap:8px}
.leg div{display:flex;align-items:center;gap:10px;font-size:13.5px}
.leg i{width:12px;height:12px;border-radius:4px;flex:none}.leg b{margin-left:auto;font-weight:700}.leg em{font-style:normal;color:var(--mut);width:42px;text-align:right;font-size:12.5px}
.hb{display:grid;grid-template-columns:minmax(96px,1.25fr) 3fr auto;gap:12px;align-items:center;margin:11px 0;font-size:13.5px}
.hb .tr{height:14px;background:#EEF2F8;border-radius:8px;overflow:hidden}.hb .tr i{display:block;height:100%;border-radius:8px}
.hb b{font-weight:700;min-width:64px;text-align:right}
.ins{display:grid;gap:12px;margin-top:6px}
.ins div{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:#F6F8FC}
.ins i{width:10px;height:36px;border-radius:5px;flex:none}.ins small{display:block;font-size:11.5px;color:var(--mut);text-transform:uppercase;letter-spacing:.06em;font-weight:700}.ins b{font-size:15px}
table{width:100%;border-collapse:collapse;font-size:13.5px}
th{text-align:left;font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--mut);padding:8px 10px;border-bottom:2px solid var(--line)}
td{padding:10px;border-bottom:1px solid var(--line)}tr:nth-child(even) td{background:#FAFBFE}
.r{text-align:right}.mini{height:8px;border-radius:5px;background:#EEF2F8;min-width:90px;overflow:hidden}.mini i{display:block;height:100%;border-radius:5px}
.chip{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800;color:#fff}
.ch-ok{background:#15803D}.ch-baixo{background:#FACC15;color:#422006}.ch-zero{background:#D62828}
footer{display:block;text-align:center;color:var(--mut);font-size:12px;padding:30px 0 40px}.orla{height:58px;display:block;margin:0 auto 8px}
@media print{body{background:#fff}.card,.kpi{box-shadow:none;break-inside:avoid}.stamp{border-color:#ccc}}
`;

function pagina({ titulo, linha, nome, geradoEm, kpis, corpo }) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)} - ${esc(nome)}</title><style>${CSS}</style></head><body>
<header class="hero"><div class="wrap"><div class="brand">${LOGO}<div><h1>${esc(titulo)}</h1><p>${esc(nome)} · ${esc(linha)}</p></div></div><div class="stamp">Gerado em ${esc(dataHoraBR(geradoEm))}</div></div></header>
<main class="wrap"><section class="kpis">${kpis}</section><section class="grid">${corpo}</section><footer><img class="orla" alt="OrlaFoodTech" src="${LOGO_ORLA_B64}">Relatório gerado pelo app Kiosk Alegria Hub · desenvolvido por OrlaFoodTech — Food Service Solutions<br>Dados do banco de dados local do aparelho</footer></main></body></html>`;
}
const kpi = (cls, rotulo, valor, sub, ic) => `<div class="kpi ${cls}">${icone(ic)}<small>${esc(rotulo)}</small><b>${esc(valor)}</b><span>${esc(sub)}</span></div>`;
const cartao = (cls, titulo, sub, conteudo) => `<div class="card ${cls}"><h2>${esc(titulo)}</h2><p class="sub">${esc(sub)}</p>${conteudo}</div>`;
const vazio = (t) => `<div class="vazio">${esc(t)}</div>`;

function barrasV(dados, { cores = ['#D62828', '#F97316'], mini = false } = {}) {
  if (!dados.length) return vazio('Sem dados no período.');
  const max = Math.max(...dados.map((d) => d.v));
  const t = teto(max);
  const denso = dados.length > 10;
  const iPico = dados.findIndex((d) => d.v === max);
  const eixo = [100, 75, 50, 25, 0].map((p) => `<span style="bottom:${p}%">${p === 0 ? 'R$ 0' : compacto((t * p) / 100)}</span>`).join('');
  const barras = dados
    .map((d, i) => `<div class="b${i === iPico ? ' pk' : ''}" title="${esc(d.rotulo)}: ${R(d.v)}" style="height:${Math.max(1.5, (d.v / t) * 100)}%;background:linear-gradient(180deg,${cores[1]},${cores[0]})"><u>${compacto(d.v)}</u></div>`)
    .join('');
  const x = dados.map((d) => `<span>${esc(denso || mini ? d.curto : d.rotulo)}</span>`).join('');
  const larg = dados.length > 16 ? dados.length * 38 : 0;
  return `<div class="scroll"><div class="chart ${denso ? 'dense' : ''}" style="min-width:${larg + 60}px"><div class="yaxis">${eixo}</div><div class="plot"><div class="bars">${barras}</div></div><div class="xl">${x}</div></div></div>`;
}

function rosca(fatias, titulo, valor) {
  const total = fatias.reduce((a, f) => a + f.valor, 0);
  const raio = 70;
  const c = 2 * Math.PI * raio;
  let acc = 0;
  const arcos = fatias
    .filter((f) => f.valor > 0)
    .map((f) => {
      const len = (f.valor / total) * c;
      const s = `<circle r="${raio}" cx="100" cy="100" fill="none" stroke="${f.cor}" stroke-width="28" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 100 100)"/>`;
      acc += len;
      return s;
    })
    .join('');
  const svg = `<svg class="donut" viewBox="0 0 200 200"><circle r="${raio}" cx="100" cy="100" fill="none" stroke="#EEF2F8" stroke-width="28"/>${arcos}<text class="dt" x="100" y="95" text-anchor="middle" font-size="11" font-weight="700" fill="#64748B">${esc(titulo)}</text><text class="dv" x="100" y="119" text-anchor="middle" font-size="19" font-weight="800" fill="#0F172A">${esc(valor)}</text></svg>`;
  const leg = fatias
    .map((f) => `<div><i style="background:${f.cor}"></i>${esc(f.rotulo)}<b>${f.texto || R(f.valor)}</b><em>${pct(f.valor, total)}</em></div>`)
    .join('');
  return `<div class="donut-wrap">${svg}<div class="leg">${leg}</div></div>`;
}

function barrasH(dados, fmtv) {
  if (!dados.length) return vazio('Sem dados no período.');
  const max = Math.max(...dados.map((d) => d.v)) || 1;
  return dados
    .map((d, i) => {
      const c = PALETA[i % PALETA.length];
      return `<div class="hb"><span>${esc(d.rotulo)}</span><div class="tr"><i style="width:${Math.max(2, (d.v / max) * 100)}%;background:linear-gradient(90deg,${c},${c}CC)"></i></div><b>${fmtv(d.v)}</b></div>`;
    })
    .join('');
}

// ---------- Fluxo de caixa ----------
export function htmlFluxo({ nome, de, ate, r, geradoEm }) {
  const ticket = r.n ? r.total / r.n : 0;
  const kpis = [
    kpi('k1', 'Total vendido', R(r.total), `${r.dias.length} dia(s) com venda`, 'dinheiro'),
    kpi('k2', 'Contas fechadas', String(r.n), 'mesas atendidas', 'recibo'),
    kpi('k3', 'Ticket médio', R(ticket), 'por conta', 'grafico'),
    kpi('k4', 'Taxa de serviço', R(r.taxa), 'arrecadada no período', 'percentual'),
    kpi('k5', 'Descontos', R(r.desconto), 'concedidos no período', 'etiqueta'),
  ].join('');

  const porDia = r.dias.map((d) => ({ rotulo: dataBR(d.dia).slice(0, 5), curto: d.dia.slice(8), v: d.v }));
  const pagFatias = PAG.map(([k, rot, cor]) => ({ rotulo: rot, valor: r.pag[k] || 0, cor }));
  const areaFatias = AREAS.map(([k, rot, cor]) => ({ rotulo: rot, valor: r.dest[k] || 0, cor }));
  const horas = r.horas.map((h) => ({ rotulo: h.h + 'h', curto: h.h + 'h', v: h.v }));

  const melhorDia = r.dias.reduce((m, d) => (d.v > (m ? m.v : -1) ? d : m), null);
  const pico = r.horas.reduce((m, h) => (h.v > (m ? m.v : -1) ? h : m), null);
  const forma = [...pagFatias].sort((a, b) => b.valor - a.valor)[0];
  const cat = r.cats[0];
  const top = r.top[0];
  const linhas = [];
  if (melhorDia) linhas.push(['#D62828', 'Melhor dia', `${dataBR(melhorDia.dia)} · ${R(melhorDia.v)}`]);
  if (pico) linhas.push(['#F97316', 'Horário de pico', `${pico.h}h às ${String((Number(pico.h) + 1) % 24).padStart(2, '0')}h · ${R(pico.v)}`]);
  if (forma && forma.valor > 0) linhas.push(['#0284C7', 'Pagamento mais usado', `${forma.rotulo} · ${pct(forma.valor, r.total)}`]);
  if (cat) linhas.push(['#15803D', 'Categoria líder', `${cat.categoria} · ${R(cat.v)}`]);
  if (top) linhas.push(['#0B1F3A', 'Produto campeão', `${top.nome} · ${top.q} un.`]);
  const insights = linhas.length ? `<div class="ins">${linhas.map(([c, t, v]) => `<div><i style="background:${c}"></i><span><small>${esc(t)}</small><b>${esc(v)}</b></span></div>`).join('')}</div>` : vazio('Ainda não há vendas fechadas.');

  const tabela = r.dias.length
    ? `<table><thead><tr><th>Data</th><th class="r">Contas</th><th class="r">Total</th><th class="r">Ticket</th><th></th></tr></thead><tbody>${r.dias
        .map((d) => `<tr><td>${dataBR(d.dia)}</td><td class="r">${d.n}</td><td class="r"><b>${R(d.v)}</b></td><td class="r">${R(d.v / d.n)}</td><td><div class="mini"><i style="width:${(d.v / Math.max(...r.dias.map((x) => x.v))) * 100}%;background:linear-gradient(90deg,#D62828,#F97316)"></i></div></td></tr>`)
        .join('')}</tbody></table>`
    : vazio('Nenhuma venda no período.');

  const corpo = [
    cartao('c12', 'Vendas por dia', 'Total vendido em cada dia do período', barrasV(porDia)),
    cartao('c4', 'Formas de pagamento', 'Como os clientes pagaram', r.total > 0 ? rosca(pagFatias, 'TOTAL', compacto(r.total)) : vazio('Sem vendas no período.')),
    cartao('c4', 'Cozinha x Bar x Balcão', 'Vendas por área de preparo', Object.values(r.dest).some((v) => v > 0) ? rosca(areaFatias, 'ITENS', compacto(areaFatias.reduce((a, f) => a + f.valor, 0))) : vazio('Sem vendas no período.')),
    cartao('c4', 'Destaques do período', 'O que mais chamou atenção', insights),
    cartao('c6', 'Vendas por horário', 'Em que horas o quiosque mais fatura', barrasV(horas, { cores: ['#0284C7', '#38BDF8'], mini: true })),
    cartao('c6', 'Vendas por categoria', 'Quanto cada grupo do cardápio rendeu', barrasH(r.cats.map((c) => ({ rotulo: c.categoria, v: c.v })), R)),
    cartao('c12', 'Produtos mais vendidos', 'Top 10 por quantidade', barrasH(r.top.map((t) => ({ rotulo: t.nome, v: t.q })), (v) => v + ' un.')),
    cartao('c12', 'Resumo diário', 'Contas, total e ticket médio por dia', tabela),
  ].join('');

  return pagina({ titulo: 'Fluxo de caixa', linha: `${dataBR(de)} a ${dataBR(ate)}`, nome, geradoEm, kpis, corpo });
}

// ---------- Estoque ----------
export function htmlEstoque({ nome, produtos, geradoEm }) {
  const ativos = produtos.filter((p) => p.ativo);
  const ctrl = ativos.filter((p) => p.controla);
  const zerados = ctrl.filter((p) => p.estoque <= 0);
  const baixos = ctrl.filter((p) => p.estoque > 0 && p.estoque <= p.minimo);
  const oks = ctrl.filter((p) => p.estoque > p.minimo);
  const valor = ctrl.reduce((a, p) => a + p.estoque * p.preco, 0);
  const unid = ctrl.reduce((a, p) => a + p.estoque, 0);

  const kpis = [
    kpi('k3', 'Produtos ativos', String(ativos.length), 'no cardápio', 'caixa'),
    kpi('k2', 'Com controle', String(ctrl.length), `${unid} unidades em estoque`, 'ok'),
    kpi('k7', 'Estoque baixo', String(baixos.length), 'abaixo do mínimo', 'alerta'),
    kpi('k8', 'Zerados', String(zerados.length), 'precisam de reposição', 'zero'),
    kpi('k6', 'Valor em estoque', R(valor), 'a preço de venda', 'dinheiro'),
  ].join('');

  const situacao = [
    { rotulo: 'Em dia', valor: oks.length, cor: '#15803D', texto: String(oks.length) },
    { rotulo: 'Baixo', valor: baixos.length, cor: '#FACC15', texto: String(baixos.length) },
    { rotulo: 'Zerado', valor: zerados.length, cor: '#D62828', texto: String(zerados.length) },
    { rotulo: 'Sem controle', valor: ativos.length - ctrl.length, cor: '#CBD5E1', texto: String(ativos.length - ctrl.length) },
  ];
  const porCat = {};
  ctrl.forEach((p) => { porCat[p.categoria] = (porCat[p.categoria] || 0) + p.estoque; });
  const cats = Object.entries(porCat).map(([c, v]) => ({ rotulo: c, v })).sort((a, b) => b.v - a.v);

  const chip = (p) => (p.estoque <= 0 ? '<span class="chip ch-zero">ZERADO</span>' : p.estoque <= p.minimo ? '<span class="chip ch-baixo">BAIXO</span>' : '<span class="chip ch-ok">EM DIA</span>');
  const cor = (p) => (p.estoque <= 0 ? '#D62828' : p.estoque <= p.minimo ? '#FACC15' : '#15803D');
  const nivel = (p) => `<div class="mini"><i style="width:${Math.min(100, (p.estoque / Math.max(p.minimo * 2, p.estoque, 1)) * 100)}%;background:${cor(p)}"></i></div>`;
  const area = { cozinha: 'Cozinha', bar: 'Bar', balcao: 'Balcão' };
  const linha = (p) => `<tr><td><b>${esc(p.nome)}</b></td><td>${esc(p.categoria)}</td><td>${area[p.destino] || ''}</td><td class="r"><b>${p.estoque}</b></td><td class="r">${p.minimo}</td><td>${nivel(p)}</td><td>${chip(p)}</td></tr>`;
  const cab = '<thead><tr><th>Produto</th><th>Categoria</th><th>Área</th><th class="r">Estoque</th><th class="r">Mínimo</th><th>Nível</th><th>Situação</th></tr></thead>';

  const repor = [...zerados, ...baixos].sort((a, b) => a.estoque - a.minimo - (b.estoque - b.minimo));
  const corpo = ctrl.length
    ? [
        cartao('c4', 'Situação do estoque', 'Produtos ativos por situação', rosca(situacao, 'PRODUTOS', String(ativos.length))),
        cartao('c8', 'Unidades por categoria', 'Somente produtos com controle de estoque', barrasH(cats, (v) => v + ' un.')),
        cartao('c12', 'Reposição necessária', 'Itens zerados ou abaixo do mínimo, os mais críticos primeiro', repor.length ? `<div class="scroll"><table>${cab}<tbody>${repor.map(linha).join('')}</tbody></table></div>` : vazio('Tudo em dia: nenhum produto abaixo do mínimo.')),
        cartao('c12', 'Todos os produtos com controle', `${ctrl.length} produto(s) · ${ativos.length - ctrl.length} sem controle não aparecem aqui`, `<div class="scroll"><table>${cab}<tbody>${[...ctrl].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome)).map(linha).join('')}</tbody></table></div>`),
      ].join('')
    : cartao('c12', 'Nenhum produto com controle de estoque', 'Ative o controle para ver o painel completo', vazio('No app, abra Admin › Produtos e estoque, toque em um produto, ligue "Controlar estoque" e informe a quantidade e o mínimo.'));

  return pagina({ titulo: 'Controle de estoque', linha: 'Posição atual', nome, geradoEm, kpis, corpo });
}
