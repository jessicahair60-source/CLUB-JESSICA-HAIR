-- Jessica Hair Club: estrutura completa do banco (etapas 1, 2 e 3).
-- Dinheiro sempre em centavos (inteiro). Datas sempre com fuso (timestamptz).
-- Nunca edite este arquivo depois de aplicado: crie 002_..., 003_...

create extension if not exists pgcrypto;

-- ───────────── Configurações gerais (valor da comissão, prazos, metas...) ─────────────
create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ───────────── Pessoas e acesso ─────────────
create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,                                  -- só dígitos, com DDD (ex.: 11987654321)
  cpf_hash text,                               -- hash do CPF (antifraude de contas duplicadas), nunca o CPF puro
  password_hash text not null,
  role text not null default 'cliente' check (role in ('cliente', 'atendente', 'admin')),
  referral_code text unique,                   -- código do link de indicação (só VIP usa)
  referred_by uuid references users(id),       -- quem indicou (gravado uma vez, no cadastro)
  terms_accepted_at timestamptz,
  privacy_accepted_at timestamptz,
  blocked_at timestamptz,
  deleted_at timestamptz,                      -- exclusão a pedido (LGPD): dados pessoais são anonimizados
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index users_email_unique on users (lower(email)) where deleted_at is null;
create unique index users_phone_unique on users (phone) where deleted_at is null and phone is not null;
create unique index users_cpf_unique on users (cpf_hash) where deleted_at is null and cpf_hash is not null;

create table sessions (
  id text primary key,                         -- hash SHA-256 do token (o token puro só fica no cookie)
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ip text,
  user_agent text
);
create index sessions_user on sessions (user_id);

create table password_resets (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────────── Assinatura VIP (etapa 2) ─────────────
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  provider text not null,                      -- ex.: mercadopago
  provider_subscription_id text,
  status text not null check (status in ('pendente', 'ativa', 'inadimplente', 'cancelada', 'encerrada')),
  amount_cents integer not null check (amount_cents > 0),
  current_period_end timestamptz,              -- benefícios valem até aqui
  next_charge_at timestamptz,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_subscription_id)
);
create index subscriptions_user on subscriptions (user_id, created_at desc);
-- No máximo uma assinatura viva por cliente.
create unique index subscriptions_one_live on subscriptions (user_id) where status in ('pendente', 'ativa', 'inadimplente');

create table payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references subscriptions(id),
  user_id uuid not null references users(id),
  provider text not null,
  provider_payment_id text not null,
  status text not null,                        -- aprovado | pendente | recusado | estornado | chargeback
  amount_cents integer not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_payment_id)       -- webhook repetido não duplica pagamento
);
create index payments_user on payments (user_id, created_at desc);

-- Todo aviso recebido de provedores (pagamento, loja) fica gravado uma única vez.
create table webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text,
  unique (provider, event_id)
);

-- ───────────── Arquivos enviados (fotos, vídeos, anexos) ─────────────
create table media (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('publico', 'privado')),  -- privado = anexo de suporte (só a equipe vê)
  path text not null unique,                   -- caminho relativo dentro de DATA_DIR/uploads
  original_name text,
  mime text not null,
  size_bytes integer not null,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);

-- ───────────── Manual de cuidados (etapa 1) ─────────────
create table manual_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  cover_media_id uuid references media(id) on delete set null,
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table manual_articles (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references manual_categories(id) on delete cascade,
  slug text not null,
  title text not null,
  summary text not null default '',
  body text not null default '',               -- texto simples; linhas em branco separam parágrafos, "- " vira lista
  cover_media_id uuid references media(id) on delete set null,
  video_media_id uuid references media(id) on delete set null,
  video_url text,                              -- link de YouTube/Instagram, se preferir
  status text not null default 'rascunho' check (status in ('rascunho', 'publicado')),
  position integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, slug)
);

-- ───────────── Suporte (etapa 1) ─────────────
create table support_tickets (
  id uuid primary key default gen_random_uuid(),
  protocol text not null unique,               -- ex.: JH-20261128-7K3M9Q
  user_id uuid references users(id),           -- preenchido quando a cliente estiver logada
  name text not null,
  whatsapp text not null,                      -- só dígitos
  order_number text,
  category text not null check (category in ('rastreio', 'pedido', 'manual', 'trocas', 'produto', 'outros')),
  description text not null,
  status text not null default 'aberto' check (status in ('aberto', 'em_atendimento', 'respondido', 'finalizado')),
  dedupe_key text not null,                    -- evita o mesmo chamado duas vezes (clique duplo, reenvio)
  wa_notified_at timestamptz,                  -- quando o sistema do WhatsApp foi avisado (integração futura)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);
