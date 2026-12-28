import { supabase, urlFoto, veioRedefinirSenha, linkRecusado } from "./conexao.js";
import { ICONES, esc, exigir, iniciais, percentual, estadoEtapa, barra, quando, textoFalta, mostrarAviso, feed, ligarFotos, ligarComentarios, ouvirComentarios } from "./comum.js";

const app = document.getElementById("app");
const janela = document.getElementById("janela");

const MODELOS_ETAPAS = {
  reforma: [
    { nome: "Demolição", peso: 15 },
    { nome: "Instalações", peso: 20 },
    { nome: "Gesso e forro", peso: 15 },
    { nome: "Revestimentos", peso: 20 },
    { nome: "Pintura", peso: 15 },
    { nome: "Marcenaria e entrega", peso: 15 }
  ],
  construcao: [
    { nome: "Serviços preliminares", peso: 4 },
    { nome: "Fundação", peso: 12 },
    { nome: "Estrutura", peso: 20 },
    { nome: "Alvenaria", peso: 12 },
    { nome: "Cobertura", peso: 8 },
    { nome: "Instalações", peso: 14 },
    { nome: "Revestimentos", peso: 14 },
    { nome: "Acabamento", peso: 16 }
  ]
};

// Foto de celular tem 3 a 6 MB; 1600 px no lado maior fica nítida na tela e cai para uns 300 KB.
const LADO_MAXIMO_FOTO = 1600;

let usuario = null;
let perfil = null;
let canalObra = null;
let redefinindoSenha = veioRedefinirSenha;

function ir(destino) {
  if (location.hash === destino) rotear();
  else location.hash = destino;
}

async function ocupar(botao, tarefa) {
  botao.disabled = true;
  try {
    await tarefa();
  } finally {
    botao.disabled = false;
  }
}

function casca(conteudo) {
  app.innerHTML = `
    <header class="topo">
      <a href="#/obras" class="marca">arqflow</a>
      <a href="#/perfil" class="topo-conta" aria-label="Seus dados">
        <span class="avatar">${esc(iniciais(perfil.nome))}</span>
      </a>
    </header>
    <main class="conteudo">${conteudo}</main>`;
}

function ordenar(obra) {
  obra.etapas.sort((a, b) => a.ordem - b.ordem);
  obra.atualizacoes.sort((a, b) => b.criada_em.localeCompare(a.criada_em));
  obra.atualizacoes.forEach(a => {
    a.fotos.sort((x, y) => x.ordem - y.ordem);
    a.comentarios.sort((x, y) => x.criado_em.localeCompare(y.criado_em));
  });
  return obra;
}

async function carregarObra(id) {
  const obra = exigir(await supabase.from("obras").select("*, etapas(*), atualizacoes(*, fotos(*), comentarios(*))").eq("id", id).maybeSingle());
  return obra && ordenar(obra);
}

const CAMPO_NOVA_SENHA = `
        <label class="campo-rotulo" for="nova-senha">Nova senha</label>
        <input class="campo" id="nova-senha" name="senha" type="password" autocomplete="new-password" minlength="8" required>
        <p class="dica-campo">Pelo menos 8 caracteres.</p>`;

function ligarTrocaSenha(form, aoTrocar) {
  form.addEventListener("submit", async e => {
    e.preventDefault();
    await ocupar(form.querySelector("button"), async () => {
      exigir(await supabase.auth.updateUser({ password: form.senha.value }));
    });
    mostrarAviso("Senha trocada");
    aoTrocar();
  });
}

