-- Cada atualização junta uma etapa, um texto e várias fotos, como no protótipo.
-- As datas por etapa saem: a tela mostra só o andamento e a entrega da obra.

alter table etapas drop column inicio, drop column fim;

drop function obra_do_cliente(uuid);
drop table fotos;

create table atualizacoes (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references obras on delete cascade,
  etapa_id uuid references etapas on delete set null,
  texto text,
  criada_em timestamptz not null default now()
);

create table fotos (
  id uuid primary key default gen_random_uuid(),
  atualizacao_id uuid not null references atualizacoes on delete cascade,
  caminho text not null,
  ordem int not null default 0
);

alter table atualizacoes enable row level security;
alter table fotos enable row level security;

create policy "dono gerencia atualizacoes" on atualizacoes for all to authenticated
  using (obra_id in (select id from obras where dono = auth.uid()))
  with check (obra_id in (select id from obras where dono = auth.uid()));

create policy "dono gerencia fotos" on fotos for all to authenticated
  using (atualizacao_id in (
    select a.id from atualizacoes a join obras o on o.id = a.obra_id where o.dono = auth.uid()
  ))
  with check (atualizacao_id in (
    select a.id from atualizacoes a join obras o on o.id = a.obra_id where o.dono = auth.uid()
  ));

create function obra_do_cliente(token uuid)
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
        ), '[]'::json)
      ) order by a.criada_em desc)
      from atualizacoes a where a.obra_id = o.id
    ), '[]'::json)
  )
  from obras o
  left join perfis p on p.id = o.dono
  where o.token_cliente = token;
$$;

revoke execute on function obra_do_cliente(uuid) from public;
grant execute on function obra_do_cliente(uuid) to anon, authenticated;
