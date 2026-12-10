-- Desconto VIP (Jessica, 10/12/2026): R$10 por kit, em até 2 kits por mês.
-- O cupom pessoal vale só no mês corrente, com no máximo 2 usos; no mês seguinte o app cria outro.
alter table users add column vip_coupon_month text;
insert into settings (key, value) values ('vip_kits_per_month', '2') on conflict (key) do nothing;
