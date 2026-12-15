import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { AppDeps } from '../server.js';
import { getSettings } from '../settings.js';
import { valoresBeneficios, paraCliente, SELECT_BENEFICIO, type LinhaBeneficio } from '../beneficios.js';
import { mediaUrl, saveUpload, UploadError, readMedia } from '../uploads.js';
import { normalizePhone } from '../util.js';
import { requireLogin } from '../auth.js';
import { rastrearFrenet, codigoValido } from '../frenet.js';
import { chavesVapid, boasVindas } from '../push.js';
import { linkComCupom, type ProdutoLoja } from '../nuvemshop.js';
import { vipAte, cupomVip, cupomApp, codigoIndicacao, cupomIndicacao, usosCupomMes, expirarPontosFidelidade, cupomRecompensa } from '../clube.js';
import { saldoDisponivel, chavePix, pedirSaque, SaqueErro, type TipoPix } from '../saque.js';
import { createTicket, SUPPORT_CATEGORIES, publicTicketView } from '../support.js';


/** Link do botão Comprar: checkout direto da Nuvemshop (/comprar/{variante}-1/ cai na tela do e-mail). Sem variante, abre o produto. */
function linkCompra(loja: string, p: { varianteId: number | null; caminho: string }, cupom: string | null): string {
  const destino = p.varianteId ? `/comprar/${p.varianteId}-1/` : p.caminho;
  return cupom ? linkComCupom(loja, cupom, destino) : loja + destino;
}

export async function countActiveVip(db: AppDeps['db']): Promise<number> {
  // Só conta assinatura com pagamento confirmado e período em vigor.
  const r = await db.query<{ n: string }>(
    `select count(distinct user_id)::text as n from subscriptions
      where status = 'ativa' and current_period_end > now()`,
  );
  return Number(r.rows[0]?.n ?? 0);
}

