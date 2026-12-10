-- Cadastro obrigatório (pedido da Jessica em 10/12/2026): a cliente entra com WhatsApp e senha.
-- E-mail deixa de ser obrigatório; o WhatsApp já é único (users_phone_unique).
alter table users alter column email drop not null;
alter table users add column must_change_password boolean not null default false;