create index support_tickets_status on support_tickets (status, created_at desc);
create index support_tickets_whatsapp on support_tickets (whatsapp, created_at desc);
create index support_tickets_dedupe on support_tickets (dedupe_key, created_at desc);

create table support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references support_tickets(id) on delete cascade,
  author text not null check (author in ('cliente', 'equipe')),
  author_user_id uuid references users(id),
  body text not null,
  created_at timestamptz not null default now()
);
create index support_messages_ticket on support_messages (ticket_id, created_at);

create table support_attachments (
  ticket_id uuid not null references support_tickets(id) on delete cascade,
  media_id uuid not null references media(id) on delete cascade,
  primary key (ticket_id, media_id)
);

-- Lista de interesse no VIP enquanto o pagamento não está ligado.
create table vip_waitlist (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  whatsapp text not null unique,
  created_at timestamptz not null default now(),
  contacted_at timestamptz
);

-- ───────────── Pedidos da loja (cópia só de leitura, etapa 3) ─────────────
create table orders (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('nuvemshop', 'manual')),
  external_id text not null,                   -- id do pedido na loja (ou número, quando lançado à mão)
  number text,
  user_id uuid references users(id),           -- cliente do app dona do pedido, quando identificada
  customer_email text,
  customer_phone text,
  customer_cpf_hash text,
  total_cents integer not null default 0,
  payment_status text not null,                -- pago | pendente | cancelado | estornado | chargeback
  referral_code text,                          -- código de indicação usado na compra
  paid_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  refunded_at timestamptz,
  validated_by uuid references users(id),      -- admin que validou à mão (quando source = manual)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);
create index orders_user on orders (user_id, paid_at desc);

-- ───────────── Indicação premiada e carteira (etapa 3) ─────────────
create table referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references users(id),
  referred_user_id uuid references users(id),
  order_id uuid not null unique references orders(id),  -- um pedido gera no máximo UMA comissão
  amount_cents integer not null check (amount_cents > 0),
  status text not null default 'pendente' check (status in ('pendente', 'liberada', 'cancelada')),
  release_at timestamptz not null,             -- só libera depois do prazo de devolução
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (referred_user_id is null or referred_user_id <> referrer_id)  -- autoindicação
);
create index referrals_referrer on referrals (referrer_id, created_at desc);

create table payout_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  amount_cents integer not null check (amount_cents > 0),
  pix_key_type text not null check (pix_key_type in ('cpf', 'email', 'telefone', 'aleatoria')),
  pix_key text not null,
  status text not null default 'solicitado' check (status in ('solicitado', 'aprovado', 'pago', 'recusado')),
  admin_note text,
  decided_by uuid references users(id),
  decided_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index payout_requests_status on payout_requests (status, created_at);

-- Carteira = livro-razão. O saldo é sempre a soma das linhas; nada é "editado".
create table wallet_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  kind text not null check (kind in ('comissao', 'resgate_pix', 'uso_credito', 'ajuste', 'estorno')),
  amount_cents integer not null check (amount_cents <> 0),   -- positivo entra, negativo sai
  status text not null check (status in ('pendente', 'disponivel', 'cancelado')),
  referral_id uuid references referrals(id),
  payout_id uuid references payout_requests(id),
  idempotency_key text not null unique,        -- impede lançar a mesma coisa duas vezes
  note text,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);
create index wallet_entries_user on wallet_entries (user_id, created_at desc);

-- ───────────── Cartão fidelidade (etapa 3) ─────────────
create table loyalty_cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  number integer not null,                     -- 1º cartão, 2º cartão...
  reward_status text not null default 'acumulando' check (reward_status in ('acumulando', 'disponivel', 'utilizado')),
  reward_order_id uuid references orders(id),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, number)
);
create unique index loyalty_one_open on loyalty_cycles (user_id) where completed_at is null;

create table loyalty_stamps (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references loyalty_cycles(id),
  user_id uuid not null references users(id),
  order_id uuid not null unique references orders(id),  -- um pedido = no máximo um selo
  status text not null default 'valido' check (status in ('valido', 'removido')),
  removed_reason text,
  created_at timestamptz not null default now()
);
create index loyalty_stamps_cycle on loyalty_stamps (cycle_id);

