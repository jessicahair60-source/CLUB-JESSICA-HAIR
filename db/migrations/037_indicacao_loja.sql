-- Indicação é pra vender cabelo na loja (decisão da Jessica em 13/12/2026), não pra cadastrar no app:
-- cada VIP tem um cupom pessoal de rastreio na Nuvemshop; o link dela abre a loja com esse cupom
-- aplicado e o pedido pago com ele gera a comissão, sem a amiga precisar do aplicativo.
alter table users add column if not exists referral_coupon_code text;
alter table users add column if not exists referral_coupon_id text;
create unique index if not exists users_referral_coupon_code on users (referral_coupon_code) where referral_coupon_code is not null;
