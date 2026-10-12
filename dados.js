// Dados fixos do protótipo. A data de "hoje" é fixa para os textos "há 2 dias" não envelhecerem.
const HOJE = new Date("2026-10-12T12:00:00");
const HOJE_ISO = "2026-10-12";

const EMPRESA = { nome: "Prado Arquitetura", sigla: "PA", cor: "#1b1f22" };
const USUARIO = { nome: "Lúcia Prado", cargo: "Arquiteta" };

const CORES_MARCA = [
  { nome: "Grafite", valor: "#1b1f22" },
  { nome: "Verde", valor: "#2d5a4c" },
  { nome: "Petróleo", valor: "#1f4e5f" },
  { nome: "Vinho", valor: "#6b2737" },
  { nome: "Bronze", valor: "#7a5a2e" }
];

const MODELOS_ETAPAS = {
  construcao: [
    { nome: "Serviços preliminares", peso: 4 },
    { nome: "Fundação", peso: 12 },
    { nome: "Estrutura", peso: 20 },
    { nome: "Alvenaria", peso: 12 },
    { nome: "Cobertura", peso: 8 },
    { nome: "Instalações", peso: 14 },
    { nome: "Revestimentos", peso: 14 },
    { nome: "Acabamento", peso: 16 }
  ],
  reforma: [
    { nome: "Demolição", peso: 15 },
    { nome: "Instalações", peso: 20 },
    { nome: "Gesso e forro", peso: 15 },
    { nome: "Revestimentos", peso: 20 },
    { nome: "Pintura", peso: 15 },
    { nome: "Marcenaria e entrega", peso: 15 }
  ]
};

function somarDias(iso, dias) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + Math.round(dias));
  return d.toISOString().slice(0, 10);
}

// Sem datas definidas, distribui as etapas entre o início e a entrega pelo peso
// de cada uma, com uma pequena sobreposição, como acontece numa obra real.
function montarEtapas(modelo, progressos, inicio, fim, datas) {
  const totalDias = (new Date(fim + "T12:00:00") - new Date(inicio + "T12:00:00")) / 86400000;
  let acumulado = 0;
  return MODELOS_ETAPAS[modelo].map((etapa, i) => {
    const duracao = totalDias * etapa.peso / 100;
    const comeco = i === 0 ? 0 : acumulado - duracao * 0.15;
    acumulado += duracao;
    return {
      ...etapa,
      progresso: progressos[i],
      aprovada: progressos[i] === 100,
      inicio: datas ? datas[i][0] : somarDias(inicio, comeco),
      fim: datas ? datas[i][1] : somarDias(inicio, acumulado)
    };
  });
}

const equipe = [
  { nome: "Lúcia Prado", cargo: "Arquiteta, sócia", permissao: "admin", obras: "todas" },
  { nome: "Marcos Teles", cargo: "Engenheiro civil", permissao: "posta", obras: ["casa-aldeota", "edificio-varjota", "casa-eusebio"] },
  { nome: "Antônio Sales", cargo: "Mestre de obras", permissao: "posta", obras: ["casa-aldeota", "edificio-varjota", "apto-1202-meireles"] },
  { nome: "Carla Mendes", cargo: "Estagiária de arquitetura", permissao: "visualiza", obras: ["casa-aldeota", "apto-1202-meireles"] }
];

const PERMISSOES = {
  admin: "Administra tudo",
  posta: "Posta fotos e diário",
  visualiza: "Só visualiza"
};

