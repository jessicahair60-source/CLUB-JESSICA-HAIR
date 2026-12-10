-- Cartão fidelidade (tela enviada pela Jessica em 10/12/2026): 10 kits elegíveis → 50% no próximo kit.
update settings set value = '10'::jsonb, updated_at = now() where key = 'loyalty_stamps_required';
update settings set value = '50'::jsonb, updated_at = now() where key = 'loyalty_discount_percent';
