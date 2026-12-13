-- Boas-vindas e convite VIP programados (pedido da Jessica em 13/12/2026).
alter table users add column if not exists boas_vindas_em timestamptz;
alter table users add column if not exists boas_vindas_pendente boolean not null default false;
alter table users add column if not exists convite_vip_em timestamptz;
