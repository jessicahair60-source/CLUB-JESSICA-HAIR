/**
 * Rastreio pela API da Frenet (POST /tracking/trackinginfo).
 * A Frenet exige o código do serviço de entrega (ShippingServiceCode) junto com o código de rastreio.
 * A cliente só sabe o código de rastreio, então tentamos os serviços da loja em ordem
 * (FRENET_SERVICOS no .env) até um deles devolver movimentação.
 */
export interface EventoRastreio { data: string; local: string; descricao: string; categoria?: CategoriaRastreio }
export type StatusRastreio = 'preparacao' | 'postado' | 'em_transito' | 'saiu_para_entrega' | 'entregue' | 'problema';
/** Categoria detalhada usada para a mensagem humanizada exibida uma única vez. */
export type CategoriaRastreio =
  | 'preparacao' | 'etiqueta_emitida' | 'postado' | 'transferencia' | 'unidade_distribuicao'
  | 'saiu_para_entrega' | 'entregue' | 'destinatario_ausente' | 'tentativa_sem_sucesso'
  | 'aguardando_retirada' | 'endereco_incorreto' | 'atraso' | 'devolucao' | 'devolvido'
  | 'extraviado' | 'desconhecido' | 'indisponivel';
export type TransportadoraRastreio = 'correios' | 'transportadora';
export interface ResultadoRastreio {
  encontrado: boolean;
  servico?: string;
  eventos: EventoRastreio[];
  /** Status derivado da movimentação (só quando encontrado). */
  status?: StatusRastreio;
  /** Etapa do fluxo 0-4: preparação/etiqueta, postado, em trânsito, saiu para entrega, entregue. */
  etapa?: number;
  /** Categoria detalhada da etapa atual (mensagem personalizada e banner). */
  categoria?: CategoriaRastreio;
  /** Correios identificado pelo serviço/código; nos demais casos, transportadora genérica. */
  transportadora?: TransportadoraRastreio;
  /** Descrição original do evento mais recente, sem reescrever o status da transportadora. */
  descricaoAtual?: string;
  /** Previsão de entrega devolvida pela Frenet, quando ela informa. Nunca inventada. */
  previsao?: string;
  /** Data do evento mais recente, como veio da Frenet. */
  ultimaAtualizacao?: string;
}

type Fetch = typeof fetch;

interface TrackingEvent { EventDateTime?: string; EventLocation?: string; EventDescription?: string }
interface TrackingResponse {
  ErrorMessage?: string | null;
  ServiceDescrition?: string;
  TrackingEvents?: TrackingEvent[] | null;
  // Campos de previsão que a Frenet pode devolver, conforme o serviço/transportadora.
  EstimatedDeliveryDate?: string | null;
  DeliveryForecast?: string | null;
  ForecastDate?: string | null;
  ExpectedDeliveryDate?: string | null;
  EstimatedDelivery?: string | null;
  DeliveryEstimate?: string | null;
  PromiseDate?: string | null;
  [campo: string]: unknown;
}

export function codigoValido(codigo: string): boolean {
  return /^[A-Z0-9]{8,30}$/.test(codigo);
}

const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const CATEGORIAS_PROBLEMA = new Set<CategoriaRastreio>([
  'destinatario_ausente', 'tentativa_sem_sucesso', 'aguardando_retirada',
  'endereco_incorreto', 'atraso', 'devolucao', 'devolvido', 'extraviado',
]);

/**
 * Classifica um evento isolado na categoria detalhada. A ordem importa:
 * problemas e devolução concluída vêm antes de "entregue", e etiqueta emitida
 * vem antes de "postado" para nunca tratar etiqueta como postagem confirmada.
 */
