import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Db } from './db.js';

type Kind = 'imagem' | 'video' | 'documento';

/** Tipos aceitos, reconhecidos pelo conteúdo do arquivo (não pelo nome, que pode ser falsificado). */
const SIGNATURES: { mime: string; ext: string; kind: Kind; test: (b: Buffer) => boolean }[] = [
  { mime: 'image/jpeg', ext: 'jpg', kind: 'imagem', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/png', ext: 'png', kind: 'imagem', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: 'image/webp', ext: 'webp', kind: 'imagem', test: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
  { mime: 'image/heic', ext: 'heic', kind: 'imagem', test: (b) => b.subarray(4, 8).toString('latin1') === 'ftyp' && /^(heic|heix|mif1|msf1)$/.test(b.subarray(8, 12).toString('latin1')) },
  { mime: 'video/quicktime', ext: 'mov', kind: 'video', test: (b) => b.subarray(4, 8).toString('latin1') === 'ftyp' && b.subarray(8, 12).toString('latin1') === 'qt  ' },
  { mime: 'video/mp4', ext: 'mp4', kind: 'video', test: (b) => b.subarray(4, 8).toString('latin1') === 'ftyp' },
  { mime: 'application/pdf', ext: 'pdf', kind: 'documento', test: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-' },
];

export function detectType(buf: Buffer) {
  return SIGNATURES.find((s) => buf.length >= 12 && s.test(buf)) ?? null;
}

export type Scope = 'publico' | 'privado';

/** Erro com mensagem que pode ser mostrada à cliente. */
export class UploadError extends Error {}

export async function saveUpload(
  db: Db,
  dataDir: string,
  opts: { buffer: Buffer; originalName?: string; scope: Scope; allowed: Kind[]; maxBytes: number; createdBy?: string | null },
): Promise<{ id: string; mime: string; url: string | null }> {
  if (opts.buffer.length === 0) throw new UploadError('Arquivo vazio.');
  if (opts.buffer.length > opts.maxBytes) throw new UploadError(`Arquivo maior que ${Math.round(opts.maxBytes / 1024 / 1024)} MB.`);
  const type = detectType(opts.buffer);
  if (!type || !opts.allowed.includes(type.kind)) {
    const tipos = ['foto (JPG, PNG, WEBP, HEIC)'];
    if (opts.allowed.includes('video')) tipos.push('vídeo (MP4, MOV)');
    if (opts.allowed.includes('documento')) tipos.push('PDF');
    throw new UploadError(`Tipo de arquivo não aceito. Envie ${tipos.join(', ')}.`);
  }
  const rel = `${opts.scope}/${randomUUID()}.${type.ext}`;
  await mkdir(resolve(dataDir, 'uploads', opts.scope), { recursive: true });
  await writeFile(resolve(dataDir, 'uploads', rel), opts.buffer, { flag: 'wx' });
  const name = (opts.originalName ?? '').replace(/[^\p{L}\p{N}._ -]/gu, '').slice(0, 120) || null;
  const r = await db.query<{ id: string }>(
    'insert into media (scope, path, original_name, mime, size_bytes, created_by) values ($1, $2, $3, $4, $5, $6) returning id',
    [opts.scope, rel, name, type.mime, opts.buffer.length, opts.createdBy ?? null],
  );
  const id = r.rows[0]!.id;
  return { id, mime: type.mime, url: opts.scope === 'publico' ? mediaUrl(id) : null };
}

export const mediaUrl = (id: string | null | undefined) => (id ? `/midia/${id}` : null);

export async function readMedia(db: Db, dataDir: string, id: string) {
  const r = await db.query<{ path: string; mime: string; scope: Scope; original_name: string | null }>(
    'select path, mime, scope, original_name from media where id = $1',
    [id],
  );
  const m = r.rows[0];
  if (!m) return null;
  const buf = await readFile(resolve(join(dataDir, 'uploads'), m.path)).catch(() => null);
  return buf ? { ...m, buffer: buf } : null;
}
