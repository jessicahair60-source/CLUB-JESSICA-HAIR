-- Touca de cetim nas sugestões de produtos (foto enviada pela Jessica em 10/12/2026).
update settings
   set value = value || '[{"grupo": "Para dormir", "nome": "Touca de cetim", "foto": "/produtos/touca-de-cetim.webp"}]'::jsonb,
       updated_at = now()
 where key = 'manual_produtos';
