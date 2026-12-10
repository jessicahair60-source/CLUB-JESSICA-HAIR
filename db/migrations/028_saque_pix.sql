-- Saque das comissões por Pix (pedido da Jessica em 10/12/2026):
-- a chave tem que estar no nome da própria cliente; a equipe paga em até 5 dias e marca no painel.
alter table payout_requests add column holder_name text;
alter table payout_requests add column holder_confirmed_at timestamptz;
create unique index payout_one_open on payout_requests (user_id) where status in ('solicitado', 'aprovado');
insert into settings (key, value) values ('payout_days', '5') on conflict (key) do nothing;
