-- Favoritos (Jessica, 11/12/2026): a cliente salva produtos da loja com um coração.
create table favorites (
  user_id uuid not null references users(id) on delete cascade,
  product_id bigint not null,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
