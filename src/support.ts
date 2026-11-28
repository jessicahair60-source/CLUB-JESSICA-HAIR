import type { Db } from './db.js';
import { randomCode, sha256 } from './security.js';
import { yyyymmddBrasilia } from './util.js';

export const SUPPORT_CATEGORIES = ['rastreio', 'pedido', 'manual', 'trocas', 'produto', 'outros'] as const;
export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<SupportCategory, string> = {
  rastreio: 'Rastreio',
  pedido: 'Dúvidas sobre meu pedido',
  manual: 'Manual de cuidados',
  trocas: 'Trocas e devoluções',
  produto: 'Dúvidas sobre o produto',
  outros: 'Outros assuntos',
};

export const STATUS_LABELS = {
  aberto: 'Recebido',
  em_atendimento: 'Em atendimento',
  respondido: 'Respondido',
  finalizado: 'Finalizado',
} as const;

/** Mesmo WhatsApp + mesmo motivo + mesmo texto dentro desta janela = mesmo chamado (clique duplo, reenvio). */
const DEDUPE_MINUTES = 30;

export interface NewTicket {
  name: string;
  whatsapp: string;
  orderNumber: string | null;
  category: SupportCategory;
  description: string;
  userId: string | null;
  attachmentIds: string[];
}

export function dedupeKey(whatsapp: string, category: string, description: string) {
  const norm = description.toLowerCase().replace(/\s+/g, ' ').trim();
  return sha256(`${whatsapp}|${category}|${norm}`);
}

/** Cria o chamado (chamar dentro de uma transação). Se for repetido, devolve o protocolo já existente. */
export async function createTicket(db: Db, t: NewTicket): Promise<{ protocol: string; id: string; duplicate: boolean }> {
  const key = dedupeKey(t.whatsapp, t.category, t.description);
  const existing = (
    await db.query<{ id: string; protocol: string }>(
      `select id, protocol from support_tickets
        where dedupe_key = $1 and created_at > now() - ($2 || ' minutes')::interval and status <> 'finalizado'
        order by created_at desc limit 1`,
      [key, String(DEDUPE_MINUTES)],
    )
  ).rows[0];
  if (existing) return { ...existing, duplicate: true };

  for (let attempt = 0; attempt < 5; attempt++) {
    const protocol = `JH-${yyyymmddBrasilia()}-${randomCode(5)}`;
    const r = await db.query<{ id: string }>(
      `insert into support_tickets (protocol, user_id, name, whatsapp, order_number, category, description, dedupe_key)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (protocol) do nothing returning id`,
      [protocol, t.userId, t.name, t.whatsapp, t.orderNumber, t.category, t.description, key],
    );
    const id = r.rows[0]?.id;
    if (!id) continue;
    await db.query(`insert into support_messages (ticket_id, author, body) values ($1, 'cliente', $2)`, [id, t.description]);
    for (const mediaId of t.attachmentIds) {
      await db.query('insert into support_attachments (ticket_id, media_id) values ($1, $2)', [id, mediaId]);
    }
    return { protocol, id, duplicate: false };
  }
  throw new Error('Não foi possível gerar um protocolo único.');
}

/** O que a cliente vê ao consultar o protocolo (sem dados internos). */
export async function publicTicketView(db: Db, t: any) {
  const msgs = await db.query<{ author: string; body: string; created_at: string }>(
    'select author, body, created_at from support_messages where ticket_id = $1 order by created_at',
    [t.id],
  );
  const anexos = await db.query<{ n: number }>('select count(*)::int as n from support_attachments where ticket_id = $1', [t.id]);
  return {
    protocolo: t.protocol,
    status: t.status,
    statusTexto: STATUS_LABELS[t.status as keyof typeof STATUS_LABELS],
    motivo: CATEGORY_LABELS[t.category as SupportCategory],
    pedido: t.order_number,
    criadoEm: t.created_at,
    anexos: anexos.rows[0]?.n ?? 0,
    mensagens: msgs.rows.map((m) => ({ autor: m.author, texto: m.body, em: m.created_at })),
  };
}
