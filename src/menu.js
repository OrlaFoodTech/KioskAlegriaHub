// Cardápio do Kiosk Alegria 42 (fotos do cardápio impresso) + sabores.
export const SABORES = {
  polpa: ['Abacaxi', 'Abacaxi com Hortelã', 'Uva', 'Maracujá', 'Morango', 'Coco'], // sucos e batidas
  fruta: ['Limão', 'Maracujá', 'Kiwi', 'Morango'], // caipirinhas
};

export const CATEGORIAS = [
  'Porções', 'Salgados', 'Combos', 'Adicionais', 'Cerveja Lata', 'Long Neck', 'Cerveja 600ml',
  'Caipirinha', 'Batidas', 'Conhaques', 'Cachaças', 'Bebidas', 'Refrigerantes', 'Sucos',
];

// Destinos dos pedidos: cozinha (comidas), bar (caipirinha, suco, batida, gelo e limão) e balcão (demais bebidas)
export const NOME_DESTINO = { cozinha: 'Cozinha', bar: 'Bar', balcao: 'Balcão' };
export const FUNCAO_IMPRESSA = { cozinha: 'COZINHA', bar: 'BAR', balcao: 'BALCAO' };

// [código, nome, categoria, destino, preço, sabores]
const grupo = (cat, dest, sufixo = '', sab = null) => (cod, nome, preco) => [cod, nome + sufixo, cat, dest, preco, sab];
const porcao = grupo('Porções', 'cozinha');
const salgado = grupo('Salgados', 'cozinha');
const combo = grupo('Combos', 'cozinha');
const adic = grupo('Adicionais', 'cozinha');
const adicBar = grupo('Adicionais', 'bar');
const lata = grupo('Cerveja Lata', 'balcao', ' Lata');
const longneck = grupo('Long Neck', 'balcao', ' Long Neck');
const c600 = grupo('Cerveja 600ml', 'balcao', ' 600ml');
const caip = grupo('Caipirinha', 'bar', ' (400ml)', 'fruta');
const batida = grupo('Batidas', 'bar', '', 'polpa');
const conhaque = grupo('Conhaques', 'balcao');
const cachaca = grupo('Cachaças', 'balcao');
const bebida = grupo('Bebidas', 'balcao');
const refri = grupo('Refrigerantes', 'balcao');
const suco = grupo('Sucos', 'bar', '', 'polpa');

