-- Artes novas da Jessica (13/12/2026): Descontos e Sorteios trocados, Cartão fidelidade novo no carrossel e na página dele.
-- Bem-vinda ao Clube VIP: primeiro banner (para quem ainda não é VIP), no lugar da arte do Clube VIP.
-- Só troca a imagem dos banners que ainda usam a arte original (se ela já trocou pelo painel, fica a dela).
update banners set image_path = '/inicio/banners/bem-vinda-clube-vip.webp', updated_at = now()
 where image_path = '/inicio/banners/clube-vip.webp' and media_id is null;
update banners set image_path = '/inicio/banners/descontos-exclusivos.webp', updated_at = now()
 where image_path = '/inicio/banners/descontos.webp' and media_id is null;
update banners set image_path = '/inicio/banners/sorteios-mensais.webp', title = 'Sorteios mensais', updated_at = now()
 where image_path = '/inicio/banners/sorteios.webp' and media_id is null;

insert into banners (title, image_path, link, audience, position, active)
values ('Cartão fidelidade', '/inicio/banners/cartao-fidelidade.webp', '/beneficios/fidelidade', 'todas',
        coalesce((select max(position) from banners), 0) + 1, true);

update beneficios set banner_id = (select id from banners where image_path = '/inicio/banners/cartao-fidelidade.webp' order by created_at desc limit 1)
 where slug = 'fidelidade' and banner_id is null;
