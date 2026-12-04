create table comentarios (
  id uuid primary key default gen_random_uuid(),
  atualizacao_id uuid not null references atualizacoes on delete cascade,
  do_cliente boolean not null,
  autor text not null,
  texto text not null check (char_length(texto) between 1 and 1000),
  lido boolean not null default false,
  criado_em timestamptz not null default now()
);

alter table comentarios enable row level security;

create policy "dono gerencia comentarios" on comentarios for all to authenticated
  using (atualizacao_id in (
    select a.id from atualizacoes a join obras o on o.id = a.obra_id where o.dono = auth.uid()
  ))
  with check (atualizacao_id in (
    select a.id from atualizacoes a join obras o on o.id = a.obra_id where o.dono = auth.uid()
  ));

grant select, insert, update, delete on comentarios to authenticated;

-- O cliente não tem login: comenta pelo token do link, e só numa atualização daquela obra.
-- O autor vem do cadastro da obra, não do que o cliente digita.
create function comentar_como_cliente(token_obra uuid, atualizacao uuid, mensagem text)
returns json
language sql
volatile
security definer
set search_path = public
as $$
  insert into comentarios (atualizacao_id, do_cliente, autor, texto)
  select a.id, true, o.cliente_nome, trim(mensagem)
  from atualizacoes a
  join obras o on o.id = a.obra_id
  where a.id = atualizacao and o.token_cliente = token_obra
  returning json_build_object('autor', autor, 'texto', texto, 'do_cliente', do_cliente, 'criado_em', criado_em);
$$;

revoke execute on function comentar_como_cliente(uuid, uuid, text) from public;
grant execute on function comentar_como_cliente(uuid, uuid, text) to anon, authenticated;

create or replace function obra_do_cliente(token uuid)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'nome', o.nome,
    'cliente_nome', o.cliente_nome,
    'endereco', o.endereco,
    'inicio', o.inicio,
    'entrega', o.entrega,
    'profissional', json_build_object('nome', p.nome, 'escritorio', p.escritorio, 'whatsapp', p.whatsapp),
    'etapas', coalesce((
      select json_agg(json_build_object('id', e.id, 'nome', e.nome, 'peso', e.peso, 'progresso', e.progresso) order by e.ordem)
      from etapas e where e.obra_id = o.id
    ), '[]'::json),
    'atualizacoes', coalesce((
      select json_agg(json_build_object(
        'id', a.id,
        'etapa_id', a.etapa_id,
        'texto', a.texto,
        'criada_em', a.criada_em,
        'fotos', coalesce((
          select json_agg(json_build_object('caminho', f.caminho) order by f.ordem)
          from fotos f where f.atualizacao_id = a.id
        ), '[]'::json),
        'comentarios', coalesce((
          select json_agg(json_build_object('autor', c.autor, 'texto', c.texto, 'do_cliente', c.do_cliente, 'criado_em', c.criado_em) order by c.criado_em)
          from comentarios c where c.atualizacao_id = a.id
        ), '[]'::json)
      ) order by a.criada_em desc)
      from atualizacoes a where a.obra_id = o.id
    ), '[]'::json)
  )
  from obras o
  left join perfis p on p.id = o.dono
  where o.token_cliente = token;
$$;