function telaEntrar() {
  app.innerHTML = `
    <main class="entrar">
      <p class="marca">arqflow</p>
      <h1 class="titulo">Entrar</h1>
      <form id="form-entrar">
        <label class="campo-rotulo" for="e-email">E-mail</label>
        <input class="campo" id="e-email" name="email" type="email" autocomplete="email" required>
        <label class="campo-rotulo" for="e-senha">Senha</label>
        <input class="campo" id="e-senha" name="senha" type="password" autocomplete="current-password" required>
        <p class="erro" id="erro-entrar" role="alert"></p>
        <button class="botao botao-principal botao-largo">Entrar</button>
      </form>
      <a class="link-discreto" href="#/senha">Esqueci minha senha</a>
    </main>`;

  const form = document.getElementById("form-entrar");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    await ocupar(form.querySelector("button"), async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: dados.email, password: dados.senha });
      if (error) {
        document.getElementById("erro-entrar").textContent =
          error.message === "Invalid login credentials" ? "E-mail ou senha não conferem." : error.message;
        return;
      }
      rotear();
    });
  });
}

function telaPedirLink() {
  app.innerHTML = `
    <main class="entrar">
      <p class="marca">arqflow</p>
      <h1 class="titulo">Redefinir senha</h1>
      <p class="texto-apoio">${linkRecusado
        ? "Esse link expirou ou já foi usado. Peça outro com o e-mail da sua conta."
        : "Informe o e-mail da sua conta para receber um link e criar outra senha."}</p>
      <form id="form-link">
        <label class="campo-rotulo" for="l-email">E-mail</label>
        <input class="campo" id="l-email" name="email" type="email" autocomplete="email" required>
        <p class="erro" id="erro-link" role="alert"></p>
        <button class="botao botao-principal botao-largo">Enviar link</button>
      </form>
      <a class="link-discreto" href="#/entrar">Voltar para entrar</a>
    </main>`;

  const form = document.getElementById("form-link");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const email = form.email.value;
    await ocupar(form.querySelector("button"), async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) {
        document.getElementById("erro-link").textContent = error.code === "over_email_send_rate_limit"
          ? "Muitos pedidos seguidos. Espere um pouco e tente de novo."
          : `O link não foi enviado: ${error.message}`;
        return;
      }
      // O Supabase não informa se o e-mail tem conta, por isso o "se".
      form.previousElementSibling.remove();
      form.outerHTML = `<p class="texto-apoio" role="status">Se ${esc(email)} tiver uma conta, o link chega em alguns minutos. Confira também o spam.</p>`;
    });
  });
}

function telaNovaSenha() {
  app.innerHTML = `
    <main class="entrar">
      <p class="marca">arqflow</p>
      <h1 class="titulo">Criar nova senha</h1>
      <form id="form-nova-senha">${CAMPO_NOVA_SENHA}
        <div class="acoes"><button class="botao botao-principal botao-largo">Salvar senha</button></div>
      </form>
    </main>`;

  ligarTrocaSenha(document.getElementById("form-nova-senha"), () => {
    redefinindoSenha = false;
    ir("#/obras");
  });
}

