const app = document.getElementById("app");
const janela = document.getElementById("janela");
const visor = document.getElementById("visor");
const aviso = document.getElementById("aviso");

let filtroObras = "ativas";

const traco = d => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const ICONES = {
  voltar: traco("M15 5l-7 7 7 7"),
  camera: traco("M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"),
  link: traco("M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"),
  fechar: traco("M6 6l12 12M18 6L6 18"),
  mais: traco("M12 5v14M5 12h14"),
  menu: traco("M4 7h16M4 12h16M4 17h16"),
  inicio: traco("M4 11l8-7 8 7v9h-5v-6H9v6H4z"),
  obras: traco("M4 20V9l6-4v15M10 20V5l10 5v10M3 20h18M14 13h2M14 16h2"),
  cronograma: traco("M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M7 13h5M10 16h6"),
  diario: traco("M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M10 8h5M10 12h5"),
  mensagens: traco("M4 5h16v11H9l-5 4z"),
  financeiro: traco("M3 7h18v12H3zM3 11h18M7 15h3"),
  documentos: traco("M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"),
  posobra: traco("M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5"),
  equipe: traco("M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c1.9.7 3.2 2.5 3.5 5.2"),
  marca: traco("M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-1.3-1-1.6-1-2.8 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3zM7.5 12h.01M10 7.5h.01M15 7.5h.01")
};

const MENU = [
  [
    { rota: "inicio", nome: "Início", icone: "inicio" },
    { rota: "obras", nome: "Obras", icone: "obras" },
    { rota: "cronograma", nome: "Cronograma", icone: "cronograma" },
    { rota: "diario", nome: "Diário de obra", icone: "diario" }
  ],
  [
    { rota: "mensagens", nome: "Mensagens", icone: "mensagens", contador: () => comentariosSemResposta().length },
    { rota: "financeiro", nome: "Financeiro", icone: "financeiro" },
    { rota: "documentos", nome: "Documentos", icone: "documentos" },
    { rota: "pos-obra", nome: "Pós-obra", icone: "posobra", contador: () => chamadosAbertos().length }
  ],
  [
    { rota: "equipe", nome: "Equipe", icone: "equipe" },
    { rota: "marca", nome: "Sua marca", icone: "marca" }
  ]
];

