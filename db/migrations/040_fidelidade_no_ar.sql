-- Cartão fidelidade no ar (decisão da Jessica em 13/12/2026).
-- Só o sorteio continua "em breve", até completar 50 assinantes.
alter table loyalty_cycles add column if not exists reward_coupon_code text;
alter table loyalty_cycles add column if not exists reward_coupon_id text;
update beneficios set status = 'ativo', updated_at = now() where slug = 'fidelidade';
