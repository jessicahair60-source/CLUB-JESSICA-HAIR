-- Jessica pediu para tirar a escova vazada flexível das sugestões (10/12/2026).
update settings
   set value = (select coalesce(jsonb_agg(p), '[]'::jsonb) from jsonb_array_elements(value) p where p->>'nome' <> 'Escova vazada flexível'),
       updated_at = now()
 where key = 'manual_produtos';