export function classificarEventoDetalhado(descricao: string): CategoriaRastreio | null {
  const d = semAcento(descricao || '').replace(/\s+/g, ' ').trim();
  if (!d) return null;
  if (/extravi|roubad|furtad|perda do objeto|objeto perdido|sinistro/.test(d)) return 'extraviado';
  if (/devolvid[oa] ao remetente|devolucao concluida|retornou ao remetente|objeto devolvido|entregue ao remetente/.test(d)) return 'devolvido';
  if (/em devolucao|devolucao ao remetente|retornando ao remetente|retorno ao remetente|devolvendo ao remetente|sendo devolvido/.test(d)) return 'devolucao';
  if (/aguardando retirada|disponivel para retirada|retirar (na|no|em)|retirada disponivel|objeto aguardando|aguardando no local de retirada/.test(d)) return 'aguardando_retirada';
  if (/endereco (insuficiente|incorreto|incompleto|inexistente|nao localizado|invalido)|numero inexistente|cliente mudou|mudou-se|destinatario desconhecido|endereco nao encontrado/.test(d)) return 'endereco_incorreto';
  if (/destinatario ausente|carteiro nao atendido|ninguem para receber|sem responsavel para receber|local fechado|ausente/.test(d)) return 'destinatario_ausente';
  if (/tentativa.*(nao realizad|sem sucesso|fracassad)|entrega nao realizad|nao foi possivel entregar|nao entregue|falha na entrega|tentativa de entrega|insucesso na entrega/.test(d)) return 'tentativa_sem_sucesso';
  if (/entrega efetuada|objeto entregue|entregue ao destinatario|entregue a|entregue$|entregue\s|entrega realizada|recebido pelo destinatario|entrega concluida|delivered/.test(d)) return 'entregue';
  if (/saiu para entrega|em rota de entrega|saiu para ser entregue|em rota para entrega|out for delivery/.test(d)) return 'saiu_para_entrega';
  if (/unidade de distribuicao|centro de distribuicao|unidade de entrega|recebido n[aeo] unidade de distribuicao|chegou (a|na|ao) unidade de distribuicao|em distribuicao/.test(d)) return 'unidade_distribuicao';
  if (/etiqueta (emitida|gerada|criada)|etiqueta de envio (emitida|gerada|criada)|aguardando postagem|pre[- ]?postagem|postagem autorizada|label created|shipment created|remessa criada/.test(d)) return 'etiqueta_emitida';
  if (/pedido em preparacao|em preparacao|preparando (o )?pedido|em separacao|separando (o )?pedido|pedido recebido|em processamento|coleta solicitada|coleta agendada|aguardando coleta/.test(d)) return 'preparacao';
  if (/objeto postado|postado|postagem realizada|coletado|coleta realizada|recebido pela transportadora|recebido pelos correios|objeto recebido|entregue a transportadora|entregue aos correios/.test(d)) return 'postado';
  if (/encaminhad|em transito|transito|transferid|em transferencia|saiu d[aeo] unidade|chegou|recebido n[aeo] unidade|unidade de tratamento|a caminho|em transporte|deslocamento/.test(d)) return 'transferencia';
  return null;
}

const ETAPA_CATEGORIA: Record<CategoriaRastreio, number> = {
  preparacao: 0,
  etiqueta_emitida: 0,
  indisponivel: 0,
  postado: 1,
  transferencia: 2,
  unidade_distribuicao: 2,
  desconhecido: 2,
  saiu_para_entrega: 3,
  destinatario_ausente: 3,
  tentativa_sem_sucesso: 3,
  aguardando_retirada: 3,
  endereco_incorreto: 3,
  atraso: 2,
  devolucao: 2,
  devolvido: 2,
  extraviado: 2,
  entregue: 4,
};

const STATUS_CATEGORIA: Record<CategoriaRastreio, StatusRastreio> = {
  preparacao: 'preparacao',
  etiqueta_emitida: 'preparacao',
  indisponivel: 'preparacao',
  postado: 'postado',
  transferencia: 'em_transito',
  unidade_distribuicao: 'em_transito',
  desconhecido: 'em_transito',
  saiu_para_entrega: 'saiu_para_entrega',
  entregue: 'entregue',
  destinatario_ausente: 'problema',
  tentativa_sem_sucesso: 'problema',
  aguardando_retirada: 'problema',
  endereco_incorreto: 'problema',
  atraso: 'problema',
  devolucao: 'problema',
  devolvido: 'problema',
  extraviado: 'problema',
};

/** Classifica um evento isolado pela descrição. Devolve null se não reconhecer. */
export function classificarEvento(descricao: string): StatusRastreio | null {
  const categoria = classificarEventoDetalhado(descricao);
  return categoria ? STATUS_CATEGORIA[categoria] : null;
}

export interface ClassificacaoRastreio {
  status: StatusRastreio;
  etapa: number;
  categoria: CategoriaRastreio;
  descricaoAtual?: string;
}

/**
 * Status geral a partir dos eventos (mais recente primeiro). Entregue vale se
 * qualquer evento confirmar a entrega, salvo se o evento atual for um problema
 * posterior mais específico. Atraso só existe com previsão real já vencida;
 * ausência de atualização, sozinha, nunca vira atraso.
 */
