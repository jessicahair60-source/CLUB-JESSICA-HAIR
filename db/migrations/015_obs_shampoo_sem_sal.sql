-- Observação da Jessica no grupo de shampoo (10/12/2026).
update settings
   set value = (select jsonb_agg(case when p->>'nome' = 'Monange Hidratação Intensiva (shampoo)'
                                      then p || '{"notaGrupo": "Se tiver condições de investir um pouco mais, prefira shampoo sem sal."}'::jsonb else p end
                                 order by ord)
                  from jsonb_array_elements(value) with ordinality as t(p, ord)),
       updated_at = now()
 where key = 'manual_produtos';
