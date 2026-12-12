import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  HOST: z.string().default('0.0.0.0'),
  /** Postgres. Em desenvolvimento e testes pode ser "memory" (Postgres em memória, nada fica salvo). */
  DATABASE_URL: z.string().default('memory'),
  /** Pasta que NÃO pode ser apagada a cada atualização: fotos, vídeos e anexos. */
  DATA_DIR: z.string().default('./data'),
  /** Endereço público do app, com https (ex.: https://app.jessicahair.com.br). */
  PUBLIC_URL: z.string().default('http://localhost:3000'),
  /** Quantos proxies ficam na frente do app (Traefik do Dokploy = 1). Só confia no IP informado por eles. */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(1),
  /** Segredo longo e aleatório para proteger os cookies de login. */
  SESSION_SECRET: z.string().default(''),
  /** Tamanho máximo de cada anexo do suporte, em MB. */
  SUPPORT_MAX_FILE_MB: z.coerce.number().default(10),
  /** Tamanho máximo de vídeo do manual, em MB. */
  MANUAL_MAX_VIDEO_MB: z.coerce.number().default(200),
  /** Token da API da Frenet (painel Frenet > Dados da API). Vazio: o rastreio abre o site dos Correios. */
  FRENET_TOKEN: z.string().default(''),
  /** Códigos de serviço da Frenet tentados no rastreio, em ordem (separe por vírgula). */
  FRENET_SERVICOS: z.string().default('03298,03220,04510,04014,04227,F_3,LOG_DRPOFF,TOT_EXPRSS,FR_IMI_STD,JTE_INT'),
  FRENET_URL: z.string().default('https://api.frenet.com.br'),
  /** Nuvemshop: token de acesso do aplicativo e número da loja (user_id que vem junto com o token). */
  NUVEMSHOP_TOKEN: z.string().default(''),
  NUVEMSHOP_LOJA_ID: z.string().default(''),
  /** Endereço da loja, usado nos links com cupom. */
  NUVEMSHOP_LOJA_URL: z.string().default('https://www.jessicahair.com.br'),
  /** De quantos em quantos minutos o app busca pedidos novos na Nuvemshop (0 desliga). */
  NUVEMSHOP_SYNC_MINUTOS: z.coerce.number().int().min(0).default(15),
  KIWIFY_CHECKOUT_URL: z.string().default('https://pay.kiwify.com.br/fg5tGb3'),
  KIWIFY_WEBHOOK_TOKEN: z.string().default(''),
});

export type Env = z.infer<typeof schema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const env = schema.parse(source);
  if (env.NODE_ENV === 'production') {
    const erros: string[] = [];
    if (env.DATABASE_URL === 'memory') erros.push('DATABASE_URL precisa apontar para um Postgres de verdade em produção.');
    if (env.SESSION_SECRET.length < 32) erros.push('SESSION_SECRET precisa ter pelo menos 32 caracteres em produção.');
    if (!env.PUBLIC_URL.startsWith('https://')) erros.push('PUBLIC_URL precisa começar com https:// em produção.');
    if (/troque|exemplo|changeme|secret/i.test(env.SESSION_SECRET)) erros.push('SESSION_SECRET ainda é o texto de exemplo. Gere um segredo novo.');
    if (erros.length) throw new Error('Configuração inválida:\n- ' + erros.join('\n- '));
  }
  return env;
}
