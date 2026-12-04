-- Cada comentário novo é transmitido na hora para quem está com a obra aberta.
-- O canal tem o token do link no nome: só escuta quem já tem acesso à página da obra.

create function transmitir_comentario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform realtime.send(
    jsonb_build_object(
      'id', new.id,
      'atualizacao_id', new.atualizacao_id,
      'autor', new.autor,
      'texto', new.texto,
      'do_cliente', new.do_cliente,
      'criado_em', new.criado_em
    ),
    'comentario',
    'obra-' || (select o.token_cliente from obras o join atualizacoes a on a.obra_id = o.id where a.id = new.atualizacao_id),
    false
  );
  return new;
end;
$$;

create trigger transmitir_comentario
  after insert on comentarios
  for each row execute function transmitir_comentario();

-- O id passa a ir junto para a página não mostrar duas vezes a mensagem que ela mesma enviou.
create or replace function comentar_como_cliente(token_obra uuid, atualizacao uuid, mensagem text)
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
  returning json_build_object('id', id, 'autor', autor, 'texto', texto, 'do_cliente', do_cliente, 'criado_em', criado_em);
$$;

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
          select json_agg(json_build_object('id', c.id, 'autor', c.autor, 'texto', c.texto, 'do_cliente', c.do_cliente, 'criado_em', c.criado_em) order by c.criado_em)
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
