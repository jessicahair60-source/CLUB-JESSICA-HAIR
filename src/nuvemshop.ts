/**
 * Conversa com a API da Nuvemshop (https://api.nuvemshop.com.br/v1/{loja}).
 * Autenticação: cabeçalho "Authentication: bearer {token}" (sim, "Authentication", não "Authorization").
 * Sem NUVEMSHOP_TOKEN e NUVEMSHOP_LOJA_ID no .env, nada aqui é chamado.
 */
export interface ProdutoLoja { id: number; nome: string; foto: string | null; fotos: string[]; descricao: string; video: string | null; precoCentavos: number; precoPromoCentavos: number | null; caminho: string; varianteId: number | null; criadoEm: string | null }
export interface PedidoLoja {
  id: string; numero: string; pago: boolean; cancelado: boolean; totalCentavos: number;
  telefone: string | null; email: string | null; cupons: string[]; pagoEm: string | null;
}

type Fetch = typeof fetch;

const centavos = (v: unknown): number | null => {
  const n = Number(v);
  return v === null || v === undefined || v === '' || !Number.isFinite(n) ? null : Math.round(n * 100);
};
const pt = (v: any): string => (typeof v === 'string' ? v : v?.pt ?? Object.values(v ?? {})[0] ?? '') as string;

export class Nuvemshop {
  private base: string;
  constructor(private opts: { token: string; lojaId: string; fetch?: Fetch; api?: string }) {
    this.base = `${(opts.api ?? 'https://api.nuvemshop.com.br/v1').replace(/\/$/, '')}/${opts.lojaId}`;
  }

  private async chamar(metodo: string, caminho: string, corpo?: unknown): Promise<any> {
    const f = this.opts.fetch ?? fetch;
    const r = await f(this.base + caminho, {
      method: metodo,
      headers: {
        Authentication: `bearer ${this.opts.token}`,
        'User-Agent': 'Jessica Hair Club app',
        'content-type': 'application/json',
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: AbortSignal.timeout(15000),
    });
    if (r.status === 404 && metodo === 'GET') return [];
    if (!r.ok) throw new Error(`Nuvemshop ${metodo} ${caminho}: ${r.status}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  }

  /** Produtos publicados, com o preço da primeira variação. */
  async produtos(): Promise<ProdutoLoja[]> {
    const todos: ProdutoLoja[] = [];
    for (let pagina = 1; pagina <= 10; pagina++) {
      const lista = await this.chamar('GET', `/products?published=true&per_page=200&page=${pagina}`);
      if (!Array.isArray(lista) || !lista.length) break;
      for (const p of lista) {
        const v = p.variants?.[0] ?? {};
        const preco = centavos(v.price);
        if (preco === null) continue;
        const promo = centavos(v.promotional_price);
        todos.push({
          id: p.id,
          nome: pt(p.name).trim(),
          foto: p.images?.[0]?.src ?? null,
          fotos: (p.images ?? []).map((i: any) => i.src).filter(Boolean).slice(0, 8),
          descricao: pt(p.description).replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&(a|e|i|o|u|A|E|I|O|U)acute;/g,(m: string, v: string) => ({a:'á',e:'é',i:'í',o:'ó',u:'ú',A:'Á',E:'É',I:'Í',O:'Ó',U:'Ú'} as Record<string,string>)[v] ?? m).replace(/&(a|e|i|o|u)circ;/g,(m: string, v: string) => ({a:'â',e:'ê',i:'î',o:'ô',u:'û'} as Record<string,string>)[v] ?? m).replace(/&(a|o)tilde;/g,(_m: string, v: string) => v==='a'?'ã':'õ').replace(/&ccedil;/g,'ç').replace(/&Ccedil;/g,'Ç').replace(/&Otilde;/g,'Õ').replace(/&Atilde;/g,'Ã').replace(/&deg;/g,'°').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 2000),
          video: typeof p.video_url === 'string' && p.video_url ? p.video_url : null,
          precoCentavos: preco,
          precoPromoCentavos: promo !== null && promo > 0 && promo < preco ? promo : null,
          caminho: `/produtos/${pt(p.handle)}/`, varianteId: v.id ?? null,
          criadoEm: typeof p.created_at === 'string' ? p.created_at : null,
        });
      }
      if (lista.length < 200) break;
    }
    return todos;
  }

  /** Cupom de valor fixo (R$). Devolve o id do cupom na Nuvemshop. */
  /** Pedido rascunho: devolve link direto do checkout (tela de preencher dados). */
  async criarCheckout(varianteId: number, cupom: string | null): Promise<string | null> {
    const r = await this.chamar('POST', '/draft_orders', {
      products: [{ variant_id: varianteId, quantity: 1 }],
      ...(cupom ? { coupon: cupom } : {}),
    });
    return r?.checkout_url ?? r?.abandoned_checkout_url ?? null;
  }

  async criarCupom(codigo: string, valorCentavos: number, fim: Date | null, maxUsos?: number): Promise<string> {
    const r = await this.chamar('POST', '/coupons', {
      code: codigo,
      type: 'absolute',
      value: (valorCentavos / 100).toFixed(2),
      ...(maxUsos ? { max_uses: maxUsos } : {}),
      ...(fim ? { end_date: fim.toISOString().slice(0, 10) } : {}),
    });
    return String(r?.id ?? '');
  }

  /** Cupom percentual (ex.: 10 = 10% OFF), 1 uso, com data final. Devolve o id. */
  async criarCupomPercentual(codigo: string, percentual: number, fim: Date): Promise<string> {
    const r = await this.chamar('POST', '/coupons', {
      code: codigo,
      type: 'percentage',
      value: String(percentual),
      max_uses: 1,
      end_date: fim.toISOString().slice(0, 10),
    });
    return String(r?.id ?? '');
  }

  async apagarCupom(id: string): Promise<void> {
    await this.chamar('DELETE', `/coupons/${encodeURIComponent(id)}`);
  }

  /** Pedidos alterados desde a data (para ver pagamentos, cancelamentos e devoluções). */
  async pedidosDesde(desde: Date): Promise<PedidoLoja[]> {
    const todos: PedidoLoja[] = [];
    for (let pagina = 1; pagina <= 20; pagina++) {
      const lista = await this.chamar('GET', `/orders?updated_at_min=${encodeURIComponent(desde.toISOString())}&per_page=200&page=${pagina}`);
      if (!Array.isArray(lista) || !lista.length) break;
      for (const o of lista) {
        todos.push({
          id: String(o.id),
          numero: String(o.number ?? o.id),
          pago: o.payment_status === 'paid',
          cancelado: o.status === 'cancelled' || ['refunded', 'voided'].includes(o.payment_status),
          totalCentavos: centavos(o.total) ?? 0,
          telefone: o.contact_phone || o.customer?.phone || o.billing_phone || null,
          email: o.contact_email || o.customer?.email || null,
          cupons: (Array.isArray(o.coupon) ? o.coupon : []).map((c: any) => String(c?.code ?? '').toUpperCase()).filter(Boolean),
          pagoEm: o.paid_at ?? null,
        });
      }
      if (lista.length < 200) break;
    }
    return todos;
  }
}

/** Link que abre a loja já com o cupom aplicado (recurso da Nuvemshop: /discount/CODIGO). */
export function linkComCupom(loja: string, codigo: string, caminho = '/'): string {
  return `${loja.replace(/\/$/, '')}/discount/${encodeURIComponent(codigo)}?redirect_to=${encodeURIComponent(caminho)}`;
}
