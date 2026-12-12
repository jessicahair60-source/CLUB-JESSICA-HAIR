/**
 * Rastreio pela API da Frenet (POST /tracking/trackinginfo).
 * A Frenet exige o código do serviço de entrega (ShippingServiceCode) junto com o código de rastreio.
 * A cliente só sabe o código de rastreio, então tentamos os serviços da loja em ordem
 * (FRENET_SERVICOS no .env) até um deles devolver movimentação.
 */
export interface EventoRastreio { data: string; local: string; descricao: string }
export type StatusRastreio = 'postado' | 'em_transito' | 'saiu_para_entrega' | 'entregue' | 'problema';
export interface ResultadoRastreio {
  encontrado: boolean;
  servico?: string;
  eventos: EventoRastreio[];
  /** Status derivado da movimentação (só quando encontrado). */
  status?: StatusRastreio;
  /** Etapa do fluxo 1-4: postado, em trânsito, saiu para entrega, entregue. */
  etapa?: number;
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

/** Classifica um evento isolado pela descrição. Devolve null se não reconhecer. */
export function classificarEvento(descricao: string): StatusRastreio | null {
  const d = semAcento(descricao || '');
  if (!d.trim()) return null;
  // Problema vem antes de "entregue": "tentativa de entrega não realizada" não é entrega.
  if (/tentativa.*nao realizad|nao foi possivel entregar|nao entregue|destinatario ausente|carteiro nao atendido|endereco (insuficiente|incorreto|incompleto|inexistente)|numero inexistente|cliente mudou|mudou-se|devolu|devolvid|retornando ao remetente|retorno ao remetente|extravi|roubad|furtad|avariad|recusad|falha na entrega|aguardando retirada/.test(d)) return 'problema';
  if (/entrega efetuada|objeto entregue|entregue ao destinatario|entregue a|entregue$|entregue\s|entrega realizada|recebido pelo destinatario/.test(d)) return 'entregue';
  if (/saiu para entrega|em rota de entrega|saiu para ser entregue/.test(d)) return 'saiu_para_entrega';
  if (/objeto postado|postado|postagem|coletado|coleta realizada|recebido pela transportadora/.test(d)) return 'postado';
  if (/encaminhad|em transito|transito|chegou|saiu d[aeo] unidade|transferid|recebido n[aeo] unidade|em distribuicao|unidade de tratamento|unidade de distribuicao|a caminho/.test(d)) return 'em_transito';
  return null;
}

const ETAPA: Record<Exclude<StatusRastreio, 'problema'>, number> = {
  postado: 1, em_transito: 2, saiu_para_entrega: 3, entregue: 4,
};

/**
 * Status geral a partir dos eventos (mais recente primeiro):
 * entregue se qualquer evento confirmar a entrega; senão vale o evento mais
 * recente; descrição desconhecida com movimentação conta como em trânsito.
 * A etapa é a maior já atingida no fluxo (problema não volta a barra).
 */
export function classificarRastreio(eventos: EventoRastreio[]): { status: StatusRastreio; etapa: number } {
  const classes = eventos.map((e) => classificarEvento(e.descricao));
  let etapa = 1;
  for (const c of classes) if (c && c !== 'problema') etapa = Math.max(etapa, ETAPA[c]);
  if (classes.includes('entregue')) return { status: 'entregue', etapa: 4 };
  const atual = classes[0];
  if (atual === 'problema') {
    // Tentativa/ausente/endereço/retirada só acontecem na fase de entrega.
    const d = semAcento(eventos[0]?.descricao || '');
    if (/tentativa|ausente|endereco|retirada|nao entregue|nao foi possivel entregar|falha na entrega/.test(d)) etapa = Math.max(etapa, 3);
    else etapa = Math.max(etapa, 2);
    return { status: 'problema', etapa };
  }
  if (atual) return { status: atual, etapa: Math.max(etapa, ETAPA[atual]) };
  // Movimentação sem descrição reconhecida: já saiu da postagem.
  return { status: 'em_transito', etapa: Math.max(etapa, 2) };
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

export async function rastrearFrenet(
  codigo: string,
  opts: { token: string; servicos: string[]; url?: string; fetch?: Fetch; timeoutMs?: number },
): Promise<ResultadoRastreio> {
  const f = opts.fetch ?? fetch;
  const base = (opts.url ?? 'https://api.frenet.com.br').replace(/\/$/, '');
  let falhas = 0;
  for (const servico of opts.servicos) {
    let r: Response;
    try {
      r = await f(`${base}/tracking/trackinginfo`, {
        method: 'POST',
        headers: { token: opts.token, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ ShippingServiceCode: servico, TrackingNumber: codigo }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 8000),
      });
    } catch { falhas++; continue; }
    if (!r.ok) { falhas++; continue; }
    const j = (await r.json().catch(() => ({}))) as TrackingResponse;
    const eventos = ordenarEventos((j.TrackingEvents ?? [])
      .filter((e) => e && (e.EventDescription || e.EventDateTime))
      .map((e) => ({ data: String(e.EventDateTime ?? ''), local: String(e.EventLocation ?? '').trim(), descricao: String(e.EventDescription ?? '').trim() })));
    if (eventos.length) {
      const { status, etapa } = classificarRastreio(eventos);
      return {
        encontrado: true,
        servico: j.ServiceDescrition || undefined,
        eventos,
        status,
        etapa,
        previsao: previsaoDaResposta(j),
        ultimaAtualizacao: eventos[0]?.data || undefined,
      };
    }
  }
  if (falhas === opts.servicos.length) throw new Error('frenet_indisponivel');
  return { encontrado: false, eventos: [] };
}
