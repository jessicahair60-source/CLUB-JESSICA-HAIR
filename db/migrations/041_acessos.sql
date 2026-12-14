-- Registro de telas acessadas por cliente (pedido da Jessica, 13/12/2026).
create table if not exists acessos (
  id bigint generated always as identity primary key,
  user_id uuid not null references users(id) on delete cascade,
  tela text not null,
  caminho text not null,
  created_at timestamptz not null default now()
);
create index if not exists acessos_user_idx on acessos (user_id, created_at desc);
