-- Carrossel de banners da página inicial (Jessica, 13/12/2026), gerenciado no painel em "Banners".
-- A imagem vem de um envio (media_id) ou de um arquivo do próprio app (image_path, usado pelos 4 primeiros).
create table banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  media_id uuid references media(id) on delete set null,
  image_path text,
  link text not null,
  link_vip text,
  audience text not null default 'todas' check (audience in ('todas', 'gratuitas', 'vip')),
  position integer not null default 0,
  active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index banners_ordem on banners (position, created_at);

insert into banners (title, image_path, link, link_vip, audience, position) values
  ('Clube VIP Jessica Hair', '/inicio/banners/clube-vip.webp', '/vip', null, 'gratuitas', 1),
  ('Seja Influencer Jessica Hair', '/inicio/banners/influencer.webp', '/indicar', '/indicar', 'todas', 2),
  ('Descontos exclusivos', '/inicio/banners/descontos.webp', '/promocao', null, 'todas', 3),
  ('Sorteios exclusivos', '/inicio/banners/sorteios.webp', '/sorteios', null, 'todas', 4);
