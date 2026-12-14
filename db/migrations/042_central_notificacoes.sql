create table if not exists notificacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  categoria text not null default 'ofertas',
  titulo text not null,
  texto text not null,
  url text not null default '/',
  lida_em timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notificacoes_user_idx on notificacoes(user_id, created_at desc);