export const CARDAPIO = [
  porcao('01', 'Bolinho de Bacalhau (12 uni.)', 65),
  porcao('02', 'Cação', 80),
  porcao('03', 'Calabresa', 55),
  porcao('04', 'Camarão', 80),
  porcao('05', 'Camarão à Paulista', 95),
  porcao('06', 'Casquinha de Siri (unidade)', 15),
  porcao('07', 'Cebola', 45),
  porcao('08', 'Filé de Espada', 80),
  porcao('09', 'Filé de Pescada', 80),
  porcao('10', 'Frango à Passarinho', 60),
  porcao('11', 'Fritas', 40),
  porcao('12', 'Fritas com Queijo', 46),
  porcao('13', 'Isca de Peixe', 80),
  porcao('14', 'Isca de Frango', 68),
  porcao('15', 'Kibe (08 uni.)', 40),
  porcao('16', 'Linguado', 85),
  porcao('17', 'Lula', 98),
  porcao('18', 'Mandioca', 45),
  porcao('19', 'Manjuba', 80),
  porcao('20', 'Mini Salgados (20 uni.)', 35),
  porcao('21', 'Mini Pastel (20 uni.)', 45),
  porcao('22', 'Palito de Queijo', 43),
  porcao('23', 'Polenta', 45),
  porcao('24', 'Porquinho', 85),
  porcao('25', 'Salada Mista', 40),
  porcao('26', 'Salame, Queijo e Azeitona', 40),
  porcao('27', 'Tilápia', 90),

  salgado('28', 'Coxinha', 10),
  salgado('29', 'Bolinho de Carne', 10),

  combo('32', 'Dupla Família (Tilápia com Fritas)', 125),
  combo('33', 'Tripla Família (Cação, Camarão e Fritas)', 195), // no cardápio impresso aparece como 34
  combo('35', 'Dupla Alegria (Frango e Fritas)', 95),
  combo('34', 'Tripla Alegria (Camarão, Porquinho e Pescada)', 240),

  adic('38', 'Molho', 2),
  adic('39', 'Pão', 3),
  adicBar('40', 'Copo de Gelo 400ml', 3),
  adic('41', 'Queijo', 6),
  adicBar('42', 'Opcional Limão', 0.5),

  lata('85', 'Itaipava', 6),
  lata('86', 'Petra Puro Malte', 7.5),
  lata('87', 'Black Princess', 9),
  lata('88', 'Petra Premium Preta', 9),
  lata('92', 'Itaipava 0%', 9),
  lata('89', 'Crystal', 5),
  lata('90', 'Skol', 8.5),
  lata('91', 'Brahma Chopp', 9),
  lata('151', 'Heineken', 10),
  lata('152', 'Heineken Zero', 11), // no cardápio impresso também aparece como 151
  lata('', 'Malzibier', 9),
  lata('', 'Eisenbahn', 10),
  lata('', 'Eisenbahn IPA', 12),

  longneck('83', 'Petra Puro Malte', 9),
  longneck('84', 'Black Princess', 10),
  longneck('', 'Heineken', 14),

  c600('73', 'Itaipava', 11),
  c600('75', 'Petra Puro Malte', 14),
  c600('150', 'Itaipava Premium', 15),
  c600('76', 'Black Princess', 16),
  c600('', 'Cabaré Puro Malte', 16),
  c600('77', 'Cacildes Puro Malte', 18.5),
  c600('78', 'Crystal', 9),
  c600('79', 'Heineken', 23),
  c600('80', 'Skol', 15),
  c600('', 'Brahma Chopp', 16),
  c600('81', 'Original', 18.5),

  caip('95', 'Caipirinha de Pinga', 23),
  caip('96', 'Caipirinha de Smirnoff', 28),
  caip('97', 'Caipirinha de Saquê', 28),

  batida('98', 'Batida de Pinga', 28),
  batida('99', 'Batida de Smirnoff', 30),
  batida('100', 'Batida de Saquê', 30),
  batida('101', 'Batida Espanhola (500ml)', 35),

  conhaque('63', 'Conhaque Dreher', 8),
  conhaque('64', 'Conhaque Domecq', 12),
  conhaque('65', 'Conhaque São João da Barra', 10),

  cachaca('72', 'Cachaça Cabaré', 9),
  cachaca('66', 'Cachaça 51', 5),
  cachaca('67', 'Cachaça Velho Barreiro', 5),
  cachaca('68', 'Cachaça de Alambique', 7),
  cachaca('69', 'Cachaça São Francisco', 9),
  cachaca('70', 'Cachaça Ypióca', 8),
  cachaca('71', 'Rabo de Galo / Maria Mole', 9),

  bebida('43', 'Coco', 12),
  bebida('44', 'Água Mineral Natural', 5),
  bebida('45', 'Água Mineral com Gás', 7),
  bebida('46', 'Campari', 14),
  bebida('47', 'Cynar', 10),
  bebida('48', 'Contini', 8),
  bebida('49', 'Jurubeba', 7),
  bebida('50', 'Martini', 14),
  bebida('51', 'Menta', 10),
  bebida('52', 'Rum Montila / Rum Bacardi', 15),
  bebida('53', 'San Rafael', 15),
  bebida('54', 'San Remy', 15),
  bebida('55', 'Selvagem', 7),
  bebida('56', 'Smirnoff', 12),
  bebida('57', 'Whisky Old Eight', 13),
  bebida('58', 'Whisky Johnnie Walker Red Label', 25),
  bebida('59', 'Whisky White Horse', 23),
  bebida('60', 'Energético TNT', 13),
  bebida('61', 'Energético Monster', 15), // no cardápio impresso aparece como 51
  bebida('62', 'Tequila', 30),
  bebida('', 'Cabaré Ice (sabores)', 14),

  refri('102', 'Refrigerante Lata', 8),
  refri('103', 'Schweppes Tônica', 9),
  refri('', 'Schweppes Citrus', 9),

  suco('36', 'Suco com Água', 12),
  suco('37', 'Suco com Leite', 16),
];