function esc(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function data(iso) {
  return new Date(iso + "T12:00:00");
}

function diasDesde(iso) {
  return Math.round((HOJE - data(iso)) / 86400000);
}

function quando(iso) {
  const dias = diasDesde(iso);
  if (dias === 0) return "hoje";
  if (dias === 1) return "ontem";
  if (dias > 1 && dias < 7) return `há ${dias} dias`;
  return dataCurta(iso);
}

function dataCurta(iso) {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(data(iso)).replace(".", "");
}

function dataLonga(iso) {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(data(iso));
}

function mesAno(anoMes) {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(data(anoMes + "-15"));
}

function mesCurto(iso) {
  return new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" }).format(data(iso)).replace(".", "").replace(" de ", "/");
}

const formatoReal = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
function real(valor) {
  return formatoReal.format(valor);
}

function iniciais(nome) {
  return nome.split(" ").filter(p => p.length > 2).slice(0, 2).map(p => p[0]).join("");
}

function percentual(etapas) {
  const total = etapas.reduce((soma, e) => soma + e.peso, 0);
  return Math.round(etapas.reduce((soma, e) => soma + e.peso * e.progresso, 0) / total);
}

function indiceEtapaAtual(etapas) {
  return etapas.findIndex(e => e.progresso < 100);
}

function estadoEtapa(etapa) {
  if (etapa.progresso === 100) return "feito";
  return etapa.progresso > 0 ? "atual" : "futuro";
}

function situacao(obra) {
  if (percentual(obra.etapas) === 100) return "concluida";
  return obra.atrasada ? "atrasada" : "andamento";
}

function buscarObra(id) {
  return obras.find(o => o.id === id);
}

function obrasAtivas() {
  return obras.filter(o => situacao(o) !== "concluida");
}

function linkCliente(obra) {
  return `arqflow.com.br/o/${obra.token}`;
}

function saudacaoCliente(obra) {
  const partes = obra.cliente.split(" ");
  return obra.cliente.includes(" e ") ? partes.slice(0, -1).join(" ") : partes[0];
}

function saudacaoHora() {
  const hora = HOJE.getHours();
  if (hora < 12) return "Bom dia";
  return hora < 18 ? "Boa tarde" : "Boa noite";
}

function textoFalta(obra) {
  const pct = percentual(obra.etapas);
  if (pct === 100) return `Obra entregue em ${mesAno(obra.previsao)}.`;
  return `Faltam ${100 - pct}% para a entrega, prevista para ${mesAno(obra.previsao)}.`;
}

function comentariosSemResposta() {
  return obras.flatMap(obra => obra.posts
    .filter(post => post.comentarios.length && post.comentarios.at(-1).doCliente)
    .map(post => ({ obra, post, comentario: post.comentarios.at(-1) })));
}

function chamadosAbertos() {
  return obras.flatMap(obra => obra.garantia
    ? obra.garantia.chamados.filter(c => c.situacao !== "resolvido").map(chamado => ({ obra, chamado }))
    : []);
}

function etapasEsperandoAprovacao() {
  return obras.flatMap(obra => obra.etapas
    .filter(e => e.progresso === 100 && !e.aprovada)
    .map(etapa => ({ obra, etapa })));
}

function estadoParcela(parcela, obra) {
  if (parcela.paga) return { classe: "paga", texto: `Paga em ${dataCurta(parcela.paga)}` };
  if (parcela.etapa !== null) {
    const etapa = obra.etapas[parcela.etapa];
    if (etapa.progresso < 100) return { classe: "bloqueada", texto: `Libera quando ${etapa.nome} for concluída` };
    if (!etapa.aprovada) return { classe: "bloqueada", texto: `Libera quando o cliente aprovar ${etapa.nome}` };
  }
  const dias = diasDesde(parcela.vencimento);
  if (dias > 0) return { classe: "vencida", texto: `Vencida há ${dias} ${dias === 1 ? "dia" : "dias"}` };
  return { classe: "aberta", texto: `Vence em ${dataCurta(parcela.vencimento)}` };
}

function parcelasVencidas() {
  return obras.flatMap(obra => obra.parcelas
    .filter(p => estadoParcela(p, obra).classe === "vencida")
    .map(parcela => ({ obra, parcela })));
}

function mostrarAviso(texto) {
  aviso.textContent = texto;
  aviso.classList.add("visivel");
  clearTimeout(mostrarAviso.timer);
  mostrarAviso.timer = setTimeout(() => aviso.classList.remove("visivel"), 3200);
}

function barra(pct) {
  return `<div class="barra" role="img" aria-label="${pct}% concluído"><span style="width:${pct}%"></span></div>`;
}

function casca(ativa, conteudo) {
  app.innerHTML = `
    <div class="casca">
      <aside class="menu" id="menu" aria-label="Menu principal">
        <div class="menu-topo">
          <a href="#/inicio" class="marca">arqflow</a>
          <button class="botao-icone menu-fechar" id="menu-fechar" aria-label="Fechar menu">${ICONES.fechar}</button>
        </div>
        <nav>
          ${MENU.map(grupo => `
            <ul class="menu-grupo">
              ${grupo.map(item => {
                const qtd = item.contador ? item.contador() : 0;
                return `
                  <li>
                    <a href="#/${item.rota}" class="menu-item" ${item.rota === ativa ? 'aria-current="page"' : ""}>
                      ${ICONES[item.icone]}<span>${item.nome}</span>
                      ${qtd ? `<span class="menu-qtd" aria-label="${qtd} pendente${qtd > 1 ? "s" : ""}">${qtd}</span>` : ""}
                    </a>
                  </li>`;
              }).join("")}
            </ul>`).join("")}
        </nav>
        <div class="menu-conta">
          <span class="avatar">${iniciais(USUARIO.nome)}</span>
          <span class="menu-conta-texto"><strong>${esc(USUARIO.nome)}</strong>${esc(EMPRESA.nome)}</span>
        </div>
      </aside>
      <div class="menu-fundo" id="menu-fundo"></div>
      <div class="area">
        <header class="barra-movel">
          <button class="botao-icone" id="menu-abrir" aria-label="Abrir menu" aria-controls="menu">${ICONES.menu}</button>
          <a href="#/inicio" class="marca">arqflow</a>
          <span class="avatar">${iniciais(USUARIO.nome)}</span>
        </header>
        <main class="conteudo">${conteudo}</main>
      </div>
    </div>`;

  const abrir = aberto => document.body.classList.toggle("menu-aberto", aberto);
  document.getElementById("menu-abrir").addEventListener("click", () => abrir(true));
  document.getElementById("menu-fechar").addEventListener("click", () => abrir(false));
  document.getElementById("menu-fundo").addEventListener("click", () => abrir(false));
}

function cabecalho(titulo, extra = "") {
  return `<div class="cabeca"><h1 class="titulo">${titulo}</h1>${extra}</div>`;
}

function seletorObra(rota, obraAtual, lista = obras) {
  return `
    <label class="seletor">
      <span class="visualmente-oculto">Obra</span>
      <select class="campo" id="seletor-obra" data-rota="${rota}">
        ${lista.map(o => `<option value="${o.id}" ${o === obraAtual ? "selected" : ""}>${esc(o.nome)}</option>`).join("")}
      </select>
    </label>`;
}

function ligarSeletor() {
  const seletor = document.getElementById("seletor-obra");
  seletor.addEventListener("change", () => { location.hash = `#/${seletor.dataset.rota}/${seletor.value}`; });
}

function telaInicio() {
  const pendencias = [
    ...comentariosSemResposta().map(({ obra, comentario }) => ({
      texto: `${esc(comentario.autor)} perguntou: "${esc(comentario.texto)}"`, obra, link: "#/mensagens", acao: "Responder"
    })),
    ...obras.filter(o => situacao(o) === "atrasada").map(obra => ({
      texto: "Obra atrasada. Avise o cliente da nova previsão.", obra, link: `#/obra/${obra.id}`, acao: "Abrir obra"
    })),
    ...parcelasVencidas().map(({ obra, parcela }) => ({
      texto: `${esc(parcela.descricao)}, ${real(parcela.valor)}: ${estadoParcela(parcela, obra).texto.toLowerCase()}.`, obra, link: `#/financeiro/${obra.id}`, acao: "Ver financeiro"
    })),
    ...chamadosAbertos().map(({ obra, chamado }) => ({
      texto: `Chamado de garantia: ${esc(chamado.titulo)}.`, obra, link: "#/pos-obra", acao: "Ver chamado"
    }))
  ];
  const esperando = etapasEsperandoAprovacao();
  const proximas = obrasAtivas()
    .flatMap(obra => obra.etapas.filter(e => e.progresso < 100 && diasDesde(e.fim) <= 0 && diasDesde(e.fim) >= -21).map(etapa => ({ obra, etapa })))
    .sort((a, b) => a.etapa.fim.localeCompare(b.etapa.fim));
  const recentes = obras.flatMap(obra => obra.posts.map(post => ({ obra, post })))
    .sort((a, b) => b.post.data.localeCompare(a.post.data)).slice(0, 4);

  casca("inicio", `
    ${cabecalho(`${saudacaoHora()}, ${esc(USUARIO.nome.split(" ")[0])}`)}
    <p class="resumo-dia">${obrasAtivas().length} obras em andamento. ${pendencias.length ? `${pendencias.length} ${pendencias.length === 1 ? "coisa precisa" : "coisas precisam"} de você.` : "Nada pendente por agora."}</p>

    <div class="inicio-grade">
      <section aria-labelledby="t-pendencias">
        <h2 class="subtitulo" id="t-pendencias">Precisa de você</h2>
        ${pendencias.length ? `
          <ul class="lista">
            ${pendencias.map(p => `
              <li class="pendencia">
                <div>
                  <span class="lista-obra">${esc(p.obra.nome)}</span>
                  <p class="pendencia-texto">${p.texto}</p>
                </div>
                <a class="botao botao-secundario botao-pequeno" href="${p.link}">${p.acao}</a>
              </li>`).join("")}
          </ul>` : `<p class="vazio">Tudo em dia.</p>`}

        ${esperando.length ? `
          <h2 class="subtitulo subtitulo-espaco">Esperando o cliente</h2>
          <ul class="lista">
            ${esperando.map(({ obra, etapa }) => `
              <li class="pendencia">
                <div>
                  <span class="lista-obra">${esc(obra.nome)}</span>
                  <p class="pendencia-texto">${esc(obra.cliente)} ainda não aprovou a etapa ${esc(etapa.nome)}. A parcela dela só libera depois disso.</p>
                </div>
              </li>`).join("")}
          </ul>` : ""}
      </section>

      <div>
        <section aria-labelledby="t-proximas">
          <h2 class="subtitulo" id="t-proximas">Etapas que terminam em 3 semanas</h2>
          ${proximas.length ? `
            <ul class="lista">
              ${proximas.map(({ obra, etapa }) => `
                <li class="proxima">
                  <span class="proxima-data">${dataCurta(etapa.fim)}</span>
                  <span><strong>${esc(etapa.nome)}</strong><br><span class="lista-obra">${esc(obra.nome)}, ${etapa.progresso}% pronta</span></span>
                </li>`).join("")}
            </ul>` : `<p class="vazio">Nenhuma etapa termina nas próximas 3 semanas.</p>`}
        </section>

        <section aria-labelledby="t-recentes" class="secao-espaco">
          <h2 class="subtitulo" id="t-recentes">Últimas fotos postadas</h2>
          <ul class="recentes">
            ${recentes.map(({ obra, post }) => `
              <li>
                <a href="#/obra/${obra.id}" class="recente">
                  <img src="${post.fotos[0]}" alt="">
                  <span><strong>${esc(obra.nome)}</strong><br>${esc(obra.etapas[post.etapa].nome)}, ${quando(post.data)}</span>
                </a>
              </li>`).join("")}
          </ul>
        </section>
      </div>
    </div>`);
}

function telaObras() {
  const grupos = {
    ativas: obrasAtivas(),
    atrasadas: obras.filter(o => situacao(o) === "atrasada"),
    concluidas: obras.filter(o => situacao(o) === "concluida")
  };
  const nomesFiltro = { ativas: "Em andamento", atrasadas: "Atrasadas", concluidas: "Concluídas" };
  const lista = grupos[filtroObras];

  casca("obras", `
    ${cabecalho("Obras", `<button class="botao botao-principal" id="nova-obra">${ICONES.mais}Nova obra</button>`)}
    <div class="filtros" role="group" aria-label="Filtrar obras">
      ${Object.keys(nomesFiltro).map(chave => `
        <button class="filtro" data-filtro="${chave}" aria-pressed="${chave === filtroObras}">
          ${nomesFiltro[chave]} <span class="filtro-qtd">${grupos[chave].length}</span>
        </button>`).join("")}
    </div>
    ${lista.length ? `<ul class="obras">${lista.map(linhaObra).join("")}</ul>`
      : `<p class="vazio">Nenhuma obra aqui. Quando uma obra ficar atrasada ou for entregue, ela aparece nesta aba.</p>`}`);

  app.querySelectorAll(".filtro").forEach(botao => botao.addEventListener("click", () => {
    filtroObras = botao.dataset.filtro;
    telaObras();
  }));
  document.getElementById("nova-obra").addEventListener("click", abrirNovaObra);
}

function linhaObra(obra) {
  const pct = percentual(obra.etapas);
  const atual = indiceEtapaAtual(obra.etapas);
  const sit = situacao(obra);
  const ultima = obra.posts[0];
  return `
    <li>
      <a class="obra-linha" href="#/obra/${obra.id}">
        <img class="obra-miniatura" src="${obra.capa}" alt="">
        <div class="obra-info">
          <span class="obra-nome">${esc(obra.nome)}</span>
          <span class="obra-cliente">${esc(obra.cliente)}, ${esc(obra.bairro)}</span>
          <span class="obra-etapa">
            ${sit === "concluida" ? "Entregue" : esc(obra.etapas[atual].nome)}
            ${sit === "atrasada" ? '<span class="atrasada">Atrasada</span>' : ""}
          </span>
        </div>
        <div class="obra-avanco">
          <span class="obra-pct">${pct}%</span>
          ${barra(pct)}
          <span class="obra-quando">${ultima ? "Atualizada " + quando(ultima.data) : "Sem atualizações"}</span>
        </div>
      </a>
    </li>`;
}

function telaObra(obra) {
  const pct = percentual(obra.etapas);

  casca("obras", `
    <a href="#/obras" class="voltar">${ICONES.voltar}Obras</a>
    <div class="obra-cabeca">
      <img class="obra-capa" src="${obra.capa}" alt="">
      <div>
        <h1 class="titulo">${esc(obra.nome)}</h1>
        <p class="obra-dados">${esc(obra.cliente)}<br>${esc(obra.endereco)}, ${esc(obra.bairro)}</p>
        <div class="avanco avanco-medio">
          <span class="avanco-num">${pct}<small>%</small></span>
          <p>${textoFalta(obra)}</p>
        </div>
        ${barra(pct)}
        <div class="acoes">
          <a class="botao botao-principal" href="#/obra/${obra.id}/postar">${ICONES.camera}Postar fotos</a>
          <button class="botao botao-secundario" id="enviar-link">${ICONES.link}Enviar link ao cliente</button>
        </div>
        <a class="link-discreto" href="#/o/${obra.token}">Ver como o cliente vê</a>
      </div>
    </div>

    <nav class="atalhos" aria-label="Desta obra">
      <a href="#/cronograma/${obra.id}">${ICONES.cronograma}Cronograma</a>
      <a href="#/diario/${obra.id}">${ICONES.diario}Diário</a>
      <a href="#/financeiro/${obra.id}">${ICONES.financeiro}Financeiro</a>
      <a href="#/documentos/${obra.id}">${ICONES.documentos}Documentos</a>
    </nav>

    <div class="obra-colunas">
      <section aria-labelledby="t-etapas">
        <h2 class="subtitulo" id="t-etapas">Etapas</h2>
        <ol class="etapas">
          ${obra.etapas.map(etapa => `
            <li class="etapa is-${estadoEtapa(etapa)}">
              <div class="etapa-linha">
                <span class="etapa-nome">${esc(etapa.nome)}</span>
                <span class="etapa-estado">${etapa.progresso === 100 ? (etapa.aprovada ? "Aprovada" : "Esperando aprovação") : etapa.progresso === 0 ? "A fazer" : etapa.progresso + "%"}</span>
              </div>
              ${barra(etapa.progresso)}
            </li>`).join("")}
        </ol>
      </section>
      <section aria-labelledby="t-atualizacoes">
        <h2 class="subtitulo" id="t-atualizacoes">Atualizações</h2>
        ${feed(obra, "profissional")}
      </section>
    </div>`);

  document.getElementById("enviar-link").addEventListener("click", () => abrirEnviarLink(obra));
  ligarFeed(obra, "profissional");
}

function comentarioHtml(c) {
  return `
    <li class="comentario ${c.doCliente ? "do-cliente" : ""}">
      <span class="comentario-autor">${esc(c.autor)}</span>
      <time datetime="${c.data}">${quando(c.data)}</time>
      <p>${esc(c.texto)}</p>
    </li>`;
}

function feed(obra, modo) {
  if (!obra.posts.length) {
    return `<p class="vazio">${modo === "cliente" ? "As primeiras fotos da obra aparecem aqui." : "Nenhuma atualização ainda. Poste as primeiras fotos para o cliente começar a acompanhar."}</p>`;
  }
  return `<ol class="feed">${obra.posts.map((post, i) => `
    <li class="post">
      <div class="post-meta">
        <span class="post-etapa">${esc(obra.etapas[post.etapa].nome)}</span>
        <time datetime="${post.data}">${quando(post.data)}</time>
      </div>
      <p class="post-texto">${esc(post.texto)}</p>
      <div class="fotos fotos-${Math.min(post.fotos.length, 3)}">
        ${post.fotos.slice(0, 3).map((foto, f) => `
          <button class="foto" data-post="${i}" data-foto="${f}" aria-label="Ampliar foto ${f + 1} de ${post.fotos.length}">
            <img src="${foto}" alt="" loading="lazy">
            ${f === 2 && post.fotos.length > 3 ? `<span class="foto-mais">+${post.fotos.length - 3}</span>` : ""}
          </button>`).join("")}
      </div>
      <span class="post-autor">${esc(post.autor)}</span>
      <ul class="comentarios">${post.comentarios.map(comentarioHtml).join("")}</ul>
      <form class="comentar" data-post="${i}">
        <label class="visualmente-oculto" for="comentar-${i}">Comentar</label>
        <input class="campo" id="comentar-${i}" required autocomplete="off"
          placeholder="${modo === "cliente" ? "Pergunte ou comente sobre esta etapa" : "Responder ao cliente"}">
        <button class="botao botao-secundario botao-pequeno">Enviar</button>
      </form>
    </li>`).join("")}</ol>`;
}

function ligarFeed(obra, modo) {
  app.querySelectorAll(".foto").forEach(botao => botao.addEventListener("click", () => {
    abrirVisor(obra.posts[botao.dataset.post].fotos, Number(botao.dataset.foto));
  }));
  app.querySelectorAll(".comentar").forEach(form => form.addEventListener("submit", e => {
    e.preventDefault();
    const campo = form.querySelector("input");
    const comentario = {
      autor: modo === "cliente" ? obra.cliente.split(" ")[0] + " " + obra.cliente.split(" ").at(-1) : USUARIO.nome,
      texto: campo.value.trim(),
      data: HOJE_ISO,
      doCliente: modo === "cliente"
    };
    obra.posts[form.dataset.post].comentarios.push(comentario);
    form.previousElementSibling.insertAdjacentHTML("beforeend", comentarioHtml(comentario));
    campo.value = "";
    mostrarAviso(modo === "cliente" ? `Comentário enviado. ${EMPRESA.nome} vai responder por aqui.` : "Resposta enviada ao cliente");
  }));
}

function abrirVisor(fotos, inicio) {
  let atual = inicio;
  const desenhar = () => {
    visor.innerHTML = `
      <button class="visor-fechar" aria-label="Fechar">${ICONES.fechar}</button>
      <img src="${fotos[atual]}" alt="Foto ${atual + 1} de ${fotos.length}">
      ${fotos.length > 1 ? `
        <div class="visor-nav">
          <button data-passo="-1" ${atual === 0 ? "disabled" : ""}>Anterior</button>
          <span>${atual + 1} de ${fotos.length}</span>
          <button data-passo="1" ${atual === fotos.length - 1 ? "disabled" : ""}>Próxima</button>
        </div>` : ""}`;
    visor.querySelector(".visor-fechar").addEventListener("click", () => visor.close());
    visor.querySelectorAll("[data-passo]").forEach(b => b.addEventListener("click", () => andar(Number(b.dataset.passo))));
  };
  const andar = passo => {
    const novo = atual + passo;
    if (novo < 0 || novo >= fotos.length) return;
    atual = novo;
    desenhar();
  };
  visor.onkeydown = e => {
    if (e.key === "ArrowLeft") andar(-1);
    if (e.key === "ArrowRight") andar(1);
  };
  desenhar();
  visor.showModal();
}

function abrirJanela(titulo, corpo, aoAbrir) {
  janela.innerHTML = `
    <div class="janela-corpo">
      <div class="janela-cabeca">
        <h2 class="subtitulo">${titulo}</h2>
        <button type="button" class="botao-icone" id="fechar-janela" aria-label="Fechar">${ICONES.fechar}</button>
      </div>
      ${corpo}
    </div>`;
  document.getElementById("fechar-janela").addEventListener("click", () => janela.close());
  aoAbrir();
  janela.showModal();
}

function abrirEnviarLink(obra) {
  const link = linkCliente(obra);
  const mensagem = `Olá! Por este link você acompanha a obra ${obra.nome}, com fotos de cada etapa: https://${link}`;
  abrirJanela("Enviar link ao cliente", `
    <p class="janela-texto">${esc(obra.cliente)} vê as fotos e o andamento da obra por este link, sem precisar criar conta.</p>
    <label class="campo-rotulo" for="campo-link">Link da obra</label>
    <input class="campo" id="campo-link" value="${link}" readonly>
    <div class="acoes acoes-janela">
      <button type="button" class="botao botao-principal" id="copiar-link">Copiar link</button>
      <a class="botao botao-secundario" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(mensagem)}">Enviar pelo WhatsApp</a>
    </div>`, () => {
    document.getElementById("copiar-link").addEventListener("click", async () => {
      await navigator.clipboard.writeText("https://" + link);
      janela.close();
      mostrarAviso("Link copiado");
    });
  });
}

function abrirNovaObra() {
  abrirJanela("Nova obra", `
    <form id="form-obra">
      <label class="campo-rotulo" for="f-nome">Nome da obra</label>
      <input class="campo" id="f-nome" name="nome" required placeholder="Casa Cambeba">
      <label class="campo-rotulo" for="f-cliente">Cliente</label>
      <input class="campo" id="f-cliente" name="cliente" required>
      <label class="campo-rotulo" for="f-endereco">Endereço</label>
      <input class="campo" id="f-endereco" name="endereco" required>
      <div class="campos-lado">
        <div>
          <label class="campo-rotulo" for="f-bairro">Bairro</label>
          <input class="campo" id="f-bairro" name="bairro" required>
        </div>
        <div>
          <label class="campo-rotulo" for="f-previsao">Entrega prevista</label>
          <input class="campo" id="f-previsao" name="previsao" type="month" min="2026-11" required>
        </div>
      </div>
      <fieldset class="opcoes">
        <legend class="campo-rotulo">Etapas</legend>
        <label class="opcao"><input type="radio" name="modelo" value="construcao" checked><span><strong>Construção</strong>${MODELOS_ETAPAS.construcao.length} etapas, da fundação ao acabamento</span></label>
        <label class="opcao"><input type="radio" name="modelo" value="reforma"><span><strong>Reforma</strong>${MODELOS_ETAPAS.reforma.length} etapas, da demolição à entrega</span></label>
      </fieldset>
      <div class="acoes acoes-janela">
        <button class="botao botao-principal">Criar obra</button>
      </div>
    </form>`, () => {
    document.getElementById("form-obra").addEventListener("submit", e => {
      e.preventDefault();
      const dados = Object.fromEntries(new FormData(e.target));
      const id = dados.nome.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + obras.length;
      obras.unshift({
        id,
        nome: dados.nome,
        cliente: dados.cliente,
        endereco: dados.endereco,
        bairro: dados.bairro,
        inicio: HOJE_ISO,
        previsao: dados.previsao,
        capa: "fotos/terreno-maquinas.jpg",
        token: Math.random().toString(36).slice(2, 10),
        atrasada: false,
        etapas: montarEtapas(dados.modelo, MODELOS_ETAPAS[dados.modelo].map(() => 0), HOJE_ISO, dados.previsao + "-28"),
        posts: [],
        parcelas: [],
        documentos: [],
        diario: [],
        garantia: null
      });
      janela.close();
      location.hash = `#/obra/${id}`;
      mostrarAviso("Obra criada");
    });
  });
}

function telaPostar(obra) {
  const atual = Math.max(indiceEtapaAtual(obra.etapas), 0);
  const fotos = [];
  let etapaEscolhida = atual;

  casca("obras", `
    <div class="estreito">
      <a href="#/obra/${obra.id}" class="voltar">${ICONES.voltar}${esc(obra.nome)}</a>
      <h1 class="titulo">Postar fotos</h1>
      <form id="form-post" class="postar">
        <fieldset>
          <legend class="campo-rotulo">Etapa</legend>
          <div class="escolha-etapas">
            ${obra.etapas.map((etapa, i) => `
              <label class="escolha-etapa">
                <input type="radio" name="etapa" value="${i}" ${i === atual ? "checked" : ""}>
                <span>${esc(etapa.nome)}</span>
                <span class="escolha-pct">${etapa.progresso}%</span>
              </label>`).join("")}
          </div>
        </fieldset>

        <div>
          <span class="campo-rotulo">Fotos</span>
          <div class="previas" id="previas"></div>
          <label class="adicionar-fotos">
            <input type="file" accept="image/*" multiple id="campo-fotos">
            ${ICONES.camera}<span>Tirar ou escolher fotos</span>
          </label>
        </div>

        <div>
          <label class="campo-rotulo" for="campo-texto">O que foi feito</label>
          <textarea class="campo" id="campo-texto" rows="3" placeholder="Laje do térreo concretada. Escoramento sai em 7 dias."></textarea>
        </div>

        <div>
          <label class="campo-rotulo" for="campo-progresso">Quanto dessa etapa está pronto</label>
          <div class="progresso-linha">
            <input type="range" id="campo-progresso" min="0" max="100" step="5">
            <output id="saida-progresso" class="progresso-num"></output>
          </div>
          <p class="impacto" id="impacto"></p>
        </div>

        <div>
          <button class="botao botao-principal botao-largo" id="publicar" disabled>Publicar atualização</button>
          <p class="dica" id="dica">Adicione pelo menos uma foto para publicar.</p>
        </div>
      </form>
    </div>`);

  const campoProgresso = document.getElementById("campo-progresso");
  const saida = document.getElementById("saida-progresso");
  const impacto = document.getElementById("impacto");
  const publicar = document.getElementById("publicar");
  const dica = document.getElementById("dica");
  const pctAntes = percentual(obra.etapas);

  const atualizarImpacto = () => {
    const novo = Number(campoProgresso.value);
    saida.textContent = novo + "%";
    const simulado = obra.etapas.map((e, i) => i === etapaEscolhida ? { ...e, progresso: novo } : e);
    const pctDepois = percentual(simulado);
    let texto = pctDepois === pctAntes ? `A obra continua em ${pctAntes}%.` : `A obra passa de ${pctAntes}% para ${pctDepois}%.`;
    if (novo === 100 && obra.etapas[etapaEscolhida].progresso < 100) texto += " O cliente vai receber um pedido para aprovar a etapa.";
    impacto.textContent = texto;
  };

  const escolherEtapa = i => {
    etapaEscolhida = i;
    campoProgresso.value = obra.etapas[i].progresso;
    atualizarImpacto();
  };

  const desenharPrevias = () => {
    document.getElementById("previas").innerHTML = fotos.map((url, i) => `
      <div class="previa">
        <img src="${url}" alt="Foto ${i + 1}">
        <button type="button" class="previa-remover" data-i="${i}" aria-label="Remover foto ${i + 1}">${ICONES.fechar}</button>
      </div>`).join("");
    document.querySelectorAll(".previa-remover").forEach(b => b.addEventListener("click", () => {
      URL.revokeObjectURL(fotos[b.dataset.i]);
      fotos.splice(Number(b.dataset.i), 1);
      desenharPrevias();
    }));
    publicar.disabled = fotos.length === 0;
    dica.hidden = fotos.length > 0;
  };

  document.querySelectorAll('input[name="etapa"]').forEach(r => r.addEventListener("change", () => escolherEtapa(Number(r.value))));
  campoProgresso.addEventListener("input", atualizarImpacto);
  document.getElementById("campo-fotos").addEventListener("change", e => {
    fotos.push(...[...e.target.files].map(f => URL.createObjectURL(f)));
    e.target.value = "";
    desenharPrevias();
  });

  document.getElementById("form-post").addEventListener("submit", e => {
    e.preventDefault();
    const etapa = obra.etapas[etapaEscolhida];
    const texto = document.getElementById("campo-texto").value.trim();
    const novo = Number(campoProgresso.value);
    if (novo === 100 && etapa.progresso < 100) etapa.aprovada = false;
    etapa.progresso = novo;
    obra.posts.unshift({
      etapa: etapaEscolhida,
      data: HOJE_ISO,
      autor: USUARIO.nome,
      texto: texto || `Atualização em ${etapa.nome}.`,
      fotos: [...fotos],
      comentarios: []
    });
    location.hash = `#/obra/${obra.id}`;
    mostrarAviso("Atualização publicada. O cliente já pode ver.");
  });

  escolherEtapa(atual);
}

function telaCronograma(obra) {
  const inicio = data(obra.etapas[0].inicio);
  const fim = data(obra.etapas.at(-1).fim);
  const total = fim - inicio;
  const posicao = iso => ((data(iso) - inicio) / total) * 100;
  const meses = [];
  const cursor = new Date(inicio.getFullYear(), inicio.getMonth(), 1, 12);
  while (cursor <= fim) {
    const iso = cursor.toISOString().slice(0, 10);
    if (cursor >= inicio) meses.push({ iso, pos: posicao(iso) });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  const passo = Math.ceil(meses.length / 8);
  const hoje = posicao(HOJE_ISO);

  casca("cronograma", `
    ${cabecalho("Cronograma", seletorObra("cronograma", obra))}
    <p class="resumo-dia">${esc(obra.nome)}, de ${dataLonga(obra.etapas[0].inicio)} a ${dataLonga(obra.etapas.at(-1).fim)}.</p>
    <div class="gantt-rolagem">
      <div class="gantt">
        <div class="gantt-eixo">
          ${meses.filter((_, i) => i % passo === 0).map(m => `<span style="left:${m.pos}%">${mesCurto(m.iso)}</span>`).join("")}
        </div>
        <ol class="gantt-linhas">
          ${obra.etapas.map(etapa => {
            const atrasada = etapa.progresso < 100 && diasDesde(etapa.fim) > 0;
            return `
              <li class="gantt-linha">
                <span class="gantt-nome">${esc(etapa.nome)}<small>${dataCurta(etapa.inicio)} a ${dataCurta(etapa.fim)}${atrasada ? ', <em>atrasada</em>' : ""}</small></span>
                <div class="gantt-trilho">
                  <span class="gantt-barra is-${estadoEtapa(etapa)} ${atrasada ? "is-atrasada" : ""}" style="left:${posicao(etapa.inicio)}%; width:${posicao(etapa.fim) - posicao(etapa.inicio)}%">
                    <span style="width:${etapa.progresso}%"></span>
                  </span>
                </div>
              </li>`;
          }).join("")}
        </ol>
        ${hoje > 0 && hoje < 100 ? `<div class="gantt-hoje" style="--pos-num:${hoje / 100}"><span>Hoje</span></div>` : ""}
      </div>
    </div>
    <p class="predio-legenda">A parte escura de cada barra é o quanto a etapa já avançou.</p>`);

  ligarSeletor();
}

function telaDiario(obra) {
  casca("diario", `
    ${cabecalho("Diário de obra", seletorObra("diario", obra))}
    <div class="acoes acoes-topo nao-imprimir">
      <button class="botao botao-principal" id="novo-registro">${ICONES.mais}Registrar o dia</button>
      <button class="botao botao-secundario" id="imprimir">Imprimir ou salvar PDF</button>
    </div>
    <h2 class="so-imprimir">${esc(obra.nome)}, ${esc(obra.endereco)}</h2>
    ${obra.diario.length ? `
      <ol class="diario">
        ${obra.diario.map(r => `
          <li class="registro">
            <div class="registro-data">
              <span class="registro-dia">${data(r.data).getDate()}</span>
              <span>${new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(data(r.data)).replace(".", "")}</span>
              <span>${new Intl.DateTimeFormat("pt-BR", { weekday: "long" }).format(data(r.data)).replace("-feira", "")}</span>
            </div>
            <dl class="registro-campos">
              <div><dt>Clima</dt><dd>${esc(r.clima)}</dd></div>
              <div><dt>Equipe</dt><dd>${esc(r.equipe)}</dd></div>
              <div class="registro-largo"><dt>O que foi feito</dt><dd>${esc(r.atividades)}</dd></div>
              ${r.ocorrencias ? `<div class="registro-largo registro-ocorrencia"><dt>Ocorrência</dt><dd>${esc(r.ocorrencias)}</dd></div>` : ""}
            </dl>
          </li>`).join("")}
      </ol>` : `<p class="vazio">Nenhum registro nesta obra. Registre o dia com clima, equipe e o que foi feito para ter o histórico completo.</p>`}`);

  ligarSeletor();
  document.getElementById("imprimir").addEventListener("click", () => window.print());
  document.getElementById("novo-registro").addEventListener("click", () => abrirJanela("Registrar o dia", `
    <form id="form-diario">
      <div class="campos-lado">
        <div>
          <label class="campo-rotulo" for="d-data">Data</label>
          <input class="campo" id="d-data" name="data" type="date" value="${HOJE_ISO}" required>
        </div>
        <div>
          <label class="campo-rotulo" for="d-clima">Clima</label>
          <select class="campo" id="d-clima" name="clima">
            <option>Ensolarado</option><option>Nublado</option><option>Chuva</option><option>Chuva forte</option>
          </select>
        </div>
      </div>
      <label class="campo-rotulo" for="d-equipe">Equipe no dia</label>
      <input class="campo" id="d-equipe" name="equipe" required placeholder="2 pedreiros, 1 servente">
      <label class="campo-rotulo" for="d-atividades">O que foi feito</label>
      <textarea class="campo" id="d-atividades" name="atividades" rows="3" required></textarea>
      <label class="campo-rotulo" for="d-ocorrencias">Ocorrências <span class="opcional">opcional</span></label>
      <textarea class="campo" id="d-ocorrencias" name="ocorrencias" rows="2" placeholder="Atrasos, acidentes, falta de material"></textarea>
      <div class="acoes acoes-janela"><button class="botao botao-principal">Salvar registro</button></div>
    </form>`, () => {
    document.getElementById("form-diario").addEventListener("submit", e => {
      e.preventDefault();
      obra.diario.unshift(Object.fromEntries(new FormData(e.target)));
      obra.diario.sort((a, b) => b.data.localeCompare(a.data));
      janela.close();
      telaDiario(obra);
      mostrarAviso("Registro salvo");
    });
  }));
}

function telaMensagens() {
  const conversas = obras.flatMap(obra => obra.posts
    .map((post, i) => ({ obra, post, i }))
    .filter(({ post }) => post.comentarios.length))
    .sort((a, b) => b.post.comentarios.at(-1).data.localeCompare(a.post.comentarios.at(-1).data));
  const pendentes = conversas.filter(c => c.post.comentarios.at(-1).doCliente);
  const respondidas = conversas.filter(c => !c.post.comentarios.at(-1).doCliente);

  const conversaHtml = ({ obra, post, i }) => `
    <li class="conversa">
      <a class="conversa-foto" href="#/obra/${obra.id}"><img src="${post.fotos[0]}" alt=""></a>
      <div>
        <span class="lista-obra">${esc(obra.nome)}, foto de ${esc(obra.etapas[post.etapa].nome)} (${dataCurta(post.data)})</span>
        <ul class="comentarios">${post.comentarios.map(comentarioHtml).join("")}</ul>
        <form class="comentar" data-obra="${obra.id}" data-post="${i}">
          <label class="visualmente-oculto" for="resp-${obra.id}-${i}">Responder</label>
          <input class="campo" id="resp-${obra.id}-${i}" required autocomplete="off" placeholder="Responder a ${esc(obra.cliente.split(" ")[0])}">
          <button class="botao botao-secundario botao-pequeno">Enviar</button>
        </form>
      </div>
    </li>`;

  casca("mensagens", `
    ${cabecalho("Mensagens")}
    <p class="resumo-dia">Comentários que os clientes deixam nas fotos da obra.</p>
    <h2 class="subtitulo">Sem resposta</h2>
    ${pendentes.length ? `<ul class="lista">${pendentes.map(conversaHtml).join("")}</ul>` : `<p class="vazio">Nenhum cliente esperando resposta.</p>`}
    ${respondidas.length ? `<h2 class="subtitulo subtitulo-espaco">Respondidas</h2><ul class="lista">${respondidas.map(conversaHtml).join("")}</ul>` : ""}`);

  app.querySelectorAll(".comentar").forEach(form => form.addEventListener("submit", e => {
    e.preventDefault();
    const campo = form.querySelector("input");
    buscarObra(form.dataset.obra).posts[form.dataset.post].comentarios.push({ autor: USUARIO.nome, texto: campo.value.trim(), data: HOJE_ISO, doCliente: false });
    telaMensagens();
    mostrarAviso("Resposta enviada ao cliente");
  }));
}

function telaFinanceiro(obra) {
  const contrato = obra.parcelas.reduce((s, p) => s + p.valor, 0);
  const recebido = obra.parcelas.filter(p => p.paga).reduce((s, p) => s + p.valor, 0);

  casca("financeiro", `
    ${cabecalho("Financeiro", seletorObra("financeiro", obra))}
    ${obra.parcelas.length ? `
      <div class="financeiro-resumo">
        <p><span class="financeiro-valor">${real(recebido)}</span> recebidos de ${real(contrato)}</p>
        ${barra(Math.round(recebido / contrato * 100))}
        <p class="impacto">Parcelas ligadas a uma etapa só liberam depois que a etapa é concluída e o cliente aprova pelo link.</p>
      </div>
      <table class="tabela">
        <thead><tr><th scope="col">Parcela</th><th scope="col">Valor</th><th scope="col">Situação</th><th scope="col"><span class="visualmente-oculto">Ação</span></th></tr></thead>
        <tbody>
          ${obra.parcelas.map((p, i) => {
            const estado = estadoParcela(p, obra);
            return `
              <tr>
                <td data-rotulo="Parcela"><strong>${esc(p.descricao)}</strong>${p.etapa !== null && obra.etapas[p.etapa].nome !== p.descricao ? `<br><small>Ligada à etapa ${esc(obra.etapas[p.etapa].nome)}</small>` : ""}</td>
                <td data-rotulo="Valor">${real(p.valor)}</td>
                <td data-rotulo="Situação"><span class="parcela parcela-${estado.classe}">${estado.texto}</span></td>
                <td>${estado.classe === "aberta" || estado.classe === "vencida" ? `<button class="botao botao-secundario botao-pequeno" data-pagar="${i}">Marcar como paga</button>` : ""}</td>
              </tr>`;
          }).join("")}
        </tbody>
      </table>` : `<p class="vazio">Nenhuma parcela cadastrada nesta obra.</p>`}`);

  ligarSeletor();
  app.querySelectorAll("[data-pagar]").forEach(b => b.addEventListener("click", () => {
    obra.parcelas[b.dataset.pagar].paga = HOJE_ISO;
    telaFinanceiro(obra);
    mostrarAviso("Parcela marcada como paga");
  }));
}

function telaDocumentos(obra) {
  casca("documentos", `
    ${cabecalho("Documentos", seletorObra("documentos", obra))}
    <div class="acoes acoes-topo">
      <label class="botao botao-principal">
        <input type="file" id="novo-documento" class="visualmente-oculto" multiple>
        ${ICONES.mais}Adicionar documento
      </label>
    </div>
    ${obra.documentos.length ? `
      <ul class="lista">
        ${obra.documentos.map((d, i) => `
          <li class="documento">
            <span class="documento-icone">${ICONES.documentos}</span>
            <div class="documento-info">
              <strong>${esc(d.nome)}</strong>
              <span class="lista-obra">${esc(d.tipo)}, enviado em ${dataCurta(d.data)}</span>
            </div>
            <label class="chave">
              <input type="checkbox" data-doc="${i}" ${d.cliente ? "checked" : ""}>
              <span class="chave-trilho" aria-hidden="true"></span>
              <span class="chave-texto">Cliente vê</span>
            </label>
          </li>`).join("")}
      </ul>` : `<p class="vazio">Nenhum documento nesta obra. Adicione contrato, projeto, alvará e ART para o cliente ter tudo num lugar só.</p>`}`);

  ligarSeletor();
  app.querySelectorAll("[data-doc]").forEach(c => c.addEventListener("change", () => {
    obra.documentos[c.dataset.doc].cliente = c.checked;
    mostrarAviso(c.checked ? "O cliente agora vê este documento" : "Documento escondido do cliente");
  }));
  document.getElementById("novo-documento").addEventListener("change", e => {
    obra.documentos.unshift(...[...e.target.files].map(f => ({ nome: f.name.replace(/\.[^.]+$/, ""), tipo: "Arquivo", data: HOJE_ISO, cliente: false })));
    telaDocumentos(obra);
    mostrarAviso("Documento adicionado. Ele fica escondido do cliente até você liberar.");
  });
}

function telaPosObra() {
  const entregues = obras.filter(o => o.garantia);

  casca("pos-obra", `
    ${cabecalho("Pós-obra")}
    <p class="resumo-dia">Prazos de garantia e chamados de assistência das obras entregues. O cliente abre chamados pelo mesmo link da obra.</p>
    ${entregues.length ? entregues.map(obra => `
      <section class="pos-obra">
        <h2 class="subtitulo">${esc(obra.nome)}</h2>
        <p class="lista-obra">${esc(obra.cliente)}, entregue em ${dataLonga(obra.garantia.entrega)}</p>
        <div class="pos-colunas">
          <div>
            <h3 class="rotulo-secao">Garantia</h3>
            <ul class="lista">${prazosGarantia(obra)}</ul>
          </div>
          <div>
            <h3 class="rotulo-secao">Chamados</h3>
            <ul class="lista">
              ${obra.garantia.chamados.map((c, i) => `
                <li class="chamado">
                  <div>
                    <strong>${esc(c.titulo)}</strong>
                    <p class="pendencia-texto">${esc(c.descricao)}</p>
                    <span class="lista-obra">Aberto em ${dataCurta(c.data)}</span>
                  </div>
                  <label class="visualmente-oculto" for="ch-${obra.id}-${i}">Situação</label>
                  <select class="campo campo-pequeno chamado-${c.situacao}" id="ch-${obra.id}-${i}" data-obra="${obra.id}" data-chamado="${i}">
                    ${Object.entries(SITUACOES_CHAMADO).map(([k, v]) => `<option value="${k}" ${k === c.situacao ? "selected" : ""}>${v}</option>`).join("")}
                  </select>
                </li>`).join("")}
            </ul>
          </div>
        </div>
      </section>`).join("") : `<p class="vazio">Quando uma obra for entregue, os prazos de garantia e os chamados dela aparecem aqui.</p>`}`);

  app.querySelectorAll("[data-chamado]").forEach(s => s.addEventListener("change", () => {
    buscarObra(s.dataset.obra).garantia.chamados[s.dataset.chamado].situacao = s.value;
    telaPosObra();
    mostrarAviso("Situação do chamado atualizada. O cliente vê pelo link.");
  }));
}

function prazosGarantia(obra) {
  return obra.garantia.prazos.map(p => {
    const fim = new Date(data(obra.garantia.entrega));
    fim.setFullYear(fim.getFullYear() + p.anos);
    const vigente = fim > HOJE;
    return `
      <li class="prazo">
        <span>${esc(p.item)}</span>
        <span class="${vigente ? "prazo-vigente" : "lista-obra"}">${p.anos} ${p.anos === 1 ? "ano" : "anos"}, até ${new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" }).format(fim).replace(".", "")}</span>
      </li>`;
  }).join("");
}

function telaEquipe() {
  casca("equipe", `
    ${cabecalho("Equipe", `<button class="botao botao-principal" id="convidar">${ICONES.mais}Convidar pessoa</button>`)}
    <p class="resumo-dia">Quem pode postar fotos e preencher o diário em cada obra.</p>
    <ul class="lista">
      ${equipe.map(p => `
        <li class="pessoa">
          <span class="avatar avatar-grande">${iniciais(p.nome)}</span>
          <div class="pessoa-info">
            <strong>${esc(p.nome)}</strong>
            <span class="lista-obra">${esc(p.cargo)}</span>
          </div>
          <div class="pessoa-acesso">
            <span class="permissao permissao-${p.permissao}">${PERMISSOES[p.permissao]}</span>
            <span class="lista-obra">${p.obras === "todas" ? "Todas as obras" : p.obras.map(id => esc(buscarObra(id).nome)).join(", ")}</span>
          </div>
        </li>`).join("")}
    </ul>`);

  document.getElementById("convidar").addEventListener("click", () => abrirJanela("Convidar pessoa", `
    <form id="form-convite">
      <label class="campo-rotulo" for="c-nome">Nome</label>
      <input class="campo" id="c-nome" name="nome" required>
      <label class="campo-rotulo" for="c-cargo">Cargo</label>
      <input class="campo" id="c-cargo" name="cargo" required placeholder="Mestre de obras">
      <label class="campo-rotulo" for="c-email">E-mail</label>
      <input class="campo" id="c-email" name="email" type="email" required>
      <fieldset class="opcoes">
        <legend class="campo-rotulo">O que pode fazer</legend>
        ${Object.entries(PERMISSOES).map(([k, v], i) => `<label class="opcao"><input type="radio" name="permissao" value="${k}" ${i === 1 ? "checked" : ""}><span><strong>${v}</strong></span></label>`).join("")}
      </fieldset>
      <fieldset class="opcoes">
        <legend class="campo-rotulo">Em quais obras</legend>
        ${obrasAtivas().map(o => `<label class="opcao opcao-check"><input type="checkbox" name="obras" value="${o.id}"><span>${esc(o.nome)}</span></label>`).join("")}
      </fieldset>
      <div class="acoes acoes-janela"><button class="botao botao-principal">Enviar convite</button></div>
    </form>`, () => {
    document.getElementById("form-convite").addEventListener("submit", e => {
      e.preventDefault();
      const dados = new FormData(e.target);
      const escolhidas = dados.getAll("obras");
      equipe.push({
        nome: dados.get("nome"),
        cargo: dados.get("cargo"),
        permissao: dados.get("permissao"),
        obras: dados.get("permissao") === "admin" ? "todas" : escolhidas
      });
      janela.close();
      telaEquipe();
      mostrarAviso(`Convite enviado para ${dados.get("email")}`);
    });
  }));
}

function telaMarca() {
  const previa = (nome, sigla, cor) => `
    <div class="previa-marca" aria-label="Prévia da tela do cliente">
      <div class="cliente-marca">
        <span class="monograma" style="background:${cor}">${esc(sigla)}</span>
        <span class="cliente-empresa">${esc(nome)}</span>
      </div>
      <img src="fotos/obra-casa.jpg" alt="">
      <p class="previa-legenda">É assim que o cliente vê o topo da página da obra dele.</p>
    </div>`;

  casca("marca", `
    ${cabecalho("Sua marca")}
    <p class="resumo-dia">O cliente vê o nome e a cor do seu escritório, não os do arqflow.</p>
    <div class="marca-grade">
      <form id="form-marca">
        <label class="campo-rotulo" for="m-nome">Nome do escritório ou construtora</label>
        <input class="campo" id="m-nome" name="nome" value="${esc(EMPRESA.nome)}" required>
        <label class="campo-rotulo" for="m-sigla">Sigla</label>
        <input class="campo campo-curto" id="m-sigla" name="sigla" value="${esc(EMPRESA.sigla)}" maxlength="3" required>
        <fieldset>
          <legend class="campo-rotulo">Cor</legend>
          <div class="cores">
            ${CORES_MARCA.map(c => `
              <label class="cor" title="${c.nome}">
                <input type="radio" name="cor" value="${c.valor}" ${c.valor === EMPRESA.cor ? "checked" : ""}>
                <span style="background:${c.valor}"></span>
                <span class="visualmente-oculto">${c.nome}</span>
              </label>`).join("")}
          </div>
        </fieldset>
        <div class="acoes acoes-janela"><button class="botao botao-principal">Salvar marca</button></div>
      </form>
      <div id="previa-marca">${previa(EMPRESA.nome, EMPRESA.sigla, EMPRESA.cor)}</div>
    </div>`);

  const form = document.getElementById("form-marca");
  form.addEventListener("input", () => {
    const d = Object.fromEntries(new FormData(form));
    document.getElementById("previa-marca").innerHTML = previa(d.nome || " ", d.sigla.toUpperCase() || " ", d.cor);
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    Object.assign(EMPRESA, { nome: d.nome, sigla: d.sigla.toUpperCase(), cor: d.cor });
    telaMarca();
    mostrarAviso("Marca salva");
  });
}

function predio(etapas) {
  const andares = etapas.map((etapa, i) => ({ etapa, i })).reverse();
  return `
    <div class="predio">
      <ol class="andares">
        ${andares.map(({ etapa, i }) => {
          const estado = estadoEtapa(etapa);
          const textoEstado = estado === "feito" ? "Concluída"
            : estado === "atual" ? `Em andamento, ${etapa.progresso}%`
            : `Começa em ${new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(data(etapa.inicio))}`;
          return `
            <li class="andar is-${estado}" style="--altura:${Math.round(30 + etapa.peso * 2.2)}px; --p:${etapa.progresso}%; --ordem:${i}">
              <div class="andar-laje"><span class="andar-cheio"></span></div>
              <div class="andar-texto">
                <span class="andar-nome">${esc(etapa.nome)}</span>
                <span class="andar-estado">${textoEstado}</span>
              </div>
            </li>`;
        }).join("")}
      </ol>
      <div class="terreno" aria-hidden="true"></div>
      <p class="predio-legenda">Cada andar é uma etapa da obra, de baixo para cima. Quanto mais alto o andar, maior o peso da etapa no total. Tracejado: ainda não começou.</p>
    </div>`;
}

function telaCliente(obra) {
  if (!obra) {
    app.innerHTML = `<main class="estreito"><p class="vazio">Este link não abre nenhuma obra. Peça um link novo ao responsável pela sua obra.</p></main>`;
    return;
  }
  const pct = percentual(obra.etapas);
  const ultima = obra.posts[0];
  const destaque = ultima ? ultima.fotos[0] : obra.capa;
  const paraAprovar = obra.etapas.map((etapa, i) => ({ etapa, i })).filter(({ etapa }) => etapa.progresso === 100 && !etapa.aprovada);
  const docs = obra.documentos.filter(d => d.cliente);
  const secoes = [
    { id: "resumo", nome: "Resumo" },
    { id: "etapas", nome: "Etapas" },
    { id: "atualizacoes", nome: "Fotos" },
    obra.parcelas.length && { id: "pagamentos", nome: "Pagamentos" },
    docs.length && { id: "documentos", nome: "Documentos" },
    obra.garantia && { id: "garantia", nome: "Garantia" }
  ].filter(Boolean);

  app.innerHTML = `
    <header class="cliente-topo" style="--marca:${EMPRESA.cor}">
      <div class="cliente-largura cliente-marca">
        <span class="monograma" style="background:${EMPRESA.cor}">${esc(EMPRESA.sigla)}</span>
        <span class="cliente-empresa">${esc(EMPRESA.nome)}</span>
      </div>
    </header>
    <div class="cliente-largura cliente-grade">
      <nav class="cliente-nav" aria-label="Seções da obra">
        <ul>${secoes.map((s, i) => `<li><a href="#/o/${obra.token}" data-secao="${s.id}" ${i === 0 ? 'aria-current="true"' : ""}>${s.nome}</a></li>`).join("")}</ul>
      </nav>
      <main class="cliente">
        <section id="resumo">
          <p class="saudacao">Olá, ${esc(saudacaoCliente(obra))}</p>
          <p class="saudacao-texto">Esta é a página da sua obra. Cada etapa, foto e novidade aparece aqui.</p>
          ${paraAprovar.map(({ etapa, i }) => `
            <div class="aprovar">
              <p><strong>A etapa ${esc(etapa.nome)} foi concluída.</strong> Confira as fotos e aprove para a obra seguir.</p>
              <div class="acoes">
                <button class="botao botao-principal" data-aprovar="${i}">Aprovar ${esc(etapa.nome)}</button>
                <button class="botao botao-secundario" data-ir="atualizacoes">Ver as fotos</button>
              </div>
            </div>`).join("")}
          <img class="cliente-foto" src="${destaque}" alt="Foto mais recente da obra">
          <h1 class="titulo">${esc(obra.nome)}</h1>
          <p class="obra-dados">${esc(obra.endereco)}, ${esc(obra.bairro)}</p>
          <div class="avanco avanco-grande">
            <span class="avanco-num">${pct}<small>%</small></span>
            <p><strong>da obra concluída.</strong> ${textoFalta(obra)}</p>
          </div>
          ${barra(pct)}
          ${ultima ? `<p class="cliente-ultima">Última atualização ${quando(ultima.data)}, em ${esc(obra.etapas[ultima.etapa].nome)}.</p>` : ""}
          <div class="responsavel">
            <span class="avatar avatar-grande">${iniciais(USUARIO.nome)}</span>
            <div class="responsavel-texto">
              <strong>${esc(USUARIO.nome)}</strong>
              <span>${USUARIO.cargo === "Arquiteta" ? "Sua arquiteta" : "Responsável"} nesta obra</span>
            </div>
            <a class="botao botao-secundario botao-pequeno" target="_blank" rel="noopener"
              href="https://wa.me/?text=${encodeURIComponent(`Oi, ${USUARIO.nome.split(" ")[0]}! Tenho uma dúvida sobre a obra ${obra.nome}.`)}">Falar com ${esc(USUARIO.nome.split(" ")[0])}</a>
          </div>
        </section>

        <section id="etapas" class="cliente-secao" aria-labelledby="t-andamento">
          <h2 class="subtitulo" id="t-andamento">Andamento por etapa</h2>
          ${predio(obra.etapas)}
        </section>

        <section id="atualizacoes" class="cliente-secao" aria-labelledby="t-fotos">
          <h2 class="subtitulo" id="t-fotos">Fotos da obra</h2>
          ${feed(obra, "cliente")}
        </section>

        ${obra.parcelas.length ? `
          <section id="pagamentos" class="cliente-secao" aria-labelledby="t-pagamentos">
            <h2 class="subtitulo" id="t-pagamentos">Pagamentos</h2>
            <ul class="lista">
              ${obra.parcelas.map(p => {
                const estado = estadoParcela(p, obra);
                return `
                  <li class="parcela-linha">
                    <span><strong>${esc(p.descricao)}</strong><br><span class="parcela parcela-${estado.classe}">${estado.texto}</span></span>
                    <span class="parcela-valor">${real(p.valor)}</span>
                  </li>`;
              }).join("")}
            </ul>
          </section>` : ""}

        ${docs.length ? `
          <section id="documentos" class="cliente-secao" aria-labelledby="t-docs">
            <h2 class="subtitulo" id="t-docs">Documentos</h2>
            <ul class="lista">
              ${docs.map(d => `
                <li class="documento">
                  <span class="documento-icone">${ICONES.documentos}</span>
                  <div class="documento-info"><strong>${esc(d.nome)}</strong><span class="lista-obra">${esc(d.tipo)}, ${dataCurta(d.data)}</span></div>
                </li>`).join("")}
            </ul>
          </section>` : ""}

        ${obra.garantia ? `
          <section id="garantia" class="cliente-secao" aria-labelledby="t-garantia">
            <h2 class="subtitulo" id="t-garantia">Garantia</h2>
            <ul class="lista">${prazosGarantia(obra)}</ul>
            <h3 class="rotulo-secao">Seus chamados</h3>
            <ul class="lista">
              ${obra.garantia.chamados.map(c => `
                <li class="chamado">
                  <div><strong>${esc(c.titulo)}</strong><span class="lista-obra"><br>Aberto em ${dataCurta(c.data)}</span></div>
                  <span class="situacao situacao-${c.situacao}">${SITUACOES_CHAMADO[c.situacao]}</span>
                </li>`).join("")}
            </ul>
            <form id="form-chamado" class="form-chamado">
              <h3 class="rotulo-secao">Abrir chamado</h3>
              <label class="campo-rotulo" for="ch-titulo">O que aconteceu</label>
              <input class="campo" id="ch-titulo" name="titulo" required placeholder="Porta do armário desalinhada">
              <label class="campo-rotulo" for="ch-desc">Detalhes</label>
              <textarea class="campo" id="ch-desc" name="descricao" rows="3" required></textarea>
              <div class="acoes"><button class="botao botao-principal">Abrir chamado</button></div>
            </form>
          </section>` : ""}
      </main>
    </div>
    <footer class="cliente-rodape">Acompanhamento de obra feito com arqflow</footer>`;

  ligarFeed(obra, "cliente");

  const irPara = id => document.getElementById(id).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  app.querySelectorAll("[data-secao]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    irPara(a.dataset.secao);
  }));
  app.querySelectorAll("[data-ir]").forEach(b => b.addEventListener("click", () => irPara(b.dataset.ir)));

  const links = [...app.querySelectorAll("[data-secao]")];
  const observador = new IntersectionObserver(entradas => {
    entradas.filter(en => en.isIntersecting).forEach(en => {
      links.forEach(l => l.toggleAttribute("aria-current", l.dataset.secao === en.target.id));
    });
  }, { rootMargin: "-30% 0px -60% 0px" });
  secoes.forEach(s => observador.observe(document.getElementById(s.id)));

  app.querySelectorAll("[data-aprovar]").forEach(b => b.addEventListener("click", () => {
    obra.etapas[b.dataset.aprovar].aprovada = true;
    telaCliente(obra);
    mostrarAviso(`Etapa aprovada. ${EMPRESA.nome} foi avisada.`);
  }));

  const formChamado = document.getElementById("form-chamado");
  if (formChamado) {
    formChamado.addEventListener("submit", e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(formChamado));
      obra.garantia.chamados.unshift({ titulo: d.titulo, descricao: d.descricao, data: HOJE_ISO, situacao: "aberto" });
      telaCliente(obra);
      mostrarAviso(`Chamado aberto. ${EMPRESA.nome} vai responder por aqui.`);
    });
  }
}

function obraDaRota(chave, lista = obras) {
  return buscarObra(chave) || lista[0];
}

function rotear() {
  document.body.classList.remove("menu-aberto");
  const [, tela, chave, acao] = location.hash.replace(/^#/, "").split("/");
  const telas = {
    inicio: telaInicio,
    obras: telaObras,
    mensagens: telaMensagens,
    equipe: telaEquipe,
    "pos-obra": telaPosObra,
    marca: telaMarca,
    cronograma: () => telaCronograma(obraDaRota(chave)),
    diario: () => telaDiario(obraDaRota(chave)),
    financeiro: () => telaFinanceiro(obraDaRota(chave)),
    documentos: () => telaDocumentos(obraDaRota(chave)),
    o: () => telaCliente(obras.find(o => o.token === chave)),
    obra: () => {
      const obra = buscarObra(chave);
      if (!obra) return telaObras();
      if (acao === "postar") telaPostar(obra);
      else telaObra(obra);
    }
  };
  (telas[tela] || telaInicio)();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", rotear);
document.addEventListener("keydown", e => {
  if (e.key === "Escape") document.body.classList.remove("menu-aberto");
});
rotear();
