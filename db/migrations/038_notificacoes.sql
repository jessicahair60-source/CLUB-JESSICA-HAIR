-- Notificações push + rastreios salvos + quem instalou o app (pedido da Jessica em 13/12/2026).
alter table users add column if not exists app_instalado_em timestamptz;

create table if not exists push_assinaturas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  aparelho text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_assinaturas_user_idx on push_assinaturas(user_id);

-- Quantos rastreios a cliente quiser acompanhar; o servidor confere e avisa quando andar.
create table if not exists rastreios_salvos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  codigo text not null,
  ultimo_evento text,
  ultimo_status text,
  entregue boolean not null default false,
  verificado_em timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, codigo)
);
create index if not exists rastreios_salvos_user_idx on rastreios_salvos(user_id);