export function classificarRastreio(
  eventos: EventoRastreio[],
  opcoes: { previsao?: string; agora?: number | Date } = {},
): ClassificacaoRastreio {
  const categorias = eventos.map((e) => classificarEventoDetalhado(e.descricao));
  let etapa = 0;
  for (const c of categorias) if (c) etapa = Math.max(etapa, ETAPA_CATEGORIA[c]);

  const atual = categorias[0] ?? 'desconhecido';
  let categoria: CategoriaRastreio = atual;
  if (!CATEGORIAS_PROBLEMA.has(atual) && categorias.includes('entregue')) categoria = 'entregue';

  const previsaoMs = opcoes.previsao ? dataEventoMs(opcoes.previsao) : null;
  const agoraMs = opcoes.agora instanceof Date ? opcoes.agora.getTime() : (opcoes.agora ?? Date.now());
  const previsaoVencida = previsaoMs !== null && previsaoMs < agoraMs;
  if (previsaoVencida && categoria !== 'entregue' && !CATEGORIAS_PROBLEMA.has(categoria)) {
    categoria = 'atraso';
  }

  etapa = Math.max(etapa, ETAPA_CATEGORIA[categoria]);
  if (categoria === 'entregue') etapa = 4;
  return {
    status: STATUS_CATEGORIA[categoria],
    etapa,
    categoria,
    descricaoAtual: eventos[0]?.descricao || undefined,
  };
}

const SERVICOS_CORREIOS = new Set(['03298', '03220', '04510', '04014', '04227']);

