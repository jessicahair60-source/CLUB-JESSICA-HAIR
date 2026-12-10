-- Jessica pediu a gelatina junto com os cremes (10/12/2026).
update settings
   set value = (select jsonb_agg(case when p->>'nome' like 'Gelatina Salon Line%' then p || '{"grupo": "Máscara ou creme de pentear"}'::jsonb else p end order by ord)
                  from jsonb_array_elements(value) with ordinality as t(p, ord)),
       updated_at = now()
 where key = 'manual_produtos';
