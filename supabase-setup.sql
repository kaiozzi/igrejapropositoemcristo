-- Execute no SQL Editor do Supabase. Este script nao inclui credenciais.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'unit',
  unit_id text,
  unit_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists role text not null default 'unit';
alter table public.profiles add column if not exists unit_id text;
alter table public.profiles add column if not exists unit_ids text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin', 'unit', 'teacher', 'student'));
alter table public.profiles drop constraint if exists profiles_units_check;
alter table public.profiles add constraint profiles_units_check check (
  (role = 'admin' and unit_id in ('all') or unit_id is null) or
  (role = 'unit' and unit_id in ('santa-luzia', 'lafaiete', 'gw') and unit_ids <@ array['santa-luzia', 'lafaiete', 'gw']) or
  (role in ('teacher', 'student') and unit_id is null and unit_ids = '{}')
);

create table if not exists public.diario_obra_config (
  id text primary key default 'main', title text, subtitle text, main_text text,
  info_title text, info_text text, message_title text, message_text text,
  financial_title text, financial_text text, campaign_title text, campaign_text text,
  pix_key text, pix_receiver text, pix_bank text, pix_qrcode_url text,
  bi_title text, bi_description text, bi_url text, bi_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint diario_obra_config_singleton check (id = 'main')
);
create table if not exists public.diario_obra_media (
  id uuid primary key default gen_random_uuid(), type text not null default 'photo',
  title text, description text, image_url text, youtube_url text, thumbnail_url text,
  sort_order integer not null default 0, active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint diario_obra_media_type_check check (type in ('photo', 'video'))
);
create table if not exists public.departamentos (
  id uuid primary key default gen_random_uuid(), name text not null, description text,
  cover_image_url text, sort_order integer not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.boletins add column if not exists unit_id text;
alter table public.boletins add column if not exists active boolean not null default true;
alter table public.boletins add column if not exists sort_order integer not null default 0;
alter table public.programacoes add column if not exists unit_id text;
alter table public.programacoes add column if not exists active boolean not null default true;
alter table public.programacoes add column if not exists sort_order integer not null default 0;
alter table public.boletins drop constraint if exists boletins_unit_id_check;
alter table public.programacoes drop constraint if exists programacoes_unit_id_check;
alter table public.boletins add constraint boletins_unit_id_check check (unit_id in ('santa-luzia', 'lafaiete', 'gw'));
alter table public.programacoes add constraint programacoes_unit_id_check check (unit_id in ('santa-luzia', 'lafaiete', 'gw'));
-- So nao avance se houver registros antigos sem unidade: atribua-os conscientemente primeiro.
alter table public.boletins alter column unit_id set not null;
alter table public.programacoes alter column unit_id set not null;

create index if not exists boletins_public_unit_order_idx on public.boletins (unit_id, active, sort_order, created_at desc);
create index if not exists programacoes_public_unit_order_idx on public.programacoes (unit_id, active, sort_order, created_at asc);
create index if not exists diario_obra_media_public_order_idx on public.diario_obra_media (active, sort_order, created_at desc);
create index if not exists departamentos_public_order_idx on public.departamentos (active, sort_order, created_at asc);
create index if not exists profiles_unit_ids_idx on public.profiles using gin (unit_ids);

create or replace function public.is_general_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
create or replace function public.can_manage_unit(target_unit text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_general_admin() or exists (
    select 1 from public.profiles where id = auth.uid() and role = 'unit' and target_unit = any(unit_ids)
  );
$$;

alter table public.profiles enable row level security;
alter table public.boletins enable row level security;
alter table public.programacoes enable row level security;
alter table public.diario_obra_config enable row level security;
alter table public.diario_obra_media enable row level security;
alter table public.departamentos enable row level security;

drop policy if exists profiles_read_own_or_general on public.profiles;
create policy profiles_read_own_or_general on public.profiles for select to authenticated using (id = auth.uid() or public.is_general_admin());
drop policy if exists boletins_public_read on public.boletins;
create policy boletins_public_read on public.boletins for select to anon, authenticated using (active = true or public.can_manage_unit(unit_id));
drop policy if exists boletins_manage_unit on public.boletins;
create policy boletins_manage_unit on public.boletins for all to authenticated using (public.can_manage_unit(unit_id)) with check (public.can_manage_unit(unit_id));
drop policy if exists programacoes_public_read on public.programacoes;
create policy programacoes_public_read on public.programacoes for select to anon, authenticated using (active = true or public.can_manage_unit(unit_id));
drop policy if exists programacoes_manage_unit on public.programacoes;
create policy programacoes_manage_unit on public.programacoes for all to authenticated using (public.can_manage_unit(unit_id)) with check (public.can_manage_unit(unit_id));

drop policy if exists diario_config_public_read on public.diario_obra_config;
create policy diario_config_public_read on public.diario_obra_config for select to anon, authenticated using (true);
drop policy if exists diario_config_general_manage on public.diario_obra_config;
create policy diario_config_general_manage on public.diario_obra_config for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());
drop policy if exists diario_media_public_read on public.diario_obra_media;
create policy diario_media_public_read on public.diario_obra_media for select to anon, authenticated using (active = true or public.is_general_admin());
drop policy if exists diario_media_general_manage on public.diario_obra_media;
create policy diario_media_general_manage on public.diario_obra_media for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());
drop policy if exists departamentos_public_read on public.departamentos;
create policy departamentos_public_read on public.departamentos for select to anon, authenticated using (active = true or public.is_general_admin());
drop policy if exists departamentos_general_manage on public.departamentos;
create policy departamentos_general_manage on public.departamentos for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());