function telaPerfil() {
  const primeiraVez = !perfil;
  const atual = perfil ?? {};
  const conteudo = `
    <div class="estreito">
      ${primeiraVez ? "" : `<a href="#/obras" class="voltar">${ICONES.voltar}Obras</a>`}
      <h1 class="titulo">Seus dados</h1>
      <p class="texto-apoio">É assim que o cliente vê você na página da obra.</p>
      <form id="form-perfil">
        <label class="campo-rotulo" for="p-nome">Seu nome</label>
        <input class="campo" id="p-nome" name="nome" required autocomplete="name" value="${esc(atual.nome ?? "")}">
        <label class="campo-rotulo" for="p-escritorio">Escritório ou empresa <span class="opcional">(opcional)</span></label>
        <input class="campo" id="p-escritorio" name="escritorio" autocomplete="organization" value="${esc(atual.escritorio ?? "")}">
        <label class="campo-rotulo" for="p-whatsapp">WhatsApp <span class="opcional">(opcional)</span></label>
        <input class="campo" id="p-whatsapp" name="whatsapp" type="tel" autocomplete="tel" placeholder="DDD e número" value="${esc(atual.whatsapp ?? "")}">
        <p class="dica-campo">Com o número, o cliente ganha um botão para falar com você.</p>
        <div class="acoes"><button class="botao botao-principal">Salvar</button></div>
      </form>
      <form id="form-senha" class="secao-senha">
        <h2 class="subtitulo">Trocar senha</h2>${CAMPO_NOVA_SENHA}
        <div class="acoes"><button class="botao botao-secundario">Trocar senha</button></div>
      </form>
      ${primeiraVez ? "" : `<button class="link-discreto" id="sair">Sair da conta</button>`}
    </div>`;

  if (primeiraVez) app.innerHTML = `<main class="conteudo">${conteudo}</main>`;
  else casca(conteudo);

  const form = document.getElementById("form-perfil");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    await ocupar(form.querySelector("button"), async () => {
      perfil = exigir(await supabase.from("perfis").upsert({
        id: usuario.id,
        nome: dados.nome.trim(),
        escritorio: dados.escritorio.trim() || null,
        whatsapp: dados.whatsapp.trim() || null
      }).select().single());
    });
    mostrarAviso("Dados salvos");
    ir("#/obras");
  });

  const formSenha = document.getElementById("form-senha");
  ligarTrocaSenha(formSenha, () => formSenha.reset());

  document.getElementById("sair")?.addEventListener("click", async () => {
    await supabase.auth.signOut();
    perfil = null;
    rotear();
  });
}

async function telaObras() {
  const obras = exigir(await supabase.from("obras")
    .select("id, nome, cliente_nome, etapas(ordem, peso, progresso), atualizacoes(criada_em, fotos(caminho, ordem), comentarios(do_cliente, lido, criado_em))")
    .order("criada_em", { ascending: false })).map(ordenar);

  casca(`
    <div class="cabeca">
      <h1 class="titulo">Obras</h1>
      <a class="botao botao-principal" href="#/nova">${ICONES.mais}Nova obra</a>
    </div>
    ${obras.length
      ? `<ul class="obras">${obras.map(linhaObra).join("")}</ul>`
      : `<p class="vazio">Nenhuma obra ainda. Cadastre a primeira para montar as etapas e começar a postar fotos.</p>`}`);
}

function naoLidos(obra) {
  return obra.atualizacoes.flatMap(a => a.comentarios).filter(c => c.do_cliente && !c.lido);
}

function textoMensagens(qtd) {
  return qtd === 1 ? "1 mensagem nova do cliente" : `${qtd} mensagens novas do cliente`;
}

function linhaObra(obra) {
  const pct = percentual(obra.etapas);
  const ultima = obra.atualizacoes[0];
  const novas = naoLidos(obra).length;
  return `
    <li>
      <a class="obra-linha" href="#/obra/${obra.id}">
        ${ultima
          ? `<img class="obra-miniatura" src="${urlFoto(ultima.fotos[0].caminho)}" alt="">`
          : `<span class="obra-miniatura obra-miniatura-vazia" aria-hidden="true">${ICONES.camera}</span>`}
        <span class="obra-info">
          <span class="obra-nome">${esc(obra.nome)}</span>
          <span class="obra-cliente">${esc(obra.cliente_nome)}</span>
          ${novas ? `<span class="mensagens-novas">${textoMensagens(novas)}</span>` : ""}
        </span>
        <span class="obra-avanco">
          <span class="obra-pct">${pct}%</span>
          ${barra(pct)}
          <span class="obra-quando">${ultima ? `Última foto ${quando(ultima.criada_em)}` : "Sem fotos ainda"}</span>
        </span>
      </a>
    </li>`;
}

