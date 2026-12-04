create table perfis (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  nome text not null,
  escritorio text,
  whatsapp text
);

create table obras (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  cliente_nome text not null,
  endereco text,
  inicio date,
  entrega date,
  token_cliente uuid not null unique default gen_random_uuid(),
  criada_em timestamptz not null default now()
);

create table etapas (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references obras on delete cascade,
  ordem int not null,
  nome text not null,
  peso int not null check (peso > 0),
  progresso int not null default 0 check (progresso between 0 and 100),
  inicio date,
  fim date
);

create table fotos (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references obras on delete cascade,
  etapa_id uuid references etapas on delete set null,
  caminho text not null,
  legenda text,
  criada_em timestamptz not null default now()
);

alter table perfis enable row level security;
alter table obras enable row level security;
alter table etapas enable row level security;
alter table fotos enable row level security;

create policy "cada um no seu perfil" on perfis for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "dono gerencia obras" on obras for all to authenticated
  using (dono = auth.uid()) with check (dono = auth.uid());

create policy "dono gerencia etapas" on etapas for all to authenticated
  using (obra_id in (select id from obras where dono = auth.uid()))
  with check (obra_id in (select id from obras where dono = auth.uid()));

create policy "dono gerencia fotos" on fotos for all to authenticated
  using (obra_id in (select id from obras where dono = auth.uid()))
  with check (obra_id in (select id from obras where dono = auth.uid()));

-- O cliente não tem login: o link dele carrega o token_cliente, e esta função é a
-- única porta de leitura sem login. Ela devolve só a obra daquele token.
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
      select json_agg(json_build_object(
        'id', e.id, 'nome', e.nome, 'peso', e.peso, 'progresso', e.progresso,
        'inicio', e.inicio, 'fim', e.fim
      ) order by e.ordem)
      from etapas e where e.obra_id = o.id
    ), '[]'::json),
    'fotos', coalesce((
      select json_agg(json_build_object(
        'etapa_id', f.etapa_id, 'caminho', f.caminho, 'legenda', f.legenda, 'criada_em', f.criada_em
      ) order by f.criada_em desc)
      from fotos f where f.obra_id = o.id
    ), '[]'::json)
  )
  from obras o
  left join perfis p on p.id = o.dono
  where o.token_cliente = token;
$$;

revoke execute on function obra_do_cliente(uuid) from public;
grant execute on function obra_do_cliente(uuid) to anon, authenticated;

-- Bucket público para o cliente abrir as fotos sem login. Sem política de select,
-- ninguém lista o bucket: só abre quem tem o caminho, que tem o id da obra.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "dono envia fotos" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] in (select id::text from public.obras where dono = auth.uid())
  );

create policy "dono apaga fotos" on storage.objects for delete to authenticated
  using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] in (select id::text from public.obras where dono = auth.uid())
  );
