    `SELECT i.nome AS nome, SUM(i.qtd) AS q, SUM(i.preco * i.qtd) AS v FROM itens i JOIN contas c ON c.id = i.conta_id
     WHERE c.status = 'fechada' AND i.cancelado = 0 AND c.dia BETWEEN ? AND ? GROUP BY i.nome ORDER BY q DESC, v DESC LIMIT ?`,
    [de, ate, topN]
  );
  const horas = await d.getAllAsync(
    `SELECT substr(fechada_em, 12, 2) AS h, SUM(total) AS v, COUNT(*) AS n FROM contas
     WHERE status = 'fechada' AND dia BETWEEN ? AND ? GROUP BY h ORDER BY h`,
    a
  );
  const cats = await d.getAllAsync(
    `SELECT COALESCE(p.categoria, 'Outros') AS categoria, SUM(i.preco * i.qtd) AS v, SUM(i.qtd) AS q
     FROM itens i JOIN contas c ON c.id = i.conta_id LEFT JOIN produtos p ON p.id = i.produto_id
     WHERE c.status = 'fechada' AND i.cancelado = 0 AND c.dia BETWEEN ? AND ? GROUP BY categoria ORDER BY v DESC`,
    a
  );
  const pag = {};
  pg.forEach((x) => {
    pag[x.forma] = x.v;
  });
  const dest = {};
  ds.forEach((x) => {
    dest[x.destino] = x.v;
  });
  return {
    n: t.n,
    total: t.total,
    taxa: t.taxa,
    desconto: t.desconto,
    pag,
    dest,
    dias,
    top,
    horas,
    cats,
  };
}