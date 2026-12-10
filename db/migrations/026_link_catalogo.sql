-- Link do catálogo da loja, enviado pela Jessica em 10/12/2026.
-- Só preenche se ainda estiver vazio: se ela já trocou no painel, fica o dela.
update settings set value = '"https://adm.jrferramentas.com/jessicahair"'::jsonb, updated_at = now()
 where key = 'store_url' and value = '""'::jsonb;
