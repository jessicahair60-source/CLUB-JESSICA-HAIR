-- Área gratuita (pedido da Jessica em 10/12/2026): perguntas frequentes cadastradas pelo painel.
-- Começa vazia: as respostas são escritas pela loja, nada inventado.
create table faq_items (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
