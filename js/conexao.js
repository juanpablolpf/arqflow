import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const URL_PROJETO = "https://ncziwoaknmzrybhkhask.supabase.co";
// A chave publicável fica no código de propósito: quem protege os dados são as regras do banco
// (supabase/migracoes), não o sigilo desta chave.
const CHAVE_PUBLICAVEL = "sb_publishable_nBphXzHKlzRat5w3JfNvdQ_Og568j5T";

// O createClient apaga o # do endereço ao ler o link do e-mail, então o retorno é guardado antes.
const retorno = new URLSearchParams(location.hash.slice(1));
export const veioRedefinirSenha = retorno.get("type") === "recovery";
export const linkRecusado = retorno.has("error_code");

export const supabase = createClient(URL_PROJETO, CHAVE_PUBLICAVEL);

export function urlFoto(caminho) {
  return `${URL_PROJETO}/storage/v1/object/public/fotos/${caminho}`;
}
