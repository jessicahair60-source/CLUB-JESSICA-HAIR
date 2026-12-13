-- Páginas individuais dos benefícios do Clube VIP (pedido da Jessica em 13/12/2026).
-- Textos editáveis no painel. Marcadores como {desconto} puxam os valores das Configurações.

-- Regras decididas pela Jessica em 13/12/2026:
-- cupom VIP de R$ 10 em todo pedido (0 = sem limite de usos no mês),
-- saque sem valor mínimo, pontos do cartão guardados por 90 dias após o fim da assinatura.
update settings set value = '0'::jsonb, updated_at = now() where key = 'vip_kits_per_month';
update settings set value = '0'::jsonb, updated_at = now() where key = 'payout_min_cents';
insert into settings (key, value) values ('loyalty_grace_days', '90') on conflict (key) do nothing;

create table beneficios (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  nome text not null,
  titulo text not null,
  descricao text not null default '',
  como_funciona text not null default '',
  regulamento text not null default '',
  botao_texto text not null default '',
  botao_destino text not null default '',
  banner_id uuid references banners(id) on delete set null,
  posicao integer not null default 0,
  visivel boolean not null default true,
  status text not null default 'ativo' check (status in ('ativo', 'inativo', 'em_breve')),
  updated_at timestamptz not null default now()
);

insert into beneficios (slug, nome, titulo, descricao, como_funciona, regulamento, botao_texto, botao_destino, posicao, visivel, status) values
('descontos', 'Descontos e ofertas VIP', 'Seu cabelo favorito pagando menos!',
 'Sendo VIP Jessica Hair, você ganha {desconto} de desconto por pedido de cabelo. Aproveite condições exclusivas e economize sempre que realizar uma nova compra elegível.',
 'Mantenha sua assinatura ativa e aproveite os valores exclusivos para membros do clube.',
 E'Desconto atual de {desconto} por pedido elegível.\nO desconto não é multiplicado pela quantidade de kits.\nBenefício exclusivo para assinantes VIP.\nBenefício pessoal e intransferível.\nO acúmulo com outras promoções dependerá das condições de cada campanha.',
 'Aproveitar meus descontos', '/promocao', 1, true, 'ativo'),
('influencer', 'Seja influencer Jessica Hair', 'Indique nossos cabelos e ganhe dinheiro!',
 'Transforme suas indicações em uma renda extra! Como influencer Jessica Hair, você ganha {comissao} por cada pedido elegível realizado através da sua indicação.',
 E'Seja uma assinante VIP.\nCompartilhe sua indicação.\nGanhe {comissao} por pedido elegível.\nAcompanhe suas comissões.\nResgate seus ganhos via Pix.',
 E'Comissão de {comissao} por pedido elegível, independentemente da quantidade de kits.\nOs pedidos indicados deverão ser realizados pelos valores normais de venda.\nA cliente indicada não terá acesso aos descontos ou benefícios VIP da influenciadora.\nA comissão será liberada {dias_liberacao} dias após a confirmação do pagamento do pedido indicado.\nPedidos cancelados, devolvidos ou contestados não geram comissão definitiva.\nNão existe valor mínimo para resgate.\nA assinatura deverá estar ativa para gerar novas comissões.\nComissões legitimamente conquistadas não serão perdidas pelo cancelamento da assinatura, respeitando as condições de aprovação.',
 'Quero ser influencer', '/indicar', 2, true, 'ativo'),
('carteira', 'Carteira digital', 'Seus ganhos direto no seu Pix!',
 'Acompanhe suas comissões, consulte seu saldo e solicite o resgate dos seus ganhos diretamente pelo aplicativo.',
 '',
 E'As comissões serão liberadas {dias_liberacao} dias após a confirmação do pagamento do pedido indicado.\nNão existe valor mínimo para resgate.\nSomente o saldo disponível poderá ser resgatado.\nO pagamento será realizado via Pix.\nOs dados de recebimento deverão estar corretamente cadastrados.\nO cancelamento da assinatura não elimina o direito ao recebimento das comissões elegíveis já conquistadas.',
 'Acessar minha carteira', '/indicar', 3, true, 'ativo'),
