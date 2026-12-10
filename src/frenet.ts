/**
 * Rastreio pela API da Frenet (POST /tracking/trackinginfo).
 * A Frenet exige o código do serviço de entrega (ShippingServiceCode) junto com o código de rastreio.
 * A cliente só sabe o código de rastreio, então tentamos os serviços da loja em ordem
 * (FRENET_SERVICOS no .env) até um deles devolver movimentação.
 */
export interface EventoRastreio { data: string; local: string; descricao: string }
export interface ResultadoRastreio { encontrado: boolean; servico?: string; eventos: EventoRastreio[] }

type Fetch = typeof fetch;

interface TrackingEvent { EventDateTime?: string; EventLocation?: string; EventDescription?: string }
interface TrackingResponse { ErrorMessage?: string | null; ServiceDescrition?: string; TrackingEvents?: TrackingEvent[] | null }

export function codigoValido(codigo: string): boolean {
  return /^[A-Z0-9]{8,30}$/.test(codigo);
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
    const eventos = (j.TrackingEvents ?? [])
      .filter((e) => e && (e.EventDescription || e.EventDateTime))
      .map((e) => ({ data: String(e.EventDateTime ?? ''), local: String(e.EventLocation ?? '').trim(), descricao: String(e.EventDescription ?? '').trim() }));
    if (eventos.length) return { encontrado: true, servico: j.ServiceDescrition || undefined, eventos };
  }
  if (falhas === opts.servicos.length) throw new Error('frenet_indisponivel');
  return { encontrado: false, eventos: [] };
}
