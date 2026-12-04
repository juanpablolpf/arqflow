import { supabase, urlFoto } from "./conexao.js";
import { esc, exigir, iniciais, percentual, estadoEtapa, barra, quando, textoFalta, mostrarAviso, feed, ligarFotos, ligarComentarios, ouvirComentarios } from "./comum.js";

const app = document.getElementById("app");
const FORMATO_TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function numeroWhatsapp(numero) {
  const digitos = numero.replace(/\D/g, "");
  return digitos.length <= 11 ? "55" + digitos : digitos;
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
            : "Ainda não começou";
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
      <p class="predio-legenda">Cada andar é uma etapa da obra, de baixo para cima. Quanto mais alto o andar, mais a etapa pesa no total. Tracejado: ainda não começou.</p>
    </div>`;
}

function telaCliente(obra) {
  const pct = percentual(obra.etapas);
  const ultima = obra.atualizacoes[0];
  const { profissional } = obra;
  const assinatura = profissional.escritorio ?? profissional.nome;
  const primeiroNome = profissional.nome.split(" ")[0];
  const etapaDaUltima = ultima && obra.etapas.find(e => e.id === ultima.etapa_id);
  document.title = `${obra.nome} | Acompanhamento da obra`;

  app.innerHTML = `
    <header class="cliente-topo">
      <div class="cliente-largura cliente-marca">
        <span class="monograma">${esc(iniciais(assinatura))}</span>
        <span class="cliente-empresa">${esc(assinatura)}</span>
      </div>
    </header>
    <main class="cliente-largura cliente">
      <p class="saudacao">Olá, ${esc(obra.cliente_nome.split(" ")[0])}</p>
      <p class="saudacao-texto">Esta é a página da sua obra. Cada etapa e cada foto nova aparecem aqui.</p>
      ${ultima ? `<img class="cliente-foto" src="${urlFoto(ultima.fotos[0].caminho)}" alt="Foto mais recente da obra">` : ""}
      <h1 class="titulo">${esc(obra.nome)}</h1>
      ${obra.endereco ? `<p class="obra-dados">${esc(obra.endereco)}</p>` : ""}
      <div class="avanco avanco-grande">
        <span class="avanco-num">${pct}<small>%</small></span>
        <p><strong>da obra concluída.</strong> ${textoFalta(obra.etapas, obra.entrega)}</p>
      </div>
      ${barra(pct)}
      ${ultima ? `<p class="cliente-ultima">Última atualização ${quando(ultima.criada_em)}${etapaDaUltima ? `, em ${esc(etapaDaUltima.nome)}` : ""}.</p>` : ""}
      <div class="responsavel">
        <span class="avatar avatar-grande">${esc(iniciais(profissional.nome))}</span>
        <div class="responsavel-texto">
          <strong>${esc(profissional.nome)}</strong>
          <span>Responsável pela obra</span>
        </div>
        ${profissional.whatsapp ? `
          <a class="botao botao-secundario botao-pequeno" target="_blank" rel="noopener"
            href="https://wa.me/${numeroWhatsapp(profissional.whatsapp)}?text=${encodeURIComponent(`Oi, ${primeiroNome}! Tenho uma dúvida sobre a obra ${obra.nome}.`)}">Falar com ${esc(primeiroNome)}</a>` : ""}
      </div>

      <section class="cliente-secao" aria-labelledby="t-andamento">
        <h2 class="subtitulo" id="t-andamento">Andamento por etapa</h2>
        ${predio(obra.etapas)}
      </section>

      <section class="cliente-secao" aria-labelledby="t-fotos">
        <h2 class="subtitulo" id="t-fotos">Fotos da obra</h2>
        ${feed(obra.atualizacoes, obra.etapas, "cliente")}
      </section>
    </main>`;

  ligarFotos(app, obra.atualizacoes);
  ligarComentarios(app, obra.atualizacoes, async (atualizacao, mensagem) => {
    const comentario = exigir(await supabase.rpc("comentar_como_cliente", { token_obra: token, atualizacao: atualizacao.id, mensagem }));
    mostrarAviso(`Mensagem enviada. ${primeiroNome} responde por aqui.`);
    return comentario;
  });
  ouvirComentarios(token, app, obra.atualizacoes, comentario => mostrarAviso(`${comentario.autor} respondeu`));
}

const token = new URLSearchParams(location.search).get("t") ?? "";
const obra = FORMATO_TOKEN.test(token) ? exigir(await supabase.rpc("obra_do_cliente", { token })) : null;

if (obra) {
  telaCliente(obra);
} else {
  app.innerHTML = `<main class="estreito"><p class="vazio">Este link não abre nenhuma obra. Peça o link de novo a quem cuida da sua obra.</p></main>`;
}