('fidelidade', 'Cartão fidelidade', 'Suas compras valem recompensas!',
 'A cada pedido elegível, você acumula um ponto no seu cartão fidelidade. Complete {pontos} pontos e ganhe {pct}% de desconto em um kit participante.',
 '',
 E'Cada pedido elegível equivale a um ponto, independentemente da quantidade de kits.\nAo completar {pontos} pontos, a cliente recebe uma recompensa de {pct}% de desconto em um kit participante.\nPedidos cancelados ou devolvidos não serão contabilizados.\nBenefício exclusivo para assinantes VIP.\nApós o encerramento da assinatura, os pontos ficarão guardados por até {dias_guardados} dias.\nDurante esse período, não será possível acumular novos pontos ou resgatar recompensas.\nCaso a cliente reative a assinatura dentro dos {dias_guardados} dias, recuperará seu progresso.\nApós esse prazo, os pontos acumulados serão zerados.\nA recompensa não poderá ser convertida em dinheiro.',
 'Meu cartão fidelidade', '/conta', 4, true, 'ativo'),
('cupons', 'Cupons exclusivos', 'Mais oportunidades para economizar!',
 'Tenha acesso a cupons especiais disponibilizados exclusivamente para nossas assinantes VIP.',
 '',
 E'Benefício exclusivo para assinantes ativas.\nOs cupons serão disponibilizados conforme as campanhas do clube.\nCada cupom terá suas próprias condições e prazo de validade.\nOs cupons não poderão ser convertidos em dinheiro.',
 'Meus cupons', '/cupons', 5, true, 'ativo'),
('sorteios', 'Sorteios mensais', 'Seu próximo cabelo pode ser um presente nosso!',
 'Estamos preparando sorteios mensais exclusivos para as assinantes do Jessica Hair Club. Em breve, você poderá concorrer a cabelos e prêmios especiais.',
 '',
 'Cada campanha terá seu próprio regulamento.',
 '', '', 6, true, 'em_breve'),
-- Regulamento geral da assinatura e aviso de cancelamento (mostrados na página do Clube VIP, não na lista).
('assinatura', 'Regulamento da assinatura', 'Regulamento da assinatura',
 E'Sentiremos sua falta! 💕\n\nAo encerrar sua assinatura VIP, você perderá o acesso aos benefícios exclusivos do clube.\n\nMas não se preocupe! Seus pontos do cartão fidelidade ficarão guardados por até {dias_guardados} dias.\n\nVolte a ser VIP dentro desse período e continue acumulando suas recompensas de onde parou.',
 '',
 E'Mensalidade de {mensalidade}.\nAssinatura com renovação mensal automática.\nCancelamento a qualquer momento, sem multa.\nApós o cancelamento, não são feitas novas cobranças recorrentes.\nOs benefícios permanecem ativos até o encerramento do período já pago.\nApós o encerramento, os benefícios exclusivos são bloqueados.\nOs pontos do cartão fidelidade ficam guardados por até {dias_guardados} dias.\nAs comissões elegíveis já conquistadas continuam garantidas.\nO acesso gratuito ao rastreamento, ao manual de cuidados e ao suporte continua disponível.\nSão respeitados os direitos previstos no Código de Defesa do Consumidor.',
 '', '', 99, false, 'ativo');

-- Banners do carrossel passam a abrir as páginas dos benefícios (só os que ainda estão como foram criados).
update banners set link = '/beneficios/influencer', link_vip = '/beneficios/influencer', updated_at = now()
 where title = 'Seja Influencer Jessica Hair' and link = '/indicar';
update banners set link = '/beneficios/descontos', updated_at = now()
 where title = 'Descontos exclusivos' and link = '/promocao' and link_vip is null;
update banners set link = '/beneficios/sorteios', updated_at = now()
 where title = 'Sorteios exclusivos' and link = '/sorteios' and link_vip is null;

-- Cada página usa o banner já cadastrado.
update beneficios set banner_id = (select id from banners where title = 'Seja Influencer Jessica Hair' order by created_at limit 1) where slug = 'influencer';
update beneficios set banner_id = (select id from banners where title = 'Descontos exclusivos' order by created_at limit 1) where slug = 'descontos';
update beneficios set banner_id = (select id from banners where title = 'Sorteios exclusivos' order by created_at limit 1) where slug = 'sorteios';
