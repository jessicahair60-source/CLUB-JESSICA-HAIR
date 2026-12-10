-- Ligação com a Nuvemshop (pedido da Jessica em 10/12/2026):
-- cupom VIP de R$10 por cliente, link de indicação e comissão de R$10.
alter table users add column vip_coupon_code text;
alter table users add column vip_coupon_id text;

insert into settings (key, value) values ('vip_discount_cents', '1000') on conflict (key) do nothing;
insert into settings (key, value) values ('nuvemshop_sync_at', 'null') on conflict (key) do nothing;