const obras = [
  {
    id: "casa-aldeota",
    nome: "Casa Aldeota",
    cliente: "Mariana e Felipe Rocha",
    endereco: "Rua Silva Paulet, 1480",
    bairro: "Aldeota",
    inicio: "2026-07-20",
    previsao: "2027-03",
    capa: "fotos/obra-casa.jpg",
    token: "k7Qm2xRp",
    atrasada: false,
    etapas: montarEtapas("construcao", [100, 100, 100, 100, 60, 45, 0, 0], "2026-07-20", "2027-03-20", [
      ["2026-07-20", "2026-07-31"], ["2026-08-01", "2026-08-28"], ["2026-08-26", "2026-09-24"], ["2026-09-15", "2026-10-05"],
      ["2026-10-01", "2026-10-24"], ["2026-09-28", "2026-11-20"], ["2026-11-10", "2027-01-20"], ["2027-01-10", "2027-03-20"]
    ]),
    posts: [
      { etapa: 4, data: "2026-10-10", autor: "Antônio Sales", texto: "Madeiramento do telhado pronto na ala dos quartos. As telhas chegam na quarta-feira.", fotos: ["fotos/obra-madeira.jpg"],
        comentarios: [{ autor: "Mariana Rocha", texto: "As telhas vão ser as cinza que escolhemos na loja?", data: "2026-10-11", doCliente: true }] },
      { etapa: 5, data: "2026-10-08", autor: "Marcos Teles", texto: "Tubulação elétrica passando pelas paredes do térreo. O quadro de distribuição já está no lugar.", fotos: ["fotos/instalacoes-caixa.jpg", "fotos/instalacoes-quadro.jpg"], comentarios: [] },
      { etapa: 3, data: "2026-09-29", autor: "Lúcia Prado", texto: "Alvenaria do pavimento superior fechada. Começamos a preparar a cobertura.", fotos: ["fotos/alvenaria-tijolo.jpg", "fotos/alvenaria-massa.jpg"],
        comentarios: [
          { autor: "Felipe Rocha", texto: "Ficou ótimo! O quarto das crianças parece maior do que imaginei.", data: "2026-09-30", doCliente: true },
          { autor: "Lúcia Prado", texto: "Que bom, Felipe! Com o reboco ele ainda ganha mais luz.", data: "2026-09-30", doCliente: false }
        ] },
      { etapa: 2, data: "2026-09-12", autor: "Marcos Teles", texto: "Laje do pavimento superior concretada. São 7 dias de cura antes de tirar o escoramento.", fotos: ["fotos/estrutura-laje.jpg", "fotos/estrutura-parede.jpg", "fotos/estrutura-escada.jpg"], comentarios: [] },
      { etapa: 1, data: "2026-08-20", autor: "Marcos Teles", texto: "Sapatas e vigas baldrame prontas.", fotos: ["fotos/terreno-escavacao.jpg"], comentarios: [] },
      { etapa: 0, data: "2026-07-28", autor: "Lúcia Prado", texto: "Terreno limpo, gabarito marcado e canteiro montado.", fotos: ["fotos/terreno-maquinas.jpg"], comentarios: [] }
    ],
    parcelas: [
      { descricao: "Entrada", etapa: null, valor: 64000, vencimento: "2026-07-15", paga: "2026-07-14" },
      { descricao: "Fundação", etapa: 1, valor: 96000, vencimento: "2026-08-30", paga: "2026-08-28" },
      { descricao: "Estrutura", etapa: 2, valor: 128000, vencimento: "2026-09-25", paga: "2026-09-24" },
      { descricao: "Alvenaria", etapa: 3, valor: 76800, vencimento: "2026-10-20", paga: null },
      { descricao: "Cobertura", etapa: 4, valor: 51200, vencimento: null, paga: null },
      { descricao: "Instalações", etapa: 5, valor: 89600, vencimento: null, paga: null },
      { descricao: "Revestimentos", etapa: 6, valor: 89600, vencimento: null, paga: null },
      { descricao: "Acabamento e entrega", etapa: 7, valor: 44800, vencimento: null, paga: null }
    ],
    documentos: [
      { nome: "Contrato de obra", tipo: "Contrato", data: "2026-07-10", cliente: true },
      { nome: "Projeto arquitetônico executivo", tipo: "Projeto", data: "2026-06-30", cliente: true },
      { nome: "Alvará de construção", tipo: "Licença", data: "2026-07-12", cliente: true },
      { nome: "ART do engenheiro responsável", tipo: "ART", data: "2026-07-15", cliente: true },
      { nome: "Orçamento detalhado com fornecedores", tipo: "Orçamento", data: "2026-07-08", cliente: false }
    ],
    diario: [
      { data: "2026-10-10", clima: "Ensolarado", equipe: "2 carpinteiros, 1 eletricista, 3 serventes", atividades: "Madeiramento da cobertura na ala dos quartos. Passagem de conduítes na sala.", ocorrencias: "" },
      { data: "2026-10-09", clima: "Ensolarado", equipe: "2 carpinteiros, 1 eletricista, 2 serventes", atividades: "Início do madeiramento. Caixas de tomada no térreo.", ocorrencias: "Entrega dos conduítes chegou com 2 horas de atraso." },
      { data: "2026-10-08", clima: "Nublado", equipe: "1 eletricista, 1 encanador, 3 serventes", atividades: "Quadro de distribuição instalado. Tubulação de água fria no banheiro social.", ocorrencias: "" }
    ],
    garantia: null
  },
  {
    id: "edificio-varjota",
    nome: "Edifício Varjota",
    cliente: "Grupo Tavares",
    endereco: "Rua Frederico Borges, 320",
    bairro: "Varjota",
    inicio: "2026-02-02",
    previsao: "2028-06",
    capa: "fotos/obra-concreto.jpg",
    token: "Vt3nP8wL",
    atrasada: false,
    etapas: montarEtapas("construcao", [100, 100, 70, 20, 0, 10, 0, 0], "2026-02-02", "2028-06-30"),
    posts: [
      { etapa: 2, data: "2026-10-11", autor: "Marcos Teles", texto: "Concretagem da laje do 5º pavimento concluída. Na próxima semana começa o 6º.", fotos: ["fotos/obra-predio.jpg", "fotos/obra-concreto.jpg"], comentarios: [] },
      { etapa: 3, data: "2026-10-03", autor: "Antônio Sales", texto: "A alvenaria começou pelo 1º pavimento.", fotos: ["fotos/alvenaria-tijolo.jpg"], comentarios: [] }
    ],
    parcelas: [
      { descricao: "Medição de agosto", etapa: null, valor: 420000, vencimento: "2026-09-05", paga: "2026-09-04" },
      { descricao: "Medição de setembro", etapa: null, valor: 455000, vencimento: "2026-10-05", paga: null },
      { descricao: "Medição de outubro", etapa: null, valor: 470000, vencimento: "2026-11-05", paga: null }
    ],
    documentos: [
      { nome: "Contrato de empreitada", tipo: "Contrato", data: "2026-01-20", cliente: true },
      { nome: "Alvará de construção", tipo: "Licença", data: "2026-01-28", cliente: true },
      { nome: "Projeto estrutural", tipo: "Projeto", data: "2026-01-15", cliente: true }
    ],
    diario: [
      { data: "2026-10-11", clima: "Ensolarado", equipe: "4 armadores, 6 pedreiros, 1 operador de bomba", atividades: "Concretagem da laje do 5º pavimento.", ocorrencias: "" }
    ],
    garantia: null
  },
  {
    id: "apto-1202-meireles",
    nome: "Reforma apto 1202",
    cliente: "Helena Castro",
    endereco: "Av. Beira Mar, 2900",
    bairro: "Meireles",
    inicio: "2026-08-03",
    previsao: "2026-11",
    capa: "fotos/acabamento-sala.jpg",
    token: "Hc9aR2mZ",
    atrasada: false,
    etapas: montarEtapas("reforma", [100, 100, 100, 90, 70, 20], "2026-08-03", "2026-11-20"),
    posts: [
      { etapa: 4, data: "2026-10-09", autor: "Lúcia Prado", texto: "Primeira demão na sala e nos quartos. A cor do escritório fica para depois da sua aprovação.", fotos: ["fotos/acabamento-pintura.jpg", "fotos/acabamento-reforma.jpg"],
        comentarios: [{ autor: "Helena Castro", texto: "Pode passar a cor do escritório num pedaço da parede antes de pintar tudo?", data: "2026-10-10", doCliente: true }] },
      { etapa: 3, data: "2026-09-30", autor: "Antônio Sales", texto: "Porcelanato da sala assentado. Falta o rejunte da varanda.", fotos: ["fotos/acabamento-andaime.jpg"], comentarios: [] }
    ],
    parcelas: [
      { descricao: "Entrada", etapa: null, valor: 38000, vencimento: "2026-08-01", paga: "2026-08-01" },
      { descricao: "Instalações", etapa: 1, valor: 42000, vencimento: "2026-09-10", paga: "2026-09-09" },
      { descricao: "Pintura", etapa: 4, valor: 28000, vencimento: null, paga: null },
      { descricao: "Entrega", etapa: 5, valor: 32000, vencimento: null, paga: null }
    ],
    documentos: [
      { nome: "Contrato de reforma", tipo: "Contrato", data: "2026-07-25", cliente: true },
      { nome: "Projeto de interiores", tipo: "Projeto", data: "2026-07-18", cliente: true },
      { nome: "Autorização do condomínio", tipo: "Licença", data: "2026-07-30", cliente: true }
    ],
    diario: [
      { data: "2026-10-09", clima: "Ensolarado", equipe: "2 pintores", atividades: "Primeira demão em sala e quartos.", ocorrencias: "" }
    ],
    garantia: null
  },
  {
    id: "casa-eusebio",
    nome: "Casa Eusébio",
    cliente: "Rafael Nunes",
    endereco: "Rua Pedro Mendes, 85",
    bairro: "Eusébio",
    inicio: "2026-09-01",
    previsao: "2027-08",
    capa: "fotos/terreno-escavacao.jpg",
    token: "Rn4kE7tB",
    atrasada: true,
    etapas: montarEtapas("construcao", [100, 30, 0, 0, 0, 0, 0, 0], "2026-09-01", "2027-08-31"),
    posts: [
      { etapa: 1, data: "2026-09-26", autor: "Marcos Teles", texto: "A escavação das sapatas atrasou 9 dias por causa da chuva. Nova previsão para terminar a fundação: 30 de outubro.", fotos: ["fotos/terreno-escavacao.jpg"], comentarios: [] },
      { etapa: 0, data: "2026-09-02", autor: "Lúcia Prado", texto: "Canteiro montado e terreno nivelado.", fotos: ["fotos/terreno-maquinas.jpg"], comentarios: [] }
    ],
    parcelas: [
      { descricao: "Entrada", etapa: null, valor: 52000, vencimento: "2026-08-25", paga: "2026-08-25" },
      { descricao: "Fundação", etapa: 1, valor: 78000, vencimento: null, paga: null }
    ],
    documentos: [
      { nome: "Contrato de obra", tipo: "Contrato", data: "2026-08-20", cliente: true },
      { nome: "Alvará de construção", tipo: "Licença", data: "2026-08-28", cliente: true }
    ],
    diario: [
      { data: "2026-09-26", clima: "Chuva forte", equipe: "3 serventes", atividades: "Drenagem das valas da fundação.", ocorrencias: "Escavação parada pela chuva. Atraso acumulado de 9 dias." }
    ],
    garantia: null
  },
  {
    id: "clinica-dionisio",
    nome: "Clínica Dionísio Torres",
    cliente: "Beatriz Lemos",
    endereco: "Rua Monsenhor Bruno, 1150",
    bairro: "Dionísio Torres",
    inicio: "2026-03-02",
    previsao: "2026-08",
    capa: "fotos/acabamento-reforma.jpg",
    token: "Bl6sW1qD",
    atrasada: false,
    etapas: montarEtapas("reforma", [100, 100, 100, 100, 100, 100], "2026-03-02", "2026-08-14"),
    posts: [
      { etapa: 5, data: "2026-08-14", autor: "Lúcia Prado", texto: "Obra entregue. Obrigada pela confiança, Beatriz!", fotos: ["fotos/acabamento-reforma.jpg"], comentarios: [] }
    ],
    parcelas: [
      { descricao: "Entrada", etapa: null, valor: 45000, vencimento: "2026-03-01", paga: "2026-03-01" },
      { descricao: "Instalações", etapa: 1, valor: 60000, vencimento: "2026-05-10", paga: "2026-05-08" },
      { descricao: "Entrega", etapa: 5, valor: 45000, vencimento: "2026-08-20", paga: "2026-08-18" }
    ],
    documentos: [
      { nome: "Contrato de reforma", tipo: "Contrato", data: "2026-02-20", cliente: true },
      { nome: "Manual de uso e manutenção", tipo: "Manual", data: "2026-08-14", cliente: true },
      { nome: "Termo de entrega", tipo: "Entrega", data: "2026-08-14", cliente: true }
    ],
    diario: [],
    garantia: {
      entrega: "2026-08-14",
      prazos: [
        { item: "Estrutura e impermeabilização", anos: 5 },
        { item: "Revestimentos e pintura", anos: 2 },
        { item: "Instalações elétricas e hidráulicas", anos: 1 }
      ],
      chamados: [
        { titulo: "Infiltração no banheiro da sala 3", descricao: "Mancha de umidade na parede atrás da pia.", data: "2026-10-05", situacao: "atendimento" },
        { titulo: "Tomada sem energia na recepção", descricao: "Tomada ao lado do balcão parou de funcionar.", data: "2026-09-02", situacao: "resolvido" }
      ]
    }
  }
];

obras[0].etapas[3].aprovada = false;

const SITUACOES_CHAMADO = {
  aberto: "Aberto",
  atendimento: "Em atendimento",
  resolvido: "Resolvido"
};