function camposObra(obra = {}) {
  return `
    <label class="campo-rotulo" for="o-nome">Nome da obra</label>
    <input class="campo" id="o-nome" name="nome" required value="${esc(obra.nome ?? "")}">
    <label class="campo-rotulo" for="o-cliente">Nome do cliente</label>
    <input class="campo" id="o-cliente" name="cliente_nome" required value="${esc(obra.cliente_nome ?? "")}">
    <label class="campo-rotulo" for="o-endereco">Endereço <span class="opcional">(opcional)</span></label>
    <input class="campo" id="o-endereco" name="endereco" value="${esc(obra.endereco ?? "")}">
    <div class="campos-lado">
      <div>
        <label class="campo-rotulo" for="o-inicio">Início <span class="opcional">(opcional)</span></label>
        <input class="campo" id="o-inicio" name="inicio" type="date" value="${obra.inicio ?? ""}">
      </div>
      <div>
        <label class="campo-rotulo" for="o-entrega">Entrega prevista <span class="opcional">(opcional)</span></label>
        <input class="campo" id="o-entrega" name="entrega" type="date" value="${obra.entrega ?? ""}">
      </div>
    </div>`;
}

function lerCamposObra(form) {
  const dados = Object.fromEntries(new FormData(form));
  return {
    nome: dados.nome.trim(),
    cliente_nome: dados.cliente_nome.trim(),
    endereco: dados.endereco.trim() || null,
    inicio: dados.inicio || null,
    entrega: dados.entrega || null
  };
}

function telaNova() {
  casca(`
    <div class="estreito">
      <a href="#/obras" class="voltar">${ICONES.voltar}Obras</a>
      <h1 class="titulo">Nova obra</h1>
      <form id="form-obra">
        ${camposObra()}
        <fieldset class="opcoes">
          <legend class="campo-rotulo">Etapas</legend>
          <label class="opcao"><input type="radio" name="modelo" value="reforma" checked><span><strong>Reforma</strong>${MODELOS_ETAPAS.reforma.map(e => e.nome).join(", ")}</span></label>
          <label class="opcao"><input type="radio" name="modelo" value="construcao"><span><strong>Construção</strong>${MODELOS_ETAPAS.construcao.length} etapas, da fundação ao acabamento</span></label>
        </fieldset>
        <p class="dica-campo">Depois de criar, dá para renomear, tirar ou acrescentar etapas.</p>
        <div class="acoes"><button class="botao botao-principal">Criar obra</button></div>
      </form>
    </div>`);

  const form = document.getElementById("form-obra");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const modelo = new FormData(form).get("modelo");
    let obra;
    await ocupar(form.querySelector(".botao-principal"), async () => {
      obra = exigir(await supabase.from("obras").insert(lerCamposObra(form)).select("id").single());
      exigir(await supabase.from("etapas").insert(
        MODELOS_ETAPAS[modelo].map((etapa, ordem) => ({ obra_id: obra.id, ordem, ...etapa }))
      ));
    });
    mostrarAviso("Obra criada");
    ir(`#/obra/${obra.id}`);
  });
}

function textoEtapa(etapa) {
  if (etapa.progresso === 100) return "Pronta";
  return etapa.progresso === 0 ? "A fazer" : `${etapa.progresso}%`;
}

function linkCliente(obra) {
  return new URL(`cliente.html?t=${obra.token_cliente}`, location.href).href;
}

