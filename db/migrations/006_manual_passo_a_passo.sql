-- Passo a passo curto com desenhos embaixo de cada vídeo de fibra e dicas rápidas do manual (pedido da Jessica em 10/12/2026).
-- Cada linha: "desenho|texto". Os desenhos ficam em public/app.js (ILUSTRA).
alter table manual_videos add column guide text not null default '';

update manual_videos set guide = 'shampoo|Lave 2 vezes com shampoo sem sal, sem esfregar a fibra.
condicionador|Condicionador do comprimento às pontas. Deixe 2 minutos e enxágue.
toalha|Tire a água com a toalha, apertando de leve, sem torcer.
escova|Desembarace das pontas para a raiz com escova raquete.
chapinha|Pontas ressecadas: creme, gotas de óleo e chapinha até 180°C só nas pontas.
babyliss|Onda sem definição: refaça com babyliss até 180°C.' where youtube_id = 'uno1mgoOE0A';
update manual_videos set guide = 'shampoo|Shampoo sem sal diluído (1 parte para 2 de água), só no couro cabeludo.
toalha|Enxágue bem e tire a água com a toalha, sem torcer.
creme|Hidrate: 1 parte de creme + 2 de silicone ou glicerina. Deixe 20 a 25 minutos e enxágue.
borrifador|Finalize com spray de água, creme e óleo de coco.
dedos|Penteie só com os dedos, mecha por mecha.
lua|Para dormir: coque no alto da cabeça e touca de cetim.' where youtube_id = '5XyWavZ4D-E';
update manual_videos set guide = 'shampoo|Shampoo sem sal diluído (1 parte para 2 de água), só no couro cabeludo.
toalha|Enxágue bem e tire a água com a toalha, sem torcer.
creme|Hidrate: 1 parte de creme + 2 de silicone ou glicerina. Deixe 20 a 25 minutos e enxágue.
borrifador|Finalize com spray de água, creme e óleo de coco.
pente|Penteie com pente de dentes largos, com água e creme, de baixo para cima.
lua|Para dormir: coque no alto da cabeça e touca de cetim.' where youtube_id = 'qKOHr6OInEM';
update manual_videos set guide = 'shampoo|Lave 2 vezes com shampoo sem sal, sem esfregar a fibra.
condicionador|Condicionador do comprimento às pontas. Deixe 2 minutos e enxágue.
toalha|Tire a água com a toalha, apertando de leve, sem torcer.
escova|Desembarace das pontas para a raiz com escova raquete.
chapinha|Pontas ressecadas: creme, gotas de óleo e chapinha até 180°C.
secador|Seque ao natural ou com secador morno.' where youtube_id = 'RClYwVD1S18';

insert into settings (key, value) values ('manual_dicas', '["termometro|Nunca passe de 180°C na chapinha ou no babyliss.", "tesoura|Não corte as pontas: a fibra já vem com elas tratadas.", "lua|Não durma com a fibra molhada.", "onda|Evite mar e piscina. Se for, prenda a fibra num coque alto.", "escova|Guarde a fibra sempre limpa e desembaraçada."]'::jsonb)
on conflict (key) do nothing;