-- IPEC Ensino: cursos, salas e matrículas. Execute este complemento junto com o restante do arquivo.
create table if not exists public.ensino_salas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  capacidade integer check (capacidade is null or capacidade > 0),
  ativa boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.ensino_cursos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  professor_id uuid references public.profiles(id) on delete set null,
  sala_id uuid references public.ensino_salas(id) on delete set null,
  dia_semana text,
  horario text,
  data_inicio date,
  data_fim date,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.ensino_matriculas (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references public.ensino_cursos(id) on delete cascade,
  aluno_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'ativo' check (status in ('ativo', 'concluido', 'cancelado')),
  created_at timestamptz not null default now(),
  unique (curso_id, aluno_id)
);
create index if not exists ensino_cursos_professor_idx on public.ensino_cursos(professor_id);
create index if not exists ensino_matriculas_aluno_idx on public.ensino_matriculas(aluno_id);

alter table public.ensino_salas enable row level security;
alter table public.ensino_cursos enable row level security;
alter table public.ensino_matriculas enable row level security;

drop policy if exists ensino_salas_admin on public.ensino_salas;
create policy ensino_salas_admin on public.ensino_salas for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());
drop policy if exists ensino_cursos_admin on public.ensino_cursos;
create policy ensino_cursos_admin on public.ensino_cursos for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());
drop policy if exists ensino_cursos_participantes on public.ensino_cursos;
create policy ensino_cursos_participantes on public.ensino_cursos for select to authenticated using (
  professor_id = auth.uid() or exists (select 1 from public.ensino_matriculas m where m.curso_id = id and m.aluno_id = auth.uid() and m.status = 'ativo')
);
drop policy if exists ensino_matriculas_admin on public.ensino_matriculas;
create policy ensino_matriculas_admin on public.ensino_matriculas for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());
drop policy if exists ensino_matriculas_proprias on public.ensino_matriculas;
create policy ensino_matriculas_proprias on public.ensino_matriculas for select to authenticated using (aluno_id = auth.uid());

