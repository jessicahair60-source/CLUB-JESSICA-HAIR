-- Shampoos nas sugestões de produtos (fotos enviadas pela Jessica em 10/12/2026).
update settings
   set value = '[
     {"grupo": "Shampoo e condicionador", "nome": "Monange Hidratação Intensiva (shampoo)", "foto": "/produtos/monange-hidratacao-intensiva-shampoo.webp"},
     {"grupo": "Shampoo e condicionador", "nome": "Seda Cachos Definidos (shampoo)", "foto": "/produtos/seda-cachos-definidos-shampoo.webp"},
     {"grupo": "Shampoo e condicionador", "nome": "Skala Expert Crespo Divino (shampoo sem sal e condicionador)", "foto": "/produtos/skala-crespo-divino-kit.webp"}
   ]'::jsonb || value,
       updated_at = now()
 where key = 'manual_produtos';