/** Identifica Correios pelo serviço que respondeu, pelo nome ou pelo código UPU terminado em BR. */
export function identificarTransportadora(entrada: {
  servicoCodigo?: string;
  servicoNome?: string;
  codigo?: string;
}): TransportadoraRastreio {
  const servicoCodigo = String(entrada.servicoCodigo || '').trim();
  const servicoNome = semAcento(String(entrada.servicoNome || ''));
  const codigo = String(entrada.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (SERVICOS_CORREIOS.has(servicoCodigo)) return 'correios';
  if (/\b(correios|pac|sedex)\b/.test(servicoNome)) return 'correios';
  if (/^[A-Z]{2}\d{9}BR$/.test(codigo)) return 'correios';
  return 'transportadora';
}

/** Data da Frenet (ISO ou dd/mm/aaaa hh:mm) em milissegundos; null se não parsear. */
export function dataEventoMs(v: string): number | null {
  const s = String(v || '').trim();
  if (!s) return null;
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (br) {
    const [, dd = '1', mm = '1', aaaa = '1970', hh = '0', mi = '0', ss = '0'] = br;
    const t = Date.UTC(+aaaa, +mm - 1, +dd, +hh, +mi, +ss);
    return Number.isNaN(t) ? null : t;
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : t;
}

/** Mais recente primeiro; se alguma data não parsear, preserva a ordem recebida. */
export function ordenarEventos(eventos: EventoRastreio[]): EventoRastreio[] {
  const comData = eventos.map((e) => ({ e, t: dataEventoMs(e.data) }));
  if (comData.some((x) => x.t === null)) return eventos;
  return comData.sort((a, b) => (b.t as number) - (a.t as number)).map((x) => x.e);
}

const CAMPOS_PREVISAO = [
  'EstimatedDeliveryDate', 'DeliveryForecast', 'ForecastDate', 'ExpectedDeliveryDate',
  'EstimatedDelivery', 'DeliveryEstimate', 'PromiseDate', 'DeliveryDateForecast',
  'EstimatedDate', 'ForecastDeliveryDate',
] as const;

function previsaoDaResposta(j: TrackingResponse): string | undefined {
  for (const campo of CAMPOS_PREVISAO) {
    const v = j[campo];
    if (typeof v === 'string' && v.trim() && dataEventoMs(v.trim()) !== null) return v.trim();
  }
  return undefined;
}

// Serviços que a loja tem na Frenet (Jadlog, Loggi etc.), descobertos pela própria API e guardados por 6 horas.
let cacheServicosLoja: { token: string; em: number; codigos: string[] } | null = null;

/** Lista os códigos de serviço da loja na Frenet (GET /shipping/info). Nunca lança: falhou, devolve []. */
export async function servicosDaLoja(opts: { token: string; url?: string; fetch?: Fetch; timeoutMs?: number }): Promise<string[]> {
  if (cacheServicosLoja && cacheServicosLoja.token === opts.token && Date.now() - cacheServicosLoja.em < 6 * 3600_000) return cacheServicosLoja.codigos;
  const f = opts.fetch ?? fetch;
  const base = (opts.url ?? 'https://api.frenet.com.br').replace(/\/$/, '');
  try {
    const r = await f(`${base}/shipping/info`, {
      method: 'GET',
      headers: { token: opts.token, accept: 'application/json' },
      signal: AbortSignal.timeout(opts.timeoutMs ?? 4000),
    });
    if (!r.ok) return [];
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    const lista = (j.ShippingSeviceAvailableArray ?? j.ShippingServiceAvailableArray ?? j.ShippingSevicesArray ?? j.ShippingServicesArray ?? j.ShippingServiceArray ?? j.ServicesArray ?? []) as { ServiceCode?: unknown; serviceCode?: unknown }[];
    const codigos = Array.isArray(lista) ? [...new Set(lista.map((x) => String(x?.ServiceCode ?? x?.serviceCode ?? '').trim()).filter(Boolean))] : [];
    if (codigos.length) cacheServicosLoja = { token: opts.token, em: Date.now(), codigos };
    return codigos;
  } catch { return []; }
}

/** Só para os testes. */
export function limparCacheServicosLoja() { cacheServicosLoja = null; }

/**
 * Códigos de serviço das transportadoras de etiqueta na Frenet (documentação oficial).
 * Entram sempre na lista tentada: a descoberta via /shipping/info pode vir vazia e,
 * sem isso, a Jadlog nunca era consultada — o código de 9 dígitos que a loja usa
 * (ex.: 632744339) só é reconhecido pelo serviço Jadlog.Package (F_3).
 */
export const SERVICOS_TRANSPORTADORAS = ['F_3', '04227'] as const;

/**
 * Ordem de tentativa, só Jadlog e Correios:
 * - código numérico (Jadlog 9/14 dígitos): só Jadlog (F_3), nunca os Correios;
 * - demais códigos: só os serviços dos Correios do .env (+ 04227).
 */
export function ordemServicos(codigo: string, servicosEnv: string[]): string[] {
  if (/^\d+$/.test(codigo)) return ['F_3'];
  const lista = [...servicosEnv, '04227'].map((s) => s.trim()).filter((s) => SERVICOS_CORREIOS.has(s));
  return [...new Set(lista)];
}


/** Página pública da Frenet: reconhece o código Jadlog de 9 dígitos que a API não devolve. */
export async function rastrearPaginaFrenet(codigo: string, opts: { fetch?: Fetch; timeoutMs?: number } = {}): Promise<ResultadoRastreio | null> {
  if (!/^\d{9,14}$/.test(codigo)) return null;
  const f = opts.fetch ?? fetch;
  try {
    const r = await f(`https://rastreio.frenet.com.br/JAD/${codigo}`, { signal: AbortSignal.timeout(opts.timeoutMs ?? 6000) });
    if (!r.ok) return null;
    const html = await r.text();
    const texto = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, '\n')
      .split('\n').map((x) => x.replace(/&amp;/g, '&').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&').trim()).filter(Boolean);
    const eventos: EventoRastreio[] = [];
    const jaViu = new Set<string>();
    const adicionar = (descricao: string, data: string, local: string) => {
      const chave = `${descricao}|${data}|${local}`;
      if (!descricao || jaViu.has(chave)) return;
      jaViu.add(chave);
      eventos.push({ data, local, descricao, categoria: classificarEventoDetalhado(descricao) ?? 'desconhecido' as CategoriaRastreio });
    };
    for (let i = 0; i < texto.length; i++) {
      const linha = texto[i] || '';
      // Formato em linhas separadas: descrição / data / "- local".
      if (/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}(:\d{2})?$/.test(texto[i + 1] || '') && /^- /.test(texto[i + 2] || '')) {
        adicionar(linha, texto[i + 1] || '', (texto[i + 2] || '').replace(/^- /, ''));
        continue;
      }
      // Formato numa linha só, como a página exibe: "ENTRADA — 11/12/2026 10:23:20 - CO SERRA 01".
      const junto = linha.match(/^(.+?)\s*[—–-]\s*(\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}(?::\d{2})?)\s*-\s*(.+)$/);
      if (junto) adicionar((junto[1] || '').trim(), junto[2] || '', (junto[3] || '').trim());
    }
    const uteis = eventos.filter((e, idx) => !(e.descricao.toUpperCase().includes('MOVIMENTAÇÃO INTERNA') && eventos.slice(0, idx).some((a) => a.local === e.local && a.descricao.toUpperCase().includes('MOVIMENTAÇÃO INTERNA'))));
    if (!uteis.length) return null;
    const { status, etapa, categoria, descricaoAtual } = classificarRastreio(uteis, {});
    return { encontrado: true, servico: 'Jadlog.Package', eventos: uteis, status, etapa, categoria, transportadora: 'transportadora', descricaoAtual, ultimaAtualizacao: uteis[0]?.data };
  } catch { return null; }
}

