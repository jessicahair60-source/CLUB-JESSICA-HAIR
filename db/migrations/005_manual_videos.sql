-- Aulas em vídeo do manual de cuidados (vídeos da Jessica no YouTube, enviados por ela em 10/12/2026).
create table manual_videos (
  id uuid primary key default gen_random_uuid(),
  step smallint not null check (step in (1, 2)),   -- 1 = comece por aqui; 2 = cuidados com a sua fibra
  position int not null default 0,
  label text not null,                             -- "AULA 1", "FIBRA"
  title text not null,
  caption text not null default '',
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into manual_videos (step, position, label, title, caption, youtube_id) values
  (1, 1, 'AULA 1', 'Boas-vindas: comece aqui', 'Boas-vindas', 'in0BagvzHKk'),
  (1, 2, 'AULA 2', 'Boas-vindas parte II', 'Boas-vindas', 'UqNP1R6jgHY'),
  (1, 3, 'AULA 3', 'Como fazer o revitalizado', 'Revitalizado de fibra', 'FDL83gxUhdQ'),
  (1, 4, 'AULA 4', 'Como dormir com o cabelo', 'Para qualquer fibra', 'FqjdN2AqhW8'),
  (2, 1, 'FIBRA', 'Fibra ondulada', 'Cuidados do dia a dia', 'uno1mgoOE0A'),
  (2, 2, 'FIBRA', 'Fibra cachos fechadinhos', 'Cuidados do dia a dia', '5XyWavZ4D-E'),
  (2, 3, 'FIBRA', 'Fibra cachos soltos', 'Cuidados do dia a dia', 'qKOHr6OInEM'),
  (2, 4, 'FIBRA', 'Fibra lisa', 'Cuidados do dia a dia', 'RClYwVD1S18');
