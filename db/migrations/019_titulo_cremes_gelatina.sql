-- Título do grupo passa a citar a gelatina (Jessica, 10/12/2026).
update settings
   set value = (select jsonb_agg(case when p->>'grupo' = 'Máscara ou creme de pentear' then p || '{"grupo": "Máscara, creme de pentear ou gelatina"}'::jsonb else p end order by ord)
                  from jsonb_array_elements(value) with ordinality as t(p, ord)),
       updated_at = now()
 where key = 'manual_produtos';
update manual_videos
   set products = (select jsonb_agg(case when p->>'grupo' = 'Máscara ou creme de pentear' then p || '{"grupo": "Máscara, creme de pentear ou gelatina"}'::jsonb else p end order by ord)
                     from jsonb_array_elements(products) with ordinality as t(p, ord))
 where jsonb_array_length(products) > 0;
