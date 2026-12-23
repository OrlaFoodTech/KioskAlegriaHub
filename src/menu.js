// Cardápio do Kiosk Alegria 42 (fotos do cardápio impresso) + sabores.
export const SABORES = {
  polpa: ['Abacaxi', 'Abacaxi com Hortelã', 'Uva', 'Maracujá', 'Morango', 'Coco'], // sucos e batidas
  fruta: ['Limão', 'Maracujá', 'Kiwi', 'Morango'], // caipirinhas
  gelo: ['Gelo', 'Gelo com Limão'], // opcional no pedido
  refrigerantes: ['Coca-Cola', 'Coca-Cola Zero', 'Fanta Uva', 'Fanta Laranja', 'Fanta Guaraná', 'Fanta Guaraná Zero', 'Sprite', 'Kwat'],
  salgadinhop: ['Doritos Dinamite Hot', 'Cebolitos', 'Baconzitos', 'Cheetos Parmesão', 'Cheetos Requeijão'], //Salgadinho Pequeno
  salgadinhog: ['Doritos', 'Ruffles'], //Salgadinho Grande
};

export const CATEGORIAS = [
  'Porções', 'Salgados', 'Combos', 'Adicionais', 'Cerveja Lata', 'Long Neck', 'Cerveja 600ml',
  'Caipirinha', 'Batidas', 'Conhaques', 'Cachaças', 'Bebidas', 'Refrigerantes', 'Sucos', 'Diversos',
];

// Destinos dos pedidos: cozinha (comidas), bar (caipirinha, suco, batida, gelo e limão) e balcão (demais bebidas)
export const NOME_DESTINO = { cozinha: 'Cozinha', bar: 'Bar', balcao: 'Balcão', caixa: 'Caixa' };
export const FUNCAO_IMPRESSA = { cozinha: 'COZINHA', bar: 'BAR', balcao: 'BALCAO', caixa: 'CAIXA' };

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
const batida = grupo('Batidas', 'bar', '(400ml)', 'polpa');
const espanhola = grupo('Batidas', 'bar', '(500ml)', 'polpa');
const conhaque = grupo('Conhaques', 'bar');
const cachaca = grupo('Cachaças', 'bar');
const bebida = grupo('Bebidas', 'bar');
const diversos = grupo('Bebidas', 'bar');
const agua = grupo('Bebidas', 'bar', '', 'gelo');
const refri = grupo('Refrigerantes', 'balcao');
const refriGelo = grupo('Refrigerantes', 'balcao', '', 'gelo');
const suco = grupo('Sucos', 'bar', '400ml', 'polpa');
const diversao = grupo('Diversos', 'caixa');
const diversaoBalcao = grupo('Diversos', 'balcao');

