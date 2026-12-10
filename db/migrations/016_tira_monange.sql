-- Jessica pediu para tirar o Monange (10/12/2026). A observação do shampoo sem sal passa para o próximo shampoo.
update settings
   set value = (select jsonb_agg(case when p->>'nome' = 'Seda Cachos Definidos (shampoo)'
                                      then p || '{"notaGrupo": "Se tiver condições de investir um pouco mais, prefira shampoo sem sal."}'::jsonb else p end
                                 order by ord)
                  from jsonb_array_elements(value) with ordinality as t(p, ord)
                 where p->>'nome' <> 'Monange Hidratação Intensiva (shampoo)'),
       updated_at = now()
 where key = 'manual_produtos';
