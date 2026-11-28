-- WhatsApp de atendimento informado pela Jessica em 28/11/2026, mostrado na tela de Suporte.
-- Só preenche se ainda estiver vazio (não sobrescreve o que for trocado pelo painel).
update settings set value = '"37999529778"', updated_at = now() where key = 'whatsapp_number' and value = '""';
