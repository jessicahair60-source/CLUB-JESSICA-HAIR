-- Texto de apoio embaixo de cada vídeo do manual (escrito pela Jessica em 10/12/2026).
alter table manual_videos add column support_text text not null default '';  -- "## Título", "- item", parágrafos

update manual_videos set support_text = '## Como fazer o revitalizado da fibra
Você vai precisar de um borrifador. Coloque nele:

- 100 ml de máscara ou creme de pentear (o de sua preferência)
- 100 ml de queratina líquida
- 100 ml de glicerina líquida

Complete com água e agite bem.

## Quando usar
Nas fibras cacheadas e na fibra lisa, sempre que lavar ou quando sentir a fibra sem vida. Na fibra lisa, ele restaura. Na cacheada, revitaliza os cachos.

Com o tempo, é normal a fibra se desgastar. O revitalizado ajuda muito na durabilidade.

## Atenção
Você pode usar os produtos que já tem em casa. Faça um teste: se notar que a fibra ressecou, pare de usar na hora.' where youtube_id = 'FDL83gxUhdQ';