async function telaObra(obra) {
  const pct = percentual(obra.etapas);
  const novas = naoLidos(obra);

  casca(`
    <a href="#/obras" class="voltar">${ICONES.voltar}Obras</a>
    <div class="obra-cabeca">
      <h1 class="titulo">${esc(obra.nome)}</h1>
      <p class="obra-dados">${esc(obra.cliente_nome)}${obra.endereco ? `<br>${esc(obra.endereco)}` : ""}</p>
      <div class="avanco avanco-medio">
        <span class="avanco-num">${pct}<small>%</small></span>
        <p>${textoFalta(obra.etapas, obra.entrega)}</p>
      </div>
      ${barra(pct)}
      <div class="acoes">
        <a class="botao botao-principal" href="#/obra/${obra.id}/postar">${ICONES.camera}Postar fotos</a>
        <button class="botao botao-secundario" id="enviar-link">${ICONES.link}Enviar link ao cliente</button>
      </div>
      <p class="links-obra">
        <a class="link-discreto" href="${linkCliente(obra)}" target="_blank" rel="noopener">Ver como o cliente vê</a>
        <a class="link-discreto" href="#/obra/${obra.id}/editar">Editar obra e etapas</a>
      </p>
      ${novas.length ? `<p class="aviso-mensagens">${textoMensagens(novas.length)}. Estão destacadas nas atualizações abaixo.</p>` : ""}
    </div>

    <div class="obra-colunas">
      <section aria-labelledby="t-etapas">
        <h2 class="subtitulo" id="t-etapas">Etapas</h2>
        <ol class="etapas">
          ${obra.etapas.map(etapa => `
            <li class="etapa is-${estadoEtapa(etapa)}">
              <div class="etapa-linha">
                <span class="etapa-nome">${esc(etapa.nome)}</span>
                <span class="etapa-estado">${textoEtapa(etapa)}</span>
              </div>
              ${barra(etapa.progresso)}
            </li>`).join("")}
        </ol>
      </section>
      <section aria-labelledby="t-atualizacoes">
        <h2 class="subtitulo" id="t-atualizacoes">Atualizações</h2>
        ${feed(obra.atualizacoes, obra.etapas, "profissional")}
      </section>
    </div>`);

  document.getElementById("enviar-link").addEventListener("click", () => abrirEnviarLink(obra));
  ligarFotos(app, obra.atualizacoes);
  ligarComentarios(app, obra.atualizacoes, async (atualizacao, texto) => exigir(
    await supabase.from("comentarios")
      .insert({ atualizacao_id: atualizacao.id, do_cliente: false, autor: perfil.nome, texto, lido: true })
      .select().single()
  ));
  canalObra = ouvirComentarios(obra.token_cliente, app, obra.atualizacoes, async comentario => {
    if (!comentario.do_cliente) return;
    mostrarAviso(`Mensagem nova de ${comentario.autor}`);
    exigir(await supabase.from("comentarios").update({ lido: true }).eq("id", comentario.id));
  });
  if (novas.length) {
    exigir(await supabase.from("comentarios").update({ lido: true }).in("id", novas.map(c => c.id)));
  }

  app.querySelectorAll("[data-apagar]").forEach(botao => botao.addEventListener("click", async () => {
    const atualizacao = obra.atualizacoes[botao.dataset.apagar];
    if (!confirm("Apagar esta atualização e as fotos dela? O cliente deixa de ver.")) return;
    await ocupar(botao, async () => {
      exigir(await supabase.storage.from("fotos").remove(atualizacao.fotos.map(f => f.caminho)));
      exigir(await supabase.from("atualizacoes").delete().eq("id", atualizacao.id));
    });
    mostrarAviso("Atualização apagada");
    rotear();
  }));
}

function abrirEnviarLink(obra) {
  const link = linkCliente(obra);
  const mensagem = `Oi, ${obra.cliente_nome.split(" ")[0]}! Por este link você acompanha a obra ${obra.nome}, com as fotos de cada etapa: ${link}`;
  janela.innerHTML = `
    <div class="janela-corpo">
      <div class="janela-cabeca">
        <h2 class="subtitulo">Enviar link ao cliente</h2>
        <button type="button" class="botao-icone" id="fechar-janela" aria-label="Fechar">${ICONES.fechar}</button>
      </div>
      <p class="janela-texto">${esc(obra.cliente_nome)} vê as fotos e o andamento da obra por este link, sem criar conta. Quem tiver o link consegue ver, então mande só para o cliente.</p>
      <label class="campo-rotulo" for="campo-link">Link da obra</label>
      <input class="campo" id="campo-link" value="${link}" readonly>
      <div class="acoes">
        <button type="button" class="botao botao-principal" id="copiar-link">Copiar link</button>
        <a class="botao botao-secundario" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(mensagem)}">Enviar pelo WhatsApp</a>
      </div>
    </div>`;
  document.getElementById("fechar-janela").addEventListener("click", () => janela.close());
  document.getElementById("copiar-link").addEventListener("click", async () => {
    await navigator.clipboard.writeText(link);
    janela.close();
    mostrarAviso("Link copiado");
  });
  janela.showModal();
}