-- Estrutura ampliada do Ensino: turmas por curso, materiais e mensagens privadas.
create table if not exists public.ensino_turmas (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references public.ensino_cursos(id) on delete cascade,
  nome text not null,
  descricao text,
  ativa boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.ensino_matriculas add column if not exists turma_id uuid references public.ensino_turmas(id) on delete set null;
create table if not exists public.ensino_conteudos (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references public.ensino_cursos(id) on delete cascade,
  turma_id uuid references public.ensino_turmas(id) on delete cascade,
  titulo text not null,
  descricao text,
  tipo text not null check (tipo in ('video', 'material', 'link')),
  url text not null,
  ordem integer not null default 0,
  publicado boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.ensino_mensagens (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references public.ensino_cursos(id) on delete cascade,
  aluno_id uuid not null references public.profiles(id) on delete cascade,
  professor_id uuid not null references public.profiles(id) on delete cascade,
  assunto text not null,
  mensagem text not null,
  lida_em timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ensino_turmas_curso_idx on public.ensino_turmas(curso_id);
create index if not exists ensino_conteudos_curso_idx on public.ensino_conteudos(curso_id, ordem);
create index if not exists ensino_mensagens_professor_idx on public.ensino_mensagens(professor_id, lida_em);

alter table public.ensino_turmas enable row level security;
alter table public.ensino_conteudos enable row level security;
alter table public.ensino_mensagens enable row level security;

drop policy if exists ensino_turmas_admin on public.ensino_turmas;
create policy ensino_turmas_admin on public.ensino_turmas for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());
drop policy if exists ensino_turmas_professor on public.ensino_turmas;
create policy ensino_turmas_professor on public.ensino_turmas for all to authenticated using (
  exists (select 1 from public.ensino_cursos c where c.id = curso_id and c.professor_id = auth.uid())
) with check (exists (select 1 from public.ensino_cursos c where c.id = curso_id and c.professor_id = auth.uid()));
drop policy if exists ensino_turmas_aluno on public.ensino_turmas;
create policy ensino_turmas_aluno on public.ensino_turmas for select to authenticated using (
  exists (select 1 from public.ensino_matriculas m where m.turma_id = id and m.aluno_id = auth.uid() and m.status = 'ativo')
);

drop policy if exists ensino_cursos_professor on public.ensino_cursos;
create policy ensino_cursos_professor on public.ensino_cursos for all to authenticated using (professor_id = auth.uid()) with check (professor_id = auth.uid());
drop policy if exists ensino_matriculas_professor on public.ensino_matriculas;
create policy ensino_matriculas_professor on public.ensino_matriculas for all to authenticated using (
  exists (select 1 from public.ensino_cursos c where c.id = curso_id and c.professor_id = auth.uid())
) with check (exists (select 1 from public.ensino_cursos c where c.id = curso_id and c.professor_id = auth.uid()));

drop policy if exists ensino_conteudos_admin on public.ensino_conteudos;
create policy ensino_conteudos_admin on public.ensino_conteudos for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());
drop policy if exists ensino_conteudos_professor on public.ensino_conteudos;
create policy ensino_conteudos_professor on public.ensino_conteudos for all to authenticated using (
  exists (select 1 from public.ensino_cursos c where c.id = curso_id and c.professor_id = auth.uid())
) with check (exists (select 1 from public.ensino_cursos c where c.id = curso_id and c.professor_id = auth.uid()));
drop policy if exists ensino_conteudos_aluno on public.ensino_conteudos;
create policy ensino_conteudos_aluno on public.ensino_conteudos for select to authenticated using (
  publicado and exists (select 1 from public.ensino_matriculas m where m.curso_id = ensino_conteudos.curso_id and m.aluno_id = auth.uid() and m.status = 'ativo')
);

drop policy if exists ensino_mensagens_admin on public.ensino_mensagens;
create policy ensino_mensagens_admin on public.ensino_mensagens for all to authenticated using (public.is_general_admin()) with check (public.is_general_admin());
drop policy if exists ensino_mensagens_aluno on public.ensino_mensagens;
create policy ensino_mensagens_aluno on public.ensino_mensagens for insert to authenticated with check (
  aluno_id = auth.uid() and exists (select 1 from public.ensino_matriculas m where m.curso_id = ensino_mensagens.curso_id and m.aluno_id = auth.uid() and m.status = 'ativo')
);
drop policy if exists ensino_mensagens_professor on public.ensino_mensagens;
create policy ensino_mensagens_professor on public.ensino_mensagens for select to authenticated using (professor_id = auth.uid());

-- Bucket e permissões para imagens do boletim.
insert into storage.buckets (id, name, public)
values ('boletins', 'boletins', true)
on conflict (id) do update set public = true;
drop policy if exists boletins_public_read on storage.objects;
create policy boletins_public_read on storage.objects for select to public using (bucket_id = 'boletins');
drop policy if exists boletins_admin_upload on storage.objects;
create policy boletins_admin_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'boletins' and exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'unit'))
);
drop policy if exists boletins_admin_update on storage.objects;
create policy boletins_admin_update on storage.objects for update to authenticated using (
  bucket_id = 'boletins' and exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'unit'))
);
drop policy if exists boletins_admin_delete on storage.objects;
create policy boletins_admin_delete on storage.objects for delete to authenticated using (
  bucket_id = 'boletins' and exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'unit'))
);
