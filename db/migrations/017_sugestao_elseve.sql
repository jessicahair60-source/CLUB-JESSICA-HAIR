-- Linha Elseve Reparação Total 5 nas sugestões (foto enviada pela Jessica em 10/12/2026), logo depois do kit Skala.
update settings
   set value = (select jsonb_agg(p order by ord)
                  from (select p, ord from jsonb_array_elements(value) with ordinality as t(p, ord)
                        union all
                        select '{"grupo": "Shampoo e condicionador", "nome": "Linha Elseve Reparação Total 5 (shampoo, condicionador, máscara e creme para pentear)", "foto": "/produtos/elseve-reparacao-total-5-linha.webp"}'::jsonb,
                               (select ord + 0.5 from jsonb_array_elements(value) with ordinality as t(p, ord) where p->>'nome' like 'Skala Expert Crespo Divino%')) x),
       updated_at = now()
 where key = 'manual_produtos';
