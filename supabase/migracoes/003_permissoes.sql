-- Este projeto não dá acesso automático às tabelas novas. Só quem está logado ganha acesso,
-- e as políticas de RLS (001 e 002) limitam cada um às próprias obras.
-- O cliente sem login não precisa de nada aqui: ele lê pela função obra_do_cliente.

grant usage on schema public to authenticated;
grant select, insert, update, delete on perfis, obras, etapas, atualizacoes, fotos to authenticated;
