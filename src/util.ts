/** Deixa só os dígitos e tira o 55 do Brasil, quando vier. Retorna null se não parecer um telefone brasileiro com DDD. */
export function normalizePhone(input: string): string | null {
  let d = String(input ?? '').replace(/\D/g, '');
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
  if (d.length < 10 || d.length > 11) return null;
  if (d.startsWith('0')) return null;
  return d;
}

export function slugify(s: string): string {
  return String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Data no fuso de Brasília no formato AAAAMMDD. */
export function yyyymmddBrasilia(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(d)
    .replace(/-/g, '');
}
