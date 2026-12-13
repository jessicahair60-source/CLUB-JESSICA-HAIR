-- Cartão fidelidade fica "Em breve" até a Jessica decidir como identificar as compras das VIPs (13/12/2026).
update beneficios set status = 'em_breve', updated_at = now() where slug = 'fidelidade' and status = 'ativo';
