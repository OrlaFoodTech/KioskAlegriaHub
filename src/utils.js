export const r2 = (x) => Math.round((Number(x) || 0) * 100) / 100;
export const fmt = (v) => {
  const [i, d] = r2(v).toFixed(2).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d;
};
export const R$ = (v) => 'R$ ' + fmt(v);
export const num = (s) => {
  const n = parseFloat(String(s ?? '').trim().replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

const p2 = (n) => String(n).padStart(2, '0');
export const diaISO = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const agoraISO = (d = new Date()) => `${diaISO(d)} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
export const dataBR = (iso) => {
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};
export const horaBR = (iso) => String(iso).slice(11, 16);
export const dataHoraBR = (iso) => `${dataBR(iso)} ${horaBR(iso)}`;
export const brParaISO = (br) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(br).trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
};
const parse = (iso) => {
  const [d, t = '00:00:00'] = String(iso).split(' ');
  const [a, m, dd] = d.split('-').map(Number);
  const [h, mi, s] = t.split(':').map(Number);
  return new Date(a, m - 1, dd, h, mi, s || 0);
};
export const minutosDesde = (iso) => Math.max(0, Math.floor((Date.now() - parse(iso).getTime()) / 60000));

// Períodos dos relatórios (semana = domingo a sábado)
export function periodo(chave) {
  const h = new Date();
  const hoje = new Date(h.getFullYear(), h.getMonth(), h.getDate());
  const soma = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  if (chave === 'hoje') return { de: diaISO(hoje), ate: diaISO(hoje) };
  if (chave === 'ontem') return { de: diaISO(soma(hoje, -1)), ate: diaISO(soma(hoje, -1)) };
  if (chave === 'semana') {
    const ini = soma(hoje, -hoje.getDay());
    return { de: diaISO(ini), ate: diaISO(soma(ini, 6)) };
  }
  return {
    de: diaISO(new Date(h.getFullYear(), h.getMonth(), 1)),
    ate: diaISO(new Date(h.getFullYear(), h.getMonth() + 1, 0)),
  };
}

// Junta itens iguais (mesmo produto + sabor) para a conta
export function agrupar(itens) {
  const m = new Map();
  for (const i of itens) {
    const k = `${i.nome}|${i.sabor || ''}|${i.preco}`;
    const x = m.get(k);
    if (x) x.qtd += i.qtd;
    else m.set(k, { nome: i.nome, sabor: i.sabor, preco: i.preco, qtd: i.qtd });
  }
  return [...m.values()];
}