export const CARDAPIO = [
  porcao('01', 'Bolinho de Bacalhau (12 uni.)', 70),
  porcao('02', 'Cação', 85),
  porcao('03', 'Calabresa', 62),
  porcao('04', 'Camarão', 85),
  porcao('05', 'Camarão à Paulista', 100),
  porcao('06', 'Casquinha de Siri (unidade)', 20),
  porcao('07', 'Cebola', 50),
  porcao('08', 'Filé de Espada', 85),
  porcao('09', 'Filé de Pescada', 90),
  porcao('10', 'Frango à Passarinho', 68),
  porcao('11', 'Fritas', 45),
  porcao('12', 'Fritas com Queijo', 52),
  porcao('13', 'Isca de Peixe', 85),
  porcao('14', 'Isca de Frango', 73),
  porcao('15', 'Kibe (08 uni.)', 45),
  porcao('16', 'Panga', 98),
  porcao('17', 'Lula', 105),
  porcao('18', 'Mandioca', 50),
  porcao('19', 'Manjuba', 85),
  porcao('20', 'Mini Salgados (20 uni.)', 40),
  porcao('21', 'Mini Pastel (20 uni.)', 50),
  porcao('22', 'Polenta', 50),
  porcao('23', 'Porquinho', 90),
  porcao('24', 'Salada Mista', 45),
  porcao('25', 'Salame, Queijo e Azeitona', 45),
  porcao('26', 'Tilápia', 98),

  salgado('27', 'Coxinha', 12),
  salgado('28', 'Bolinho de Carne', 12),
  salgado('29', 'Bolinha de Queijo', 12),
  salgado('30', 'Bolinho de Camarão', 12),

  combo('32', 'Dupla Família (Tilápia com Fritas)', 138),
  combo('33', 'Tripla Família (Cação, Camarão e Fritas)', 210), // no cardápio impresso aparece como 34
  combo('35', 'Dupla Alegria (Frango e Fritas)', 110),
  combo('34', 'Tripla Alegria (Camarão, Porquinho e Pescada)', 260),

  adic('38', 'Molho', 3),
  adic('39', 'Pão', 4),
  adicBar('40', 'Copo de Gelo 400ml', 4),
  adic('41', 'Queijo', 8),
  adicBar('42', 'Opcional Limão', 0.5),

  lata('85', 'Itaipava', 7),
  lata('86', 'Petra Puro Malte', 8),
  lata('', 'Petra Ultra Sem Glúten (269ml)', 8),
  lata('87', 'Black Princess', 10),
  lata('88', 'Petra Premium Preta', 9),
  lata('92', 'Itaipava 0%', 9),
  lata('', 'Malzibier Itaipava', 9),
  lata('89', 'Crystal', 6),
  lata('', 'Bavaria', 6),
  lata('90', 'Skol', 9.5),
  lata('91', 'Brahma Chopp', 10),
  lata('', 'Original', 11),
  lata('', 'Amstel 0%', 13),
  lata('151', 'Heineken', 13),
  lata('152', 'Heineken Zero', 13), // no cardápio impresso também aparece como 151
  lata('', 'Eisenbahn', 11),
  lata('', 'Eisenbahn IPA', 13),

  longneck('83', 'Petra Puro Malte', 11),
  longneck('84', 'Black Princess', 12),
  longneck('', 'Itaipava Premium', 10),
  longneck('', 'Black Princess 0% Álcool', 11),
  longneck('', 'Eisenbahn IPA', 14),
  longneck('', 'Heineken', 16),

  c600('73', 'Itaipava', 12),
  c600('75', 'Petra Puro Malte', 15),
  c600('150', 'Itaipava Premium', 16),
  c600('76', 'Black Princess', 18),
  c600('78', 'Crystal', 10),
  c600('79', 'Heineken', 24),
  c600('80', 'Skol', 17),
  c600('', 'Brahma Chopp', 18),
  c600('81', 'Original', 20),
  c600('', 'Stella', 24),

  caip('95', 'Caipirinha de Pinga', 23),
  caip('96', 'Caipirinha de Smirnoff', 28),
  caip('97', 'Caipirinha de Saquê', 28),

  batida('98', 'Batida de Pinga', 30),
  batida('99', 'Batida de Smirnoff', 35),
  batida('100', 'Batida de Saquê', 35),

  espanhola('101', 'Espanhola', 38),

  conhaque('63', 'Conhaque Dreher', 9),
  conhaque('64', 'Conhaque Domecq', 12),
  conhaque('65', 'Conhaque São João da Barra', 10),

  cachaca('72', 'Cachaça Cabaré', 11),
  cachaca('66', 'Cachaça 51', 6),
  cachaca('67', 'Cachaça Velho Barreiro', 6),
  cachaca('68', 'Cachaça de Alambique', 8),
  cachaca('69', 'Cachaça São Francisco', 10),
  cachaca('70', 'Cachaça Ypióca', 9),
  cachaca('71', 'Rabo de Galo / Maria Mole', 9),

  diversos('43', 'Coco', 12),
  agua('44', 'Água Mineral Natural', 5),
  agua('45', 'Água Mineral com Gás', 7),
  bebida('46', 'Campari', 15),
  bebida('47', 'Cynar', 10),
  bebida('48', 'Contini', 10),
  bebida('49', 'Jurubeba', 7),
  bebida('50', 'Martini', 14),
  bebida('51', 'Menta', 10),
  bebida('52', 'Rum Montila / Bacardi', 16),
  bebida('53', 'San Rafael', 16),
  bebida('54', 'San Remy', 16),
  bebida('55', 'Selvagem', 7),
  bebida('56', 'Smirnoff', 13),
  bebida('57', 'Whisky Old Eight', 13),
  bebida('58', 'Whisky Johnnie Walker Red Label', 25),
  bebida('59', 'Whisky White Horse', 25),
  diversos('60', 'Energético TNT', 13),
  diversos('61', 'Energético Monster', 15), // no cardápio impresso aparece como 51
  bebida('62', 'Tequila', 35),
  diversos('', 'Cabaré Ice (sabores)', 14),
  diversos('', 'Cabaré Ice Caju', 14),

  ...SABORES.refrigerantes.map((nome) => refriGelo('', nome, 8)),
  refriGelo('103', 'Schweppes Tônica', 9),
  refriGelo('', 'Schweppes Citrus', 9),
  refriGelo('', 'Schweppes Citrus Zero', 9),
  refri('', 'Del Valle 450ml - garrafa', 8),

  suco('36', 'Suco com Água', 13),
  suco('37', 'Suco com Leite', 18),

  diversao('', 'Chiclete Poosh', 0.30),
  diversao('', 'Bem Bolado (Seda)', 5),

  ...SABORES.salgadinhop.map((nome) => diversaoBalcao('', nome, 8)),
  ...SABORES.salgadinhog.map((nome) => diversaoBalcao('', `${nome} Grande`, 14)),
  diversaoBalcao('', 'Amendoim', 5),
];