/**
 * Teto total de uma consulta: mesmo que alguma etapa pendure sem responder
 * (rede, DNS, corpo da resposta), quem chamou recebe erro em até `ms`.
 */
export async function comTeto<T>(promessa: Promise<T>, ms: number): Promise<T> {
  let relogio: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promessa,
      new Promise<never>((_, rejeitar) => { relogio = setTimeout(() => rejeitar(new Error('frenet_indisponivel')), ms); }),
    ]);
  } finally {
    if (relogio) clearTimeout(relogio);
  }
}

export async function rastrearFrenet(
  codigo: string,
  opts: { token: string; servicos: string[]; url?: string; fetch?: Fetch; timeoutMs?: number; tetoMs?: number },
): Promise<ResultadoRastreio> {
  const consultar = async (): Promise<ResultadoRastreio> => {
    // Código Jadlog: a página pública reconhece o que a API não devolve. Página e
    // API saem juntas (antes era uma depois da outra: até ~10 s); a página continua
    // tendo prioridade e, se ela responder, não esperamos a API terminar.
    if (/^\d{9,14}$/.test(codigo)) {
      const viaApi = rastrearComServicos(codigo, ordemServicos(codigo, opts.servicos), opts);
      viaApi.catch(() => { /* se a página responder, o resultado da API é descartado */ });
      const pg = await rastrearPaginaFrenet(codigo, opts);
      if (pg) return pg;
      return viaApi;
    }
    // Só Jadlog e Correios por enquanto: nada de descobrir e tentar todos os
    // serviços da loja um por um (era isso que deixava a busca carregando sem fim).
    return rastrearComServicos(codigo, ordemServicos(codigo, opts.servicos), opts);
  };
  // Teto total da consulta: a cliente nunca espera além disso por um rastreio.
  return comTeto(consultar(), opts.tetoMs ?? 12_000);
}

async function rastrearComServicos(
  codigo: string,
  servicos: string[],
  opts: { token: string; url?: string; fetch?: Fetch; timeoutMs?: number },
): Promise<ResultadoRastreio> {
  const f = opts.fetch ?? fetch;
  const base = (opts.url ?? 'https://api.frenet.com.br').replace(/\/$/, '');
  // Serviços consultados ao mesmo tempo: a resposta sai em até 4 s, não na soma de todos.
  const consultar = async (servico: string): Promise<ResultadoRastreio | null | 'falha'> => {
    let r: Response;
    try {
      r = await f(`${base}/tracking/trackinginfo`, {
        method: 'POST',
        headers: { token: opts.token, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ ShippingServiceCode: servico, TrackingNumber: codigo }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 4000),
      });
    } catch { return 'falha'; }
    if (!r.ok) return 'falha';
    const j = (await r.json().catch(() => ({}))) as TrackingResponse;
    const eventos = ordenarEventos((j.TrackingEvents ?? [])
      .filter((e) => e && (e.EventDescription || e.EventDateTime))
      .map((e) => {
        const descricao = String(e.EventDescription ?? '').trim();
        return { data: String(e.EventDateTime ?? ''), local: String(e.EventLocation ?? '').trim(), descricao, categoria: classificarEventoDetalhado(descricao) ?? 'desconhecido' as CategoriaRastreio };
      }));
    if (eventos.length) {
      const previsao = previsaoDaResposta(j);
      const { status, etapa, categoria, descricaoAtual } = classificarRastreio(eventos, { previsao });
      return {
        encontrado: true,
        servico: j.ServiceDescrition || undefined,
        eventos,
        status,
        etapa,
        categoria,
        transportadora: identificarTransportadora({
          servicoCodigo: servico,
          servicoNome: j.ServiceDescrition,
          codigo,
        }),
        descricaoAtual,
        previsao,
        ultimaAtualizacao: eventos[0]?.data || undefined,
      };
    }
    return null;
  };
  const resultados = await Promise.all(servicos.map(consultar));
  const achado = resultados.find((x): x is ResultadoRastreio => !!x && x !== 'falha');
  if (achado) return achado;
  const falhas = resultados.filter((x) => x === 'falha').length;
  if (falhas === servicos.length) throw new Error('frenet_indisponivel');
  return {
    encontrado: false,
    eventos: [],
    categoria: 'indisponivel',
    transportadora: identificarTransportadora({ codigo }),
  };
}