function abrirAvisarCliente(obra, etapa, pct) {
  const mensagem = `Oi, ${obra.cliente_nome.split(" ")[0]}! Tem foto nova da obra ${obra.nome}, na etapa ${etapa.nome}. A obra está ${pct}% concluída. Veja aqui: ${linkCliente(obra)}`;
  janela.innerHTML = `
    <div class="janela-corpo">
      <div class="janela-cabeca">
        <h2 class="subtitulo">Atualização publicada</h2>
        <button type="button" class="botao-icone" id="fechar-janela" aria-label="Fechar">${ICONES.fechar}</button>
      </div>
      <p class="janela-texto">${esc(obra.cliente_nome)} já pode ver, mas não recebe aviso automático. Mande uma mensagem com o link da obra.</p>
      <div class="acoes">
        <a class="botao botao-principal" id="avisar-cliente" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(mensagem)}">Avisar cliente pelo WhatsApp</a>
        <button type="button" class="botao botao-secundario" id="avisar-depois">Agora não</button>
      </div>
    </div>`;
  ["fechar-janela", "avisar-cliente", "avisar-depois"].forEach(id =>
    document.getElementById(id).addEventListener("click", () => janela.close()));
  janela.showModal();
}

async function reduzirFoto(arquivo) {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO_FOTO / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  tela.getContext("2d").drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();
  return new Promise(resolve => tela.toBlob(resolve, "image/jpeg", 0.82));
}