/** "desenho|texto" → { desenho, texto } */
const etapa = (linha: string): { desenho: string; texto: string; secao?: string } => {
  if (/^##\s+/.test(linha)) return { secao: linha.replace(/^##\s+/, '').trim(), desenho: '', texto: '' };
  const i = linha.indexOf('|');
  return i > 0 && i < 20 ? { desenho: linha.slice(0, i).trim(), texto: linha.slice(i + 1).trim() } : { desenho: '', texto: linha.trim() };
};

export async function publicRoutes(app: FastifyInstance, deps: AppDeps) {
  const { db, env } = deps;
  // Todo o conteúdo do app exige cadastro (pedido da Jessica em 10/12/2026).
  const logada = { preHandler: requireLogin };

  app.get('/api/config', async () => {
    const fid = (await db.query<{ status: string }>(`select status from beneficios where slug = 'fidelidade'`)).rows[0];
    const s = await getSettings(db, ['vip_price_cents', 'support_response_hours', 'store_url', 'whatsapp_number', 'home_hero_media_id', 'raffle_goal_subscribers', 'raffle_enabled', 'referral_commission_cents', 'loyalty_discount_percent', 'loyalty_stamps_required', 'vip_discount_cents', 'vip_kits_per_month', 'app_coupon_percent', 'video_vip_media_id']);
    return {
      appCouponPercent: Number(s.app_coupon_percent ?? 10) || 0,
      vipDiscountCents: Number(s.vip_discount_cents) || 1000,
      vipKitsPorMes: usosCupomMes(s.vip_kits_per_month),
      vipPriceCents: s.vip_price_cents,
      supportResponseHours: s.support_response_hours,
      storeUrl: s.store_url || null,
      whatsapp: s.whatsapp_number || null,
      heroUrl: mediaUrl(s.home_hero_media_id as string | null),
      raffleGoal: s.raffle_goal_subscribers,
      raffleEnabled: s.raffle_enabled === true,
      referralCommissionCents: s.referral_commission_cents,
      loyaltyDiscountPercent: s.loyalty_discount_percent,
      loyaltyStampsRequired: s.loyalty_stamps_required,
      // Cartão fidelidade só aparece como ativo quando a página dele estiver "Ativo" no painel.
      fidelidadeAtiva: !fid || fid.status === 'ativo',
      // A assinatura só abre quando um provedor de pagamento estiver configurado (etapa 2).
      subscriptionsOpen: Boolean(env.KIWIFY_CHECKOUT_URL),
      checkoutUrl: env.KIWIFY_CHECKOUT_URL || null,
      videoVipUrl: mediaUrl(s.video_vip_media_id as string | null),
      vipAssinantes: Number((await db.query<{ n: string }>(`select count(distinct user_id)::text n from subscriptions where status='ativa' and current_period_end > now()`)).rows[0]?.n || 0),
    };
  });


  // Webhook Kiwify: pagou/renovou ativa VIP; cancelou/atrasou/estornou encerra.
  app.post('/api/webhooks/kiwify', async (req, reply) => {
    const body: any = req.body || {};
    const token = String(body.token || req.headers['x-kiwify-token'] || '');
    if (env.KIWIFY_WEBHOOK_TOKEN && token !== env.KIWIFY_WEBHOOK_TOKEN) return reply.code(401).send({ erro: 'token inválido' });
    const evento = String(body.webhook_event_type || body.event || '').toLowerCase();
    const email = String(body.Customer?.email || body.customer?.email || body.email || '').trim().toLowerCase();
    const fone = String(body.Customer?.mobile || body.customer?.mobile || '').replace(/\D/g, '');
    const pedido = String(body.order_id || body.id || body.Subscription?.id || '');
    if (!email && !fone) return { ok: true, ignorado: 'sem cliente' };
    const u = await db.query<any>(
      `select id from users where deleted_at is null and (lower(email)=$1 or ($2 <> '' and phone like '%' || right($2, 11))) limit 1`, [email, fone]);
    if (!u.rows[0]) return { ok: true, ignorado: 'cliente não encontrado' };
    const userId = u.rows[0].id;
    const aprovado = /order_approved|subscription_renewed|approved|paid/.test(evento);
    const encerrado = /subscription_canceled|subscription_late|order_refunded|chargeback|cancel|refund|late/.test(evento);
    // Estorno e chargeback encerram na hora; cancelamento mantém as vantagens até o fim do período já pago.
    const estorno = /refund|chargeback/.test(evento);
    if (aprovado) {
      await db.query(`update subscriptions set status='encerrada', updated_at=now() where user_id=$1 and status in ('pendente','inadimplente')`, [userId]);
      await db.query(
        `insert into subscriptions (user_id, provider, provider_subscription_id, status, amount_cents, current_period_end, next_charge_at)
         values ($1,'kiwify',$2,'ativa',1490, now() + interval '32 days', now() + interval '30 days')
         on conflict (provider, provider_subscription_id) do update set status='ativa', current_period_end=now() + interval '32 days', next_charge_at=now() + interval '30 days', canceled_at=null, updated_at=now()`,
        [userId, pedido || `kiwify-${userId}`]);
    } else if (encerrado) {
      await db.query(`update subscriptions set status='cancelada', canceled_at=now(), updated_at=now()${estorno ? ', current_period_end=least(current_period_end, now())' : ''} where user_id=$1 and provider='kiwify' and status in ('ativa','pendente','inadimplente'${estorno ? ",'cancelada'" : ''})`, [userId]);
    }
    return { ok: true };
  });

  app.get('/api/clube/progresso', logada, async () => {
    const s = await getSettings(db, ['raffle_goal_subscribers']);
    return { ativas: await countActiveVip(db), meta: Number(s.raffle_goal_subscribers ?? 50) };
  });

  // ───── Manual de cuidados (público, sem cadastro) ─────
  app.get('/api/manual', logada, async () => {
    const r = await db.query(
      `select c.slug, c.title, c.description, c.cover_media_id,
              count(a.id) filter (where a.status = 'publicado')::int as artigos
         from manual_categories c left join manual_articles a on a.category_id = c.id
        where c.active
        group by c.id order by c.position, c.title`,
    );
    const v = await db.query<any>('select step, label, title, caption, youtube_id, guide, support_text, products, products_note from manual_videos where active order by step, position, created_at');
    const { manual_dicas, manual_produtos } = await getSettings(db, ['manual_dicas', 'manual_produtos']);
    return {
      videos: v.rows.map((x) => ({ passo: x.step, rotulo: x.label, titulo: x.title, legenda: x.caption, youtube: x.youtube_id, apoio: x.support_text || '', produtos: Array.isArray(x.products) ? x.products : [], avisoProdutos: x.products_note || '', passoAPasso: String(x.guide || '').split('\n').filter(Boolean).map(etapa) })),
      produtos: Array.isArray(manual_produtos) ? manual_produtos : [],
      dicas: Array.isArray(manual_dicas) ? manual_dicas.map((d) => etapa(String(d))) : [],
      categorias: r.rows.map((c: any) => ({ slug: c.slug, titulo: c.title, descricao: c.description, capa: mediaUrl(c.cover_media_id), artigos: c.artigos })),
    };
  });

  app.get<{ Params: { slug: string } }>('/api/manual/:slug', logada, async (req, reply) => {
    const c = (await db.query('select id, slug, title, description, cover_media_id from manual_categories where slug = $1 and active', [req.params.slug])).rows[0] as any;
    if (!c) return reply.code(404).send({ erro: 'Categoria não encontrada.' });
    const a = await db.query(
      `select slug, title, summary, cover_media_id, video_media_id, video_url from manual_articles
        where category_id = $1 and status = 'publicado' order by position, published_at`,
      [c.id],
    );
    return {
      categoria: { slug: c.slug, titulo: c.title, descricao: c.description, capa: mediaUrl(c.cover_media_id) },
      artigos: a.rows.map((x: any) => ({ slug: x.slug, titulo: x.title, resumo: x.summary, capa: mediaUrl(x.cover_media_id), temVideo: !!(x.video_media_id || x.video_url) })),
    };
  });

  app.get<{ Params: { slug: string; artigo: string } }>('/api/manual/:slug/:artigo', logada, async (req, reply) => {
    const r = await db.query(
      `select a.slug, a.title, a.summary, a.body, a.cover_media_id, a.video_media_id, a.video_url, a.updated_at,
              c.slug as cat_slug, c.title as cat_title
         from manual_articles a join manual_categories c on c.id = a.category_id
        where c.slug = $1 and a.slug = $2 and a.status = 'publicado' and c.active`,
      [req.params.slug, req.params.artigo],
    );
    const a = r.rows[0] as any;
    if (!a) return reply.code(404).send({ erro: 'Conteúdo não encontrado.' });
    return {
      artigo: {
        slug: a.slug, titulo: a.title, resumo: a.summary, texto: a.body, capa: mediaUrl(a.cover_media_id),
        video: mediaUrl(a.video_media_id), videoLink: a.video_url, atualizado: a.updated_at,
        categoria: { slug: a.cat_slug, titulo: a.cat_title },
      },
    };
  });

  // ───── Perguntas frequentes (público) ─────
  // ───── Catálogo da Nuvemshop: preço normal e preço VIP ─────
  let cacheProdutos: { em: number; lista: ProdutoLoja[] } | null = null;
  app.get('/api/catalogo', logada, async (req) => {
    const ns = deps.nuvemshop;
    const loja = env.NUVEMSHOP_LOJA_URL.replace(/\/$/, '');
    const { vip_discount_cents, vip_kits_per_month } = await getSettings(db, ['vip_discount_cents', 'vip_kits_per_month']);
    const desconto = Number(vip_discount_cents) || 1000;
    const kitsPorMes = usosCupomMes(vip_kits_per_month);
    const ate = await vipAte(db, req.user!.id);
    if (!ns) return { conectada: false, vip: !!ate, descontoVipCentavos: desconto, kitsPorMes, carrinho: loja + '/comprar/', favoritos: [], produtos: [] };
    if (!cacheProdutos || Date.now() - cacheProdutos.em > 10 * 60_000) {
      try { cacheProdutos = { em: Date.now(), lista: await ns.produtos() }; }
      catch (e) { req.log.warn({ err: String(e) }, 'produtos da Nuvemshop indisponíveis'); if (!cacheProdutos) return { conectada: true, erro: true, vip: !!ate, descontoVipCentavos: desconto, produtos: [] }; }
    }
    let cupom: string | null = null;
    let percentualApp = 0;
    if (ate) cupom = await cupomVip(db, ns, req.user!.id).catch((e) => { req.log.warn({ err: String(e) }, 'cupom VIP não criado'); return null; });
    // Cupom é só VIP (decisão da Jessica): não-VIP vê preço normal e quanto pagaria sendo VIP.
    return {
      conectada: true,
      vip: !!ate,
      cupomAplicado: !!cupom,
      cupomPercentual: percentualApp,
      descontoVipCentavos: desconto,
      kitsPorMes,
      lojaComDesconto: cupom ? linkComCupom(loja, cupom) : null,
      carrinho: cupom ? linkComCupom(loja, cupom, '/comprar/') : loja + '/comprar/',
      favoritos: (await db.query<{ product_id: string }>('select product_id from favorites where user_id = $1', [req.user!.id])).rows.map((f) => Number(f.product_id)),
      produtos: cacheProdutos.lista.map((p) => {
        const preco = p.precoPromoCentavos ?? p.precoCentavos;
        return {
          id: p.id,
          criadoEm: p.criadoEm,
          nome: p.nome,
          foto: p.foto,
          precoCentavos: preco,
          precoAntigoCentavos: p.precoPromoCentavos ? p.precoCentavos : null,
          precoVipCentavos: Math.max(preco - desconto, 0),
          precoAppCentavos: percentualApp ? Math.round(preco * (100 - percentualApp) / 100) : preco,
          fotos: p.fotos, descricao: p.descricao, video: p.video, varianteId: p.varianteId,
          // Comprar abre direto o checkout da Nuvemshop (tela do e-mail) com 1 unidade; o formato precisa terminar em -1/.
          link: linkCompra(loja, p, cupom),
        };
      }),
    };
  });

  // ───── Exemplo real de preço VIP (início e Clube VIP): um cabelo da loja, sem criar cupom ─────
  app.get('/api/vitrine-vip', logada, async (req) => {
    const ns = deps.nuvemshop;
    if (!ns) return { produto: null };
    if (!cacheProdutos || Date.now() - cacheProdutos.em > 10 * 60_000) {
      try { cacheProdutos = { em: Date.now(), lista: await ns.produtos() }; }
      catch (e) { req.log.warn({ err: String(e) }, 'produtos da Nuvemshop indisponíveis'); if (!cacheProdutos) return { produto: null }; }
    }
    const { vip_discount_cents } = await getSettings(db, ['vip_discount_cents']);
    const desconto = Number(vip_discount_cents) || 1000;
    const loja = env.NUVEMSHOP_LOJA_URL.replace(/\/$/, '');
    const comFoto = cacheProdutos.lista.filter((p) => p.foto && (p.precoPromoCentavos ?? p.precoCentavos) > desconto);
    // O cabelo Bella (escolha da Jessica); sem ele, um cabelo a partir de R$ 100; sem isso, o mais caro com foto.
    const semAc = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const p = comFoto.find((x) => /\bbella\b/.test(semAc(x.nome)))
      ?? comFoto.find((x) => (x.precoPromoCentavos ?? x.precoCentavos) >= 10000)
      ?? comFoto.sort((a, b) => (b.precoPromoCentavos ?? b.precoCentavos) - (a.precoPromoCentavos ?? a.precoCentavos))[0];
    if (!p) return { produto: null };
    const preco = p.precoPromoCentavos ?? p.precoCentavos;
    return { produto: { nome: p.nome, foto: p.foto, precoCentavos: preco, precoVipCentavos: Math.max(preco - desconto, 0), link: loja + p.caminho } };
  });

  app.post<{ Body: { varianteId?: number } }>('/api/comprar', logada, async (req) => {
    const ns = deps.nuvemshop;
    const varianteId = Number(req.body?.varianteId);
    if (!ns || !varianteId) return { url: null };
    const ate = await vipAte(db, req.user!.id);
    const cupom = ate ? await cupomVip(db, ns, req.user!.id).catch(() => null) : null;
    const url = await ns.criarCheckout(varianteId, cupom).catch((e) => { req.log.warn({ err: String(e) }, 'checkout direto indisponível'); return null; });
    return { url };
  });

  // ───── Favoritos (coração nos produtos) ─────
  app.post<{ Params: { id: string } }>('/api/favoritos/:id', { ...logada, config: { rateLimit: { max: 120, timeWindow: '10 minutes' } } }, async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return reply.code(400).send({ erro: 'Produto inválido.' });
    const n = (await db.query<{ n: number }>('select count(*)::int n from favorites where user_id = $1', [req.user!.id])).rows[0]!.n;
    if (n >= 300) return reply.code(400).send({ erro: 'Você já tem muitos favoritos. Tire alguns para salvar novos.' });
    await db.query('insert into favorites (user_id, product_id) values ($1, $2) on conflict do nothing', [req.user!.id, id]);
    return { ok: true };
  });
  app.delete<{ Params: { id: string } }>('/api/favoritos/:id', logada, async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return reply.code(400).send({ erro: 'Produto inválido.' });
    await db.query('delete from favorites where user_id = $1 and product_id = $2', [req.user!.id, id]);
    return { ok: true };
  });

  // ───── Cupons de desconto da cliente ─────
  app.get('/api/cupons', logada, async (req) => {
    const ns = deps.nuvemshop;
    const loja = env.NUVEMSHOP_LOJA_URL.replace(/\/$/, '');
    const s = await getSettings(db, ['vip_discount_cents', 'vip_kits_per_month']);
    const valor = Number(s.vip_discount_cents) || 1000, kits = usosCupomMes(s.vip_kits_per_month);
    const ate = await vipAte(db, req.user!.id);
    if (!ate) {
      if (!ns) return { vip: false, valorCentavos: valor, kitsPorMes: kits, lojaConectada: false, cupons: [] };
      return { vip: false, valorCentavos: valor, kitsPorMes: kits, lojaConectada: true, cupons: [] };
    }
    if (!ns) return { vip: true, valorCentavos: valor, kitsPorMes: kits, lojaConectada: false, cupons: [] };
    const codigo = await cupomVip(db, ns, req.user!.id).catch((e) => { req.log.warn({ err: String(e) }, 'cupom VIP não criado'); return null; });
    const recompensa = await cupomRecompensa(db, ns, req.user!.id).catch(() => null);
    const fimMes = new Date(); fimMes.setMonth(fimMes.getMonth() + 1, 0);
    const cupons = [
      ...(recompensa ? [{ codigo: recompensa.codigo, titulo: `${recompensa.percentual}% OFF — cartão fidelidade completo! 👑`, validoAte: new Date(Date.now() + 90 * 86400000).toISOString(), link: linkComCupom(loja, recompensa.codigo) }] : []),
      ...(codigo ? [{ codigo, titulo: `${(valor / 100).toFixed(2).replace('.', ',')} OFF VIP`, validoAte: (ate < fimMes ? ate : fimMes).toISOString(), link: linkComCupom(loja, codigo) }] : []),
    ];
    return { vip: true, valorCentavos: valor, kitsPorMes: kits, lojaConectada: true, ...(cupons.length ? {} : { erro: true }), cupons };
  });

  // ───── Cartão fidelidade e pedidos da cliente ─────
  app.get('/api/clube/meu', logada, async (req) => {
    const id = req.user!.id;
    const ate = await vipAte(db, id);
    await expirarPontosFidelidade(db, id);
    const s = await getSettings(db, ['loyalty_stamps_required']);
    const selos = await db.query<{ n: number }>(
      `select count(*)::int as n from loyalty_stamps st join loyalty_cycles c on c.id = st.cycle_id
        where st.user_id = $1 and st.status = 'valido' and c.completed_at is null`, [id]);
    // "Membro desde": início da assinatura VIP que está valendo agora.
    const desde = ate ? (await db.query<{ d: string }>(
      `select created_at as d from subscriptions
        where user_id = $1 and status in ('ativa', 'cancelada') and current_period_end > now() order by created_at asc limit 1`, [id])).rows[0]?.d ?? null : null;
    return { vip: !!ate, vipAte: ate, vipDesde: desde, selos: selos.rows[0]?.n ?? 0, selosNecessarios: Number(s.loyalty_stamps_required) || 10 };
  });

  app.get('/api/pedidos', logada, async (req) => {
    const r = await db.query<any>(
      `select number, total_cents, payment_status, paid_at, created_at from orders
        where user_id = $1 order by coalesce(paid_at, created_at) desc limit 100`, [req.user!.id]);
    return {
      lojaConectada: !!deps.nuvemshop,
      pedidos: r.rows.map((o) => ({ numero: o.number, totalCentavos: o.total_cents, status: o.payment_status, data: o.paid_at ?? o.created_at })),
    };
  });

  // ───── Páginas dos benefícios do Clube VIP (textos editáveis no painel) ─────
  app.get('/api/minha-assinatura', logada, async (req) => {
    const r = await db.query(`select status, amount_cents, created_at, current_period_end, next_charge_at, provider from subscriptions where user_id=$1 order by created_at desc limit 10`, [req.user!.id]);
    return { assinaturas: r.rows };
  });
  app.get('/api/notificacoes', logada, async (req) => {
    const r = await db.query(`select id,categoria,titulo,texto,url,lida_em,created_at from notificacoes where user_id=$1 order by created_at desc limit 100`, [req.user!.id]);
    const naoLidas = r.rows.filter((n:any)=>!n.lida_em).length;
    return { notificacoes: r.rows, naoLidas };
  });
  app.post('/api/notificacoes/ler-todas', logada, async (req) => {
    await db.query(`update notificacoes set lida_em=now() where user_id=$1 and lida_em is null`, [req.user!.id]);
    return { ok: true };
  });
  app.post<{ Params: { id: string } }>('/api/notificacoes/:id/ler', logada, async (req) => {
    await db.query(`update notificacoes set lida_em=now() where id=$1 and user_id=$2`, [req.params.id, req.user!.id]);
    return { ok: true };
  });
  app.get('/api/beneficios', logada, async (req) => {
    const v = await valoresBeneficios(db);
    const r = await db.query<LinhaBeneficio>(`${SELECT_BENEFICIO} where x.visivel and x.status <> 'inativo' order by x.posicao, x.slug`);
    return { vip: !!(await vipAte(db, req.user!.id)), beneficios: r.rows.map((x) => paraCliente(x, v)) };
  });

  app.get<{ Params: { slug: string } }>('/api/beneficios/:slug', logada, async (req, reply) => {
    const r = await db.query<LinhaBeneficio>(`${SELECT_BENEFICIO} where x.slug = $1 and x.status <> 'inativo'`, [req.params.slug]);
    if (!r.rows[0]) return reply.code(404).send({ erro: 'Benefício não encontrado.' });
    return { vip: !!(await vipAte(db, req.user!.id)), beneficio: paraCliente(r.rows[0], await valoresBeneficios(db)) };
  });

  // ───── Carrossel de banners do início (gerenciado no painel) ─────
  app.get('/api/banners', logada, async (req) => {
    const vip = !!(await vipAte(db, req.user!.id));
    const r = await db.query<any>(
      `select id, title, media_id, image_path, link, link_vip from banners
        where active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
          and (audience = 'todas' or audience = $1)
        order by position, created_at limit 12`, [vip ? 'vip' : 'gratuitas']);
    return {
      banners: r.rows
        .map((b) => ({ id: b.id, titulo: b.title, imagem: b.media_id ? mediaUrl(b.media_id) : b.image_path, link: (vip && b.link_vip) || b.link }))
        .filter((b) => b.imagem),
    };
  });

  // ───── Indique e ganhe (painel da cliente) ─────
  app.get('/api/indicacao', logada, async (req) => {
    const id = req.user!.id;
    const ate = await vipAte(db, id);
    const s = await getSettings(db, ['referral_commission_cents', 'referral_release_days', 'payout_min_cents', 'payout_days']);
    const base = { vip: !!ate, comissaoCentavos: Number(s.referral_commission_cents) || 1000, diasLiberacao: Number(s.referral_release_days) || 7,
      saqueMinimoCentavos: Math.max(0, Number(s.payout_min_cents ?? 2000) || 0), prazoSaqueDias: Number(s.payout_days) || 5 };
    const saques = await db.query<any>(
      `select amount_cents, pix_key_type, status, admin_note, created_at, paid_at from payout_requests where user_id = $1 order by created_at desc limit 50`, [id]);
    const amigas = await db.query<any>(
      `select u.name, u.created_at,
              (select count(*)::int from referrals r where r.referred_user_id = u.id and r.referrer_id = $1 and r.status <> 'cancelada') as compras,
              (select r.status from referrals r where r.referred_user_id = u.id and r.referrer_id = $1 order by r.created_at desc limit 1) as status
         from users u where u.referred_by = $1 and u.deleted_at is null order by u.created_at desc limit 200`, [id]);
    const soma = await db.query<{ status: string; total: number }>(
      `select status, coalesce(sum(amount_cents), 0)::int as total from wallet_entries where user_id = $1 and kind = 'comissao' group by status`, [id]);
    const totais = Object.fromEntries(soma.rows.map((x) => [x.status, x.total]));
    const movs = await db.query<any>(
      `select kind, amount_cents, status, note, created_at from wallet_entries where user_id = $1 order by created_at desc limit 50`, [id]);
    const resgatado = await db.query<{ total: number }>(
      `select coalesce(sum(amount_cents), 0)::int as total from payout_requests where user_id = $1 and status = 'pago'`, [id]);
    // Link de indicação abre a LOJA com o cupom pessoal da VIP aplicado (13/12/2026):
    // a amiga compra o cabelo sem precisar do aplicativo e a comissão cai pra dona do cupom.
    let link: string | null = null;
    if (ate && deps.nuvemshop) {
      const cupom = await cupomIndicacao(db, deps.nuvemshop, id).catch((e) => { req.log.warn({ err: String(e) }, 'cupom de indicação não criado'); return null; });
      if (cupom) link = linkComCupom(env.NUVEMSHOP_LOJA_URL.replace(/\/$/, ''), cupom);
    }
    if (ate && !link) link = `${env.PUBLIC_URL.replace(/\/$/, '')}/cadastro?indica=${await codigoIndicacao(db, id)}`;
    const comprasLoja = (await db.query<{ n: number }>(
      `select count(*)::int as n from referrals where referrer_id = $1 and referred_user_id is null and status <> 'cancelada'`, [id])).rows[0]!.n;
    return {
      ...base,
      link,
      comprasLoja,
      // Só o primeiro nome da amiga, para preservar a privacidade dela.
      amigas: amigas.rows.map((a) => ({ nome: String(a.name).trim().split(/\s+/)[0], desde: a.created_at, comissao: a.status ?? null, compras: a.compras })),
      pendenteCentavos: totais.pendente ?? 0,
      liberadaCentavos: totais.disponivel ?? 0,
      saldoCentavos: await saldoDisponivel(db, id),
      resgatadoCentavos: resgatado.rows[0]?.total ?? 0,
      movimentos: movs.rows.map((m) => ({ tipo: m.kind, valorCentavos: m.amount_cents, status: m.status, nota: m.note, em: m.created_at })),
      saques: saques.rows.map((x) => ({ valorCentavos: x.amount_cents, tipoPix: x.pix_key_type, status: x.status, motivo: x.status === 'recusado' ? x.admin_note : null, em: x.created_at, pagoEm: x.paid_at })),
    };
  });

  // Saque por Pix: a chave precisa estar no nome da própria cliente (ela confirma; a equipe confere antes de pagar).
  app.post('/api/indicacao/saque', { ...logada, config: { rateLimit: { max: 10, timeWindow: '1 hour' } } }, async (req, reply) => {
    const p = z.object({
      tipo: z.enum(['cpf', 'email', 'telefone', 'aleatoria']),
      chave: z.string().max(140),
      emMeuNome: z.literal(true, { message: 'Confirme que a chave Pix está no seu nome.' }),
    }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: p.error.issues[0]?.path[0] === 'emMeuNome' ? 'Confirme que a chave Pix está no seu nome.' : 'Escolha o tipo e digite a chave Pix.' });
    const chave = chavePix(p.data.tipo as TipoPix, p.data.chave);
    if (!chave) return reply.code(400).send({ erro: 'Chave Pix inválida. Confira e tente de novo.' });
    try {
      return await pedirSaque(db, req.user!.id, p.data.tipo as TipoPix, chave);
    } catch (e) {
      if (e instanceof SaqueErro) return reply.code(409).send({ erro: e.message });
      throw e;
    }
  });

  // Rastreio próprio pela Frenet. Sem token configurado, o app usa o site dos Correios.
  app.get<{ Params: { codigo: string } }>('/api/rastreio/:codigo', { ...logada, config: { rateLimit: { max: 30, timeWindow: '10 minutes' } } }, async (req, reply) => {
    if (!env.FRENET_TOKEN) return { ativo: false };
    const codigo = req.params.codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!codigoValido(codigo)) return reply.code(400).send({ erro: 'Digite o código completo, sem espaços.' });
    const servicos = env.FRENET_SERVICOS.split(',').map((x) => x.trim()).filter(Boolean);
    try {
      // rastrearFrenet já tem teto total de 12 s: a rota responde com resultado
      // ou com o aviso de indisponível, nunca fica carregando sem fim.
      const r = await rastrearFrenet(codigo, { token: env.FRENET_TOKEN, servicos, url: env.FRENET_URL, fetch: deps.fetchFrenet });
      // O rastreio consultado fica salvo pra cliente acompanhar (quantos ela quiser)
      // e ser avisada por notificação quando andar. Sem movimentação, não salva.
      // Salvar e boas-vindas rodam em segundo plano: banco lento ou push pendurado
      // não podem segurar a resposta que a cliente está esperando na tela.
      if (r.encontrado && req.user) {
        const userId = req.user.id;
        const ev = r.eventos[0];
        void (async () => {
          try {
            const primeiro = !(await db.query('select 1 from rastreios_salvos where user_id = $1 limit 1', [userId])).rows.length;
            await db.query(
              `insert into rastreios_salvos (user_id, codigo, ultimo_evento, ultimo_status, entregue, verificado_em)
               values ($1, $2, $3, $4, $5, now())
               on conflict (user_id, codigo) do update set ultimo_evento = excluded.ultimo_evento,
                 ultimo_status = excluded.ultimo_status, entregue = excluded.entregue, verificado_em = now()`,
              [userId, codigo, ev ? `${ev.data}|${ev.descricao}|${ev.local}` : null, r.status ?? null, r.status === 'entregue'],
            );
            if (primeiro) await boasVindas(db, env, userId);
          } catch (err) {
            req.log.warn({ err, codigo }, 'não foi possível salvar o rastreio consultado');
          }
        })();
      }
      return { ativo: true, codigo, ...r };
    } catch {
      req.log.warn({ codigo }, 'rastreio Frenet indisponível');
      return reply.code(502).send({ erro: 'O rastreio está fora do ar agora. Tente de novo em alguns minutos.' });
    }
  });

  // ───── Notificações push + app instalado + rastreios salvos ─────
  app.get('/api/push/chave-publica', async () => ({ chave: (await chavesVapid(db)).publicKey }));

  const assinatura = z.object({
    endpoint: z.string().url().max(1000),
    keys: z.object({ p256dh: z.string().min(10).max(300), auth: z.string().min(5).max(100) }),
    aparelho: z.string().max(60).optional(),
  });
  app.post('/api/push/assinar', { config: { rateLimit: { max: 20, timeWindow: '10 minutes' } } }, async (req, reply) => {
    const p = assinatura.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: 'Não foi possível ativar as notificações neste aparelho.' });
    await db.query(
      `insert into push_assinaturas (user_id, endpoint, p256dh, auth, aparelho)
       values ($1, $2, $3, $4, $5)
       on conflict (endpoint) do update set user_id = coalesce(excluded.user_id, push_assinaturas.user_id),
         p256dh = excluded.p256dh, auth = excluded.auth, aparelho = excluded.aparelho, updated_at = now()`,
      [req.user?.id ?? null, p.data.endpoint, p.data.keys.p256dh, p.data.keys.auth, p.data.aparelho ?? null],
    );
    // Assinou os avisos: se as boas-vindas ainda não saíram, saem agora.
    if (req.user) await boasVindas(db, env, req.user.id, false).catch(() => {});
    return { ok: true };
  });
  app.post('/api/push/cancelar', async (req) => {
    const endpoint = (req.body as any)?.endpoint;
    if (typeof endpoint === 'string') await db.query('delete from push_assinaturas where endpoint = $1', [endpoint]);
    return { ok: true };
  });

  // A cliente colocou o app na tela inicial / abriu pelo ícone: fica registrado pra gestão.
  app.post('/api/app/instalado', logada, async (req) => {
    await db.query('update users set app_instalado_em = coalesce(app_instalado_em, now()) where id = $1', [req.user!.id]);
    // Abriu pelo ícone: boas-vindas (de novo só se for instalação nova; senão, só se nunca saiu).
    await boasVindas(db, env, req.user!.id, !!(req.body as any)?.novo).catch(() => {});
    return { ok: true };
  });

  // Registro de tela acessada (pra Jessica ver na gestão quais telas cada cliente abriu).
  app.post('/api/app/acesso', logada, async (req) => {
    const tela = String((req.body as any)?.tela ?? '').slice(0, 80);
    const caminho = String((req.body as any)?.caminho ?? '').slice(0, 200);
    if (tela && caminho.startsWith('/')) {
      await db.query('insert into acessos (user_id, tela, caminho) values ($1,$2,$3)', [req.user!.id, tela, caminho]).catch(() => {});
    }
    return { ok: true };
  });

  app.get('/api/rastreios-salvos', logada, async (req) => {
    const r = await db.query<any>(
      `select codigo, ultimo_status, entregue, created_at from rastreios_salvos
        where user_id = $1 order by created_at desc limit 30`, [req.user!.id]);
    return { rastreios: r.rows.map((x) => ({ codigo: x.codigo, status: x.ultimo_status, entregue: x.entregue, desde: x.created_at })) };
  });
  app.delete<{ Params: { codigo: string } }>('/api/rastreios-salvos/:codigo', logada, async (req) => {
    const codigo = req.params.codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');
    await db.query('delete from rastreios_salvos where user_id = $1 and codigo = $2', [req.user!.id, codigo]);
    return { ok: true };
  });

  app.get('/api/faq', logada, async () => {
    const r = await db.query<{ question: string; answer: string }>('select question, answer from faq_items where active order by position, created_at');
    return { perguntas: r.rows.map((x) => ({ pergunta: x.question, resposta: x.answer })) };
  });

  // ───── Suporte (público, sem cadastro) ─────
  app.post('/api/suporte', { config: { rateLimit: { max: 8, timeWindow: '1 hour' } } }, async (req, reply) => {
    if (!req.isMultipart()) return reply.code(415).send({ erro: 'Envie o formulário completo.' });
    const fields: Record<string, string> = {};
    const files: { buffer: Buffer; name: string }[] = [];
    const maxBytes = env.SUPPORT_MAX_FILE_MB * 1024 * 1024;
    try {
      for await (const part of req.parts({ limits: { fileSize: maxBytes, files: 5, fields: 20 } })) {
        if (part.type === 'file') {
          const buffer = await part.toBuffer();
          if (part.file.truncated) return reply.code(413).send({ erro: `Cada anexo pode ter no máximo ${env.SUPPORT_MAX_FILE_MB} MB.` });
          if (buffer.length) files.push({ buffer, name: part.filename });
        } else {
          fields[part.fieldname] = String(part.value ?? '');
        }
      }
    } catch (e: any) {
      if (e?.code === 'FST_REQ_FILE_TOO_LARGE') return reply.code(413).send({ erro: `Cada anexo pode ter no máximo ${env.SUPPORT_MAX_FILE_MB} MB.` });
      if (e?.code === 'FST_FILES_LIMIT') return reply.code(413).send({ erro: 'Envie no máximo 5 anexos.' });
      throw e;
    }

    const parsed = z
      .object({
        nome: z.string().trim().min(3, 'Informe seu nome completo.').max(120),
        whatsapp: z.string().trim(),
        pedido: z.string().trim().max(40).optional().default(''),
        motivo: z.enum(SUPPORT_CATEGORIES, { message: 'Escolha o motivo do atendimento.' }),
        descricao: z.string().trim().min(10, 'Conte um pouco mais sobre a sua solicitação (mínimo 10 letras).').max(4000),
        consentimento: z.literal('sim', { message: 'Para abrir o chamado, aceite o uso dos seus dados para o atendimento.' }),
      })
      .safeParse(fields);
    if (!parsed.success) return reply.code(400).send({ erro: parsed.error.issues[0]!.message });
    const whatsapp = normalizePhone(parsed.data.whatsapp);
    if (!whatsapp) return reply.code(400).send({ erro: 'Informe um WhatsApp válido com DDD.' });

    const result = await db.tx(async (t) => {
      const attachmentIds: string[] = [];
      for (const f of files) {
        const m = await saveUpload(t, env.DATA_DIR, { buffer: f.buffer, originalName: f.name, scope: 'privado', allowed: ['imagem', 'video', 'documento'], maxBytes });
        attachmentIds.push(m.id);
      }
      return createTicket(t, {
        name: parsed.data.nome,
        whatsapp,
        orderNumber: parsed.data.pedido || null,
        category: parsed.data.motivo,
        description: parsed.data.descricao,
        userId: req.user?.id ?? null,
        attachmentIds,
      });
    }).catch((e) => {
      if (e instanceof UploadError) return { erro: e.message } as const;
      throw e;
    });
    if ('erro' in result) return reply.code(400).send(result);
    return reply.code(result.duplicate ? 200 : 201).send({ protocolo: result.protocol, repetido: result.duplicate });
  });

  const lookup = z.object({ protocolo: z.string().trim().toUpperCase().max(30), whatsapp: z.string() });

  app.post('/api/suporte/consultar', { config: { rateLimit: { max: 20, timeWindow: '10 minutes' } } }, async (req, reply) => {
    const p = lookup.safeParse(req.body);
    const whatsapp = p.success ? normalizePhone(p.data.whatsapp) : null;
    if (!p.success || !whatsapp) return reply.code(400).send({ erro: 'Informe o protocolo e o WhatsApp usado no chamado.' });
    // Protocolo + WhatsApp precisam bater: ninguém vê o chamado de outra pessoa só adivinhando o número.
    const t = (await db.query('select * from support_tickets where protocol = $1 and whatsapp = $2', [p.data.protocolo, whatsapp])).rows[0];
    if (!t) return reply.code(404).send({ erro: 'Não encontramos um chamado com esse protocolo e WhatsApp.' });
    return { chamado: await publicTicketView(db, t) };
  });

  app.post('/api/suporte/mensagem', { config: { rateLimit: { max: 20, timeWindow: '1 hour' } } }, async (req, reply) => {
    const p = lookup.extend({ texto: z.string().trim().min(2).max(4000) }).safeParse(req.body);
    const whatsapp = p.success ? normalizePhone(p.data.whatsapp) : null;
    if (!p.success || !whatsapp) return reply.code(400).send({ erro: 'Escreva a sua mensagem.' });
    const t = (await db.query<any>('select id, status from support_tickets where protocol = $1 and whatsapp = $2', [p.data.protocolo, whatsapp])).rows[0];
    if (!t) return reply.code(404).send({ erro: 'Chamado não encontrado.' });
    if (t.status === 'finalizado') return reply.code(409).send({ erro: 'Este chamado já foi finalizado. Abra um novo chamado, se precisar.' });
    await db.tx(async (x) => {
      await x.query(`insert into support_messages (ticket_id, author, body) values ($1, 'cliente', $2)`, [t.id, p.data.texto]);
      await x.query(`update support_tickets set status = 'aberto', updated_at = now() where id = $1`, [t.id]);
    });
    return { ok: true };
  });

  // ───── Interesse no VIP (enquanto o pagamento não está ligado) ─────
  app.post('/api/vip/interesse', { preHandler: requireLogin, config: { rateLimit: { max: 10, timeWindow: '1 hour' } } }, async (req, reply) => {
    const p = z
      .object({ nome: z.string().trim().min(2).max(120), whatsapp: z.string(), consentimento: z.literal(true) })
      .safeParse(req.body);
    const whatsapp = p.success ? normalizePhone(p.data.whatsapp) : null;
    if (!p.success || !whatsapp) return reply.code(400).send({ erro: 'Informe seu nome, um WhatsApp válido com DDD e aceite o contato.' });
    await db.query('insert into vip_waitlist (name, whatsapp) values ($1, $2) on conflict (whatsapp) do nothing', [p.data.nome, whatsapp]);
    return { ok: true };
  });

  // ───── Arquivos ─────
  app.get<{ Params: { id: string } }>('/midia/:id', async (req, reply) => {
    if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return reply.code(404).send();
    const m = await readMedia(db, env.DATA_DIR, req.params.id);
    if (!m) return reply.code(404).send();
    if (m.scope === 'privado') {
      // Anexos do suporte: só a equipe.
      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'atendente')) return reply.code(404).send();
      reply.header('cache-control', 'private, no-store');
      if (m.mime === 'application/pdf') reply.header('content-disposition', `attachment; filename="${(m.original_name || 'anexo.pdf').replace(/"/g, '')}"`);
    } else {
      reply.header('cache-control', 'public, max-age=31536000, immutable');
    }
    return reply.type(m.mime).send(m.buffer);
  });
}

