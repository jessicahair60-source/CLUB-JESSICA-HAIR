import type { Db } from './db.js';
import { getSettings } from './settings.js';
import { mediaUrl } from './uploads.js';

/** Marcadores que os textos dos benefícios podem usar; o valor vem das Configurações do painel. */
export const MARCADORES: Record<string, string> = {
  desconto: 'Desconto VIP por pedido',
  comissao: 'Comissão por pedido indicado',
  dias_liberacao: 'Dias para liberar a comissão',
  pontos: 'Pontos para completar o cartão',
  pct: 'Desconto da recompensa (%)',
  dias_guardados: 'Dias que os pontos ficam guardados',
  mensalidade: 'Valor da mensalidade',
  prazo_saque: 'Prazo para pagar o resgate (dias)',
};

const brl = (c: number) => 'R$ ' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export async function valoresBeneficios(db: Db): Promise<Record<string, string>> {
  const s = await getSettings(db, ['vip_discount_cents', 'referral_commission_cents', 'referral_release_days', 'loyalty_stamps_required',
    'loyalty_discount_percent', 'loyalty_grace_days', 'vip_price_cents', 'payout_days']);
  return {
    desconto: brl(Number(s.vip_discount_cents) || 1000),
    comissao: brl(Number(s.referral_commission_cents) || 1000),
    dias_liberacao: String(Number(s.referral_release_days) || 7),
    pontos: String(Number(s.loyalty_stamps_required) || 10),
    pct: String(Number(s.loyalty_discount_percent) || 50),
    dias_guardados: String(Number(s.loyalty_grace_days ?? 90) || 0),
    mensalidade: brl(Number(s.vip_price_cents) || 1490),
    prazo_saque: String(Number(s.payout_days) || 5),
  };
}

export const preencher = (texto: string, v: Record<string, string>) => texto.replace(/\{([a-z_]+)\}/g, (m, k) => v[k] ?? m);
const linhas = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);

export interface LinhaBeneficio {
  slug: string; nome: string; titulo: string; descricao: string; como_funciona: string; regulamento: string;
  botao_texto: string; botao_destino: string; banner_id: string | null; posicao: number; visivel: boolean; status: string;
  b_media: string | null; b_path: string | null; b_titulo: string | null;
}

export const SELECT_BENEFICIO = `select x.*, b.media_id as b_media, b.image_path as b_path, b.title as b_titulo
  from beneficios x left join banners b on b.id = x.banner_id`;

export const imagemBanner = (r: LinhaBeneficio) => (r.b_media ? mediaUrl(r.b_media) : r.b_path) || null;

/** Benefício pronto para a cliente: marcadores trocados pelos valores atuais, listas já separadas. */
export function paraCliente(r: LinhaBeneficio, v: Record<string, string>) {
  return {
    slug: r.slug,
    nome: preencher(r.nome, v),
    titulo: preencher(r.titulo, v),
    descricao: preencher(r.descricao, v).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    comoFunciona: linhas(preencher(r.como_funciona, v)),
    regulamento: linhas(preencher(r.regulamento, v)),
    botao: r.botao_texto && r.botao_destino ? { texto: preencher(r.botao_texto, v), link: r.botao_destino } : null,
    status: r.status,
    banner: imagemBanner(r) ? { imagem: imagemBanner(r), titulo: r.b_titulo } : null,
  };
}