function telaPostar(obra) {
  const emAndamento = obra.etapas.findIndex(e => e.progresso < 100);
  const inicial = emAndamento === -1 ? obra.etapas.length - 1 : emAndamento;
  const escolhidas = [];
  let etapaEscolhida = inicial;

  casca(`
    <div class="estreito">
      <a href="#/obra/${obra.id}" class="voltar">${ICONES.voltar}${esc(obra.nome)}</a>
      <h1 class="titulo">Postar fotos</h1>
      <form id="form-post" class="postar">
        <fieldset>
          <legend class="campo-rotulo">Etapa</legend>
          <div class="escolha-etapas">
            ${obra.etapas.map((etapa, i) => `
              <label class="escolha-etapa">
                <input type="radio" name="etapa" value="${i}" ${i === inicial ? "checked" : ""}>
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
          <label class="campo-rotulo" for="campo-texto">O que foi feito <span class="opcional">(opcional)</span></label>
          <textarea class="campo" id="campo-texto" rows="3"></textarea>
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
    impacto.textContent = pctDepois === pctAntes ? `A obra continua em ${pctAntes}%.` : `A obra passa de ${pctAntes}% para ${pctDepois}%.`;
  };

  const escolherEtapa = i => {
    etapaEscolhida = i;
    campoProgresso.value = obra.etapas[i].progresso;
    atualizarImpacto();
  };

  const desenharPrevias = () => {
    document.getElementById("previas").innerHTML = escolhidas.map((foto, i) => `
      <div class="previa">
        <img src="${foto.previa}" alt="Foto ${i + 1}">
        <button type="button" class="previa-remover" data-i="${i}" aria-label="Remover foto ${i + 1}">${ICONES.fechar}</button>
      </div>`).join("");
    document.querySelectorAll(".previa-remover").forEach(b => b.addEventListener("click", () => {
      URL.revokeObjectURL(escolhidas[b.dataset.i].previa);
      escolhidas.splice(Number(b.dataset.i), 1);
      desenharPrevias();
    }));
    publicar.disabled = escolhidas.length === 0;
    dica.hidden = escolhidas.length > 0;
  };

  document.querySelectorAll('input[name="etapa"]').forEach(r => r.addEventListener("change", () => escolherEtapa(Number(r.value))));
  campoProgresso.addEventListener("input", atualizarImpacto);
  document.getElementById("campo-fotos").addEventListener("change", e => {
    escolhidas.push(...[...e.target.files].map(arquivo => ({ arquivo, previa: URL.createObjectURL(arquivo) })));
    e.target.value = "";
    desenharPrevias();
  });

  document.getElementById("form-post").addEventListener("submit", async e => {
    e.preventDefault();
    const etapa = obra.etapas[etapaEscolhida];
    const texto = document.getElementById("campo-texto").value.trim();
    const id = crypto.randomUUID();
    const enviadas = [];
    publicar.disabled = true;

    try {
      for (const [i, foto] of escolhidas.entries()) {
        publicar.textContent = `Enviando foto ${i + 1} de ${escolhidas.length}`;
        const caminho = `${obra.id}/${id}/${i}.jpg`;
        exigir(await supabase.storage.from("fotos").upload(caminho, await reduzirFoto(foto.arquivo), { contentType: "image/jpeg" }));
        enviadas.push(caminho);
      }
      publicar.textContent = "Publicando";
      exigir(await supabase.from("atualizacoes").insert({ id, obra_id: obra.id, etapa_id: etapa.id, texto: texto || null }));
      exigir(await supabase.from("fotos").insert(enviadas.map((caminho, ordem) => ({ atualizacao_id: id, caminho, ordem }))));
      exigir(await supabase.from("etapas").update({ progresso: Number(campoProgresso.value) }).eq("id", etapa.id));
    } catch (erro) {
      // Uma falha no meio (sinal fraco na obra) deixaria fotos soltas ou uma atualização sem fotos.
      // Desfaz o que subiu; o formulário continua preenchido para tentar de novo.
      await supabase.from("atualizacoes").delete().eq("id", id);
      if (enviadas.length) await supabase.storage.from("fotos").remove(enviadas);
      publicar.textContent = "Publicar atualização";
      publicar.disabled = false;
      throw erro;
    }

    escolhidas.forEach(foto => URL.revokeObjectURL(foto.previa));
    ir(`#/obra/${obra.id}`);
    const progresso = Number(campoProgresso.value);
    abrirAvisarCliente(obra, etapa, percentual(obra.etapas.map(e => e === etapa ? { ...e, progresso } : e)));
  });

  escolherEtapa(inicial);
}