-- ───────────── Ofertas VIP (etapa 3) ─────────────
create table vip_offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  photo_media_id uuid references media(id) on delete set null,
  video_media_id uuid references media(id) on delete set null,
  price_cents integer not null check (price_cents > 0),
  vip_price_cents integer not null check (vip_price_cents > 0 and vip_price_cents <= price_cents),
  coupon_code text,                            -- cupom da loja, mostrado só para VIP ativa
  store_product_id text,                       -- produto/variante na Nuvemshop (evita cadastro duplicado)
  availability text not null default 'disponivel' check (availability in ('disponivel', 'ultimas_unidades', 'esgotado')),
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────── Sorteio mensal (etapa 3, desligado até regularização) ─────────────
create table raffles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  prize_description text not null,
  prize_media_id uuid references media(id) on delete set null,
  regulation text not null default '',
  criteria text not null default '',
  legal_authorization text,                    -- número da autorização/registro exigido por lei
  starts_at timestamptz,
  ends_at timestamptz,
  draw_at timestamptz,
  status text not null default 'rascunho' check (status in ('rascunho', 'aprovado', 'encerrado', 'cancelado')),
  approved_by uuid references users(id),
  winner_user_id uuid references users(id),
  winner_published_at timestamptz,
  created_at timestamptz not null default now()
);

create table raffle_entries (
  raffle_id uuid not null references raffles(id) on delete cascade,
  user_id uuid not null references users(id),
  created_at timestamptz not null default now(),
  primary key (raffle_id, user_id)
);

-- ───────────── Notificações (etapa 3) ─────────────
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),           -- preenchido = só para esta cliente
  segment text check (segment in ('todas', 'gratuitas', 'vip')),  -- preenchido = envio segmentado
  title text not null,
  body text not null,
  url text,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  check ((user_id is null) <> (segment is null))
);
create index notifications_user on notifications (user_id, created_at desc);

create table notification_reads (
  notification_id uuid not null references notifications(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notification_id, user_id)
);

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- ───────────── Auditoria: toda ação manual da equipe ─────────────
create table audit_log (
  id bigserial primary key,
  actor_user_id uuid references users(id),
  action text not null,                        -- ex.: manual.artigo.editar, suporte.responder, carteira.ajuste
  entity text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  reason text,
  ip text,
  created_at timestamptz not null default now()
);
create index audit_log_entity on audit_log (entity, entity_id, created_at desc);
create index audit_log_created on audit_log (created_at desc);

-- ───────────── Valores iniciais ─────────────
insert into settings (key, value) values
  ('vip_price_cents', '1490'),
  ('referral_commission_cents', '1000'),
  ('referral_release_days', '7'),
  ('payout_min_cents', '2000'),
  ('loyalty_stamps_required', '9'),
  ('loyalty_discount_percent', '50'),
  ('loyalty_discount_target', '"pedido"'),
  ('raffle_goal_subscribers', '50'),
  ('raffle_enabled', 'false'),
  ('support_response_hours', '24'),
  ('store_url', '""'),
  ('whatsapp_number', '""'),
  ('home_hero_media_id', 'null');

-- Categorias pedidas na especificação (sem artigos: o conteúdo é cadastrado pelo painel).
insert into manual_categories (slug, title, description, position) values
  ('cabelos-lisos', 'Cabelos lisos', 'Como manter o liso alinhado, brilhante e sem frizz.', 1),
  ('cabelos-ondulados', 'Cabelos ondulados', 'Definição e leveza para as ondas.', 2),
  ('cabelos-cacheados', 'Cabelos cacheados', 'Cachos definidos, hidratados e com volume.', 3),
  ('cabelos-crespos', 'Cabelos crespos', 'Nutrição e cuidado para os fios crespos.', 4),
  ('lavagem-e-hidratacao', 'Lavagem e hidratação', 'O passo a passo da lavagem certa.', 5),
  ('como-desembaracar', 'Como desembaraçar', 'Sem puxar e sem quebrar os fios.', 6),
  ('cuidados-para-dormir', 'Cuidados na hora de dormir', 'Proteção durante a noite.', 7),
  ('conservacao-e-durabilidade', 'Conservação e durabilidade', 'Para o seu cabelo durar muito mais.', 8),
  ('produtos-recomendados', 'Produtos recomendados', 'O que usar e o que evitar.', 9),
  ('fontes-de-calor', 'Uso de fontes de calor', 'Secador, chapinha e babyliss com segurança.', 10);
