-- Cupom do app (Jessica, 12/12/2026): toda cliente que compra pelo app ganha
-- 10% OFF com cupom pessoal, que expira em 7 dias; ao expirar, o app gera outro.
-- O percentual fica em settings para a Jessica trocar quando quiser.
alter table users add column app_coupon_code text;
alter table users add column app_coupon_id text;
alter table users add column app_coupon_percent int;
alter table users add column app_coupon_expires_at timestamptz;
insert into settings (key, value) values ('app_coupon_percent', '10') on conflict (key) do nothing;
insert into settings (key, value) values ('app_coupon_days', '7') on conflict (key) do nothing;