function telaEditar(obra) {
  const etapas = obra.etapas.map(({ id, nome, peso, progresso }) => ({ id, nome, peso, progresso }));

  casca(`
    <div class="estreito">
      <a href="#/obra/${obra.id}" class="voltar">${ICONES.voltar}${esc(obra.nome)}</a>
      <h1 class="titulo">Editar obra</h1>
      <form id="form-editar">
        ${camposObra(obra)}
        <fieldset class="editor">
          <legend class="campo-rotulo">Etapas</legend>
          <p class="dica-campo">O peso diz quanto a etapa conta no total da obra. O % é quanto dela já está pronto.</p>
          <ol class="editor-etapas" id="editor-etapas"></ol>
          <button type="button" class="botao botao-secundario botao-pequeno" id="adicionar-etapa">${ICONES.mais}Adicionar etapa</button>
        </fieldset>
        <div class="acoes"><button class="botao botao-principal">Salvar</button></div>
      </form>
      <button class="link-discreto" id="apagar-obra">Apagar obra</button>
    </div>`);

  const lista = document.getElementById("editor-etapas");
  const desenhar = () => {
    lista.innerHTML = etapas.map((etapa, i) => `
      <li class="editor-etapa">
        <label class="visualmente-oculto" for="et-nome-${i}">Nome da etapa ${i + 1}</label>
        <input class="campo editor-nome" id="et-nome-${i}" data-i="${i}" data-campo="nome" required value="${esc(etapa.nome)}">
        <label class="editor-numero">Peso
          <input class="campo" type="number" inputmode="numeric" min="1" max="100" required data-i="${i}" data-campo="peso" value="${etapa.peso}">
        </label>
        <label class="editor-numero">% pronto
          <input class="campo" type="number" inputmode="numeric" min="0" max="100" required data-i="${i}" data-campo="progresso" value="${etapa.progresso}">
        </label>
        <button type="button" class="botao-icone" data-remover="${i}" aria-label="Tirar a etapa ${esc(etapa.nome)}" ${etapas.length === 1 ? "disabled" : ""}>${ICONES.fechar}</button>
      </li>`).join("");
  };

  lista.addEventListener("input", e => {
    const { i, campo } = e.target.dataset;
    etapas[i][campo] = campo === "nome" ? e.target.value : Number(e.target.value);
  });
  lista.addEventListener("click", e => {
    const botao = e.target.closest("[data-remover]");
    if (!botao) return;
    etapas.splice(Number(botao.dataset.remover), 1);
    desenhar();
  });
  document.getElementById("adicionar-etapa").addEventListener("click", () => {
    etapas.push({ id: crypto.randomUUID(), nome: "", peso: 10, progresso: 0 });
    desenhar();
    lista.querySelector(`#et-nome-${etapas.length - 1}`).focus();
  });

  const form = document.getElementById("form-editar");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const removidas = obra.etapas.filter(antiga => !etapas.some(e => e.id === antiga.id)).map(e => e.id);
    await ocupar(form.querySelector(".acoes .botao-principal"), async () => {
      exigir(await supabase.from("obras").update(lerCamposObra(form)).eq("id", obra.id));
      if (removidas.length) exigir(await supabase.from("etapas").delete().in("id", removidas));
      exigir(await supabase.from("etapas").upsert(
        etapas.map((etapa, ordem) => ({ ...etapa, nome: etapa.nome.trim(), obra_id: obra.id, ordem }))
      ));
    });
    mostrarAviso("Obra salva");
    ir(`#/obra/${obra.id}`);
  });

  document.getElementById("apagar-obra").addEventListener("click", async e => {
    if (!confirm(`Apagar a obra "${obra.nome}"? Etapas, fotos e mensagens somem de vez, e o link do cliente para de funcionar.`)) return;
    const caminhos = obra.atualizacoes.flatMap(a => a.fotos).map(f => f.caminho);
    await ocupar(e.currentTarget, async () => {
      // As fotos vão antes: a regra do armazenamento só deixa apagar enquanto a obra existe.
      if (caminhos.length) exigir(await supabase.storage.from("fotos").remove(caminhos));
      exigir(await supabase.from("obras").delete().eq("id", obra.id));
    });
    mostrarAviso("Obra apagada");
    ir("#/obras");
  });

  desenhar();
}

async function rotear() {
  window.scrollTo(0, 0);
  if (canalObra) {
    supabase.removeChannel(canalObra);
    canalObra = null;
  }
  const { data: { session } } = await supabase.auth.getSession();
  usuario = session?.user ?? null;
  if (!usuario) return location.hash === "#/senha" ? telaPedirLink() : telaEntrar();
  if (redefinindoSenha) return telaNovaSenha();

  perfil ??= exigir(await supabase.from("perfis").select().eq("id", usuario.id).maybeSingle());
  const [, tela, id, acao] = location.hash.replace(/^#/, "").split("/");
  if (!perfil || tela === "perfil") return telaPerfil();
  if (tela === "nova") return telaNova();

  if (tela === "obra") {
    const obra = await carregarObra(id);
    if (!obra) return ir("#/obras");
    if (acao === "postar") telaPostar(obra);
    else if (acao === "editar") telaEditar(obra);
    else await telaObra(obra);
  } else {
    await telaObras();
  }
}

if (linkRecusado) history.replaceState(null, "", "#/senha");
window.addEventListener("hashchange", rotear);
rotear();
