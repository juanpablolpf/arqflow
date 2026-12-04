import { supabase, urlFoto } from "./conexao.js";

const visor = document.getElementById("visor");
const aviso = document.getElementById("aviso");

const traco = d => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const ICONES = {
  voltar: traco("M15 5l-7 7 7 7"),
  camera: traco("M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"),
  link: traco("M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"),
  fechar: traco("M6 6l12 12M18 6L6 18"),
  mais: traco("M12 5v14M5 12h14")
};

export function esc(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function exigir({ data, error }) {
  if (error) throw error;
  return data;
}

export function iniciais(nome) {
  return nome.split(" ").filter(p => p.length > 2).slice(0, 2).map(p => p[0].toUpperCase()).join("");
}

export function percentual(etapas) {
  const total = etapas.reduce((soma, e) => soma + e.peso, 0);
  return Math.round(etapas.reduce((soma, e) => soma + e.peso * e.progresso, 0) / total);
}

export function estadoEtapa(etapa) {
  if (etapa.progresso === 100) return "feito";
  return etapa.progresso > 0 ? "atual" : "futuro";
}

export function barra(pct) {
  return `<div class="barra" role="img" aria-label="${pct}% concluído"><span style="width:${pct}%"></span></div>`;
}

export function quando(momento) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dia = new Date(momento);
  dia.setHours(0, 0, 0, 0);
  const dias = Math.round((hoje - dia) / 86400000);
  if (dias === 0) return "hoje";
  if (dias === 1) return "ontem";
  if (dias < 7) return `há ${dias} dias`;
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(dia).replace(".", "");
}

export function textoFalta(etapas, entrega) {
  const pct = percentual(etapas);
  if (pct === 100) return "Obra concluída.";
  const prazo = entrega
    ? `, prevista para ${new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(entrega + "T12:00:00"))}`
    : "";
  return `Faltam ${100 - pct}% para a entrega${prazo}.`;
}

export function mostrarAviso(texto) {
  aviso.textContent = texto;
  aviso.classList.add("visivel");
  clearTimeout(mostrarAviso.timer);
  mostrarAviso.timer = setTimeout(() => aviso.classList.remove("visivel"), 3600);
}

window.addEventListener("unhandledrejection", e => {
  const mensagem = e.reason?.message ?? String(e.reason);
  mostrarAviso(mensagem === "Failed to fetch"
    ? "Sem conexão com a internet. Confira o sinal e tente de novo."
    : `Não deu certo: ${mensagem}`);
});

export function feed(atualizacoes, etapas, modo) {
  if (!atualizacoes.length) {
    return `<p class="vazio">${modo === "cliente"
      ? "As primeiras fotos da obra aparecem aqui."
      : "Nenhuma atualização ainda. Poste as primeiras fotos para o cliente começar a acompanhar."}</p>`;
  }
  const nomeEtapa = id => etapas.find(e => e.id === id)?.nome ?? "Obra";
  return `<ol class="feed">${atualizacoes.map((a, i) => `
    <li class="post">
      <div class="post-meta">
        <span class="post-etapa">${esc(nomeEtapa(a.etapa_id))}</span>
        <time datetime="${a.criada_em}">${quando(a.criada_em)}</time>
      </div>
      ${a.texto ? `<p class="post-texto">${esc(a.texto)}</p>` : ""}
      <div class="fotos fotos-${Math.min(a.fotos.length, 3)}">
        ${a.fotos.slice(0, 3).map((foto, f) => `
          <button class="foto" data-post="${i}" data-foto="${f}" aria-label="Ampliar foto ${f + 1} de ${a.fotos.length}">
            <img src="${urlFoto(foto.caminho)}" alt="" loading="lazy">
            ${f === 2 && a.fotos.length > 3 ? `<span class="foto-mais">+${a.fotos.length - 3}</span>` : ""}
          </button>`).join("")}
      </div>
      <ul class="comentarios" data-post="${i}">${a.comentarios.map(comentarioHtml).join("")}</ul>
      <form class="comentar" data-post="${i}">
        <label class="visualmente-oculto" for="comentar-${i}">${modo === "cliente" ? "Comentar" : "Responder"}</label>
        <input class="campo" id="comentar-${i}" required maxlength="1000" autocomplete="off"
          placeholder="${modo === "cliente" ? "Pergunte ou comente sobre esta etapa" : "Responder ao cliente"}">
        <button class="botao botao-secundario botao-pequeno">Enviar</button>
      </form>
      ${modo === "profissional" ? `<button class="link-discreto" data-apagar="${i}">Apagar atualização</button>` : ""}
    </li>`).join("")}</ol>`;
}

function comentarioHtml(c) {
  return `
    <li class="comentario ${c.do_cliente ? "do-cliente" : ""} ${c.do_cliente && c.lido === false ? "nao-lido" : ""}" data-comentario="${c.id}">
      <span class="comentario-autor">${esc(c.autor)}</span>
      <time datetime="${c.criado_em}">${quando(c.criado_em)}</time>
      <p>${esc(c.texto)}</p>
    </li>`;
}

// Quem envia muda entre as páginas (o cliente pelo token, o profissional logado);
// enviar recebe a atualização e o texto e devolve o comentário salvo.
export function ligarComentarios(raiz, atualizacoes, enviar) {
  raiz.querySelectorAll(".comentar").forEach(form => form.addEventListener("submit", async e => {
    e.preventDefault();
    const campo = form.querySelector("input");
    const botao = form.querySelector("button");
    botao.disabled = true;
    try {
      const comentario = await enviar(atualizacoes[form.dataset.post], campo.value.trim());
      mostrarComentario(raiz, form.dataset.post, comentario);
      campo.value = "";
    } finally {
      botao.disabled = false;
    }
  }));
}

export function ligarFotos(raiz, atualizacoes) {
  raiz.querySelectorAll(".foto").forEach(botao => botao.addEventListener("click", () => {
    const fotos = atualizacoes[botao.dataset.post].fotos.map(f => urlFoto(f.caminho));
    abrirVisor(fotos, Number(botao.dataset.foto));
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

// A mensagem enviada por esta tela chega duas vezes: na resposta do envio e pelo canal.
function mostrarComentario(raiz, post, comentario) {
  if (raiz.querySelector(`[data-comentario="${comentario.id}"]`)) return false;
  raiz.querySelector(`.comentarios[data-post="${post}"]`).insertAdjacentHTML("beforeend", comentarioHtml(comentario));
  return true;
}

export function ouvirComentarios(token, raiz, atualizacoes, aoReceber) {
  return supabase.channel(`obra-${token}`)
    .on("broadcast", { event: "comentario" }, ({ payload }) => {
      const post = atualizacoes.findIndex(a => a.id === payload.atualizacao_id);
      // Atualização postada depois que a tela abriu: ainda não tem onde mostrar.
      if (post === -1) return;
      if (mostrarComentario(raiz, post, payload)) aoReceber(payload);
    })
    .subscribe();
}
