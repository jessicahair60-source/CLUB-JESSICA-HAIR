# Jessica Hair Club

Aplicativo (PWA) da Jessica Hair: manual de cuidados e suporte gratuitos, e o clube de assinatura VIP (R$ 14,90/mês).

> **Situação: etapa 1 pronta para revisão.** Ainda não está no ar. O pagamento da assinatura (etapa 2) e indicações, carteira, fidelidade, ofertas e sorteio (etapa 3) dependem das contas da loja; o banco de dados já está preparado para eles.

## O que já funciona (etapa 1)

| Área | Para quem | O que faz |
|---|---|---|
| Página inicial | Todas, sem cadastro | Boas-vindas, atalhos gratuitos, banner VIP, 4 benefícios com cadeado |
| Manual de cuidados | Todas, sem cadastro | 10 categorias, conteúdos com texto, foto e vídeo (arquivo ou link do YouTube/Vimeo/Instagram) |
| Suporte | Todas, sem cadastro | Formulário com anexos, protocolo `JH-AAAAMMDD-XXXXX`, consulta por protocolo + WhatsApp, troca de mensagens |
| Benefícios VIP | Todas | Explicação de cada benefício e botão de assinatura; progresso real do sorteio (assinantes ativas / 50) |
| Clube VIP | Todas | Enquanto o pagamento não está ligado, lista de aviso ("me avise quando abrir") |
| Instalar | Todas | Botão INSTALAR APLICATIVO e passo a passo para iPhone e Android |
| Painel (`/admin`) | Equipe | Resumo, chamados (responder, mudar situação, chamar no WhatsApp), manual (categorias, conteúdos, fotos e vídeos), lista VIP, configurações e auditoria |

## Como está construído

- **Servidor:** Node.js 20+, TypeScript, Fastify. Mesmo jeito do sistema de atendimento (agentedeia), para rodar no mesmo Dokploy.
- **Banco:** PostgreSQL. As mudanças ficam em `db/migrations` (nunca edite um arquivo antigo; crie um novo numerado).
- **Telas:** HTML, CSS e JavaScript puros (sem framework), em `public/`. App das clientes em `index.html` + `app.js`; painel em `admin.html` + `admin.js`.
- **Arquivos enviados:** na pasta `DATA_DIR/uploads` (`publico/` para o manual, `privado/` para anexos do suporte, que só a equipe abre).

| Arquivo | O que faz |
|---|---|
| `src/server.ts` | Monta o servidor, segurança (CSP, origem, limite de tentativas) e páginas |
| `src/routes/public.ts` | Rotas das clientes: manual, suporte, lista VIP, arquivos |
| `src/routes/admin.ts` | Login da equipe e rotas do painel |
| `src/support.ts` | Protocolo e regra contra chamado duplicado |
| `src/auth.ts` / `src/security.ts` | Sessões e senhas (scrypt) |
| `src/uploads.ts` | Confere o tipo real do arquivo e guarda |
| `src/audit.ts` | Registro de toda ação manual da equipe |
| `db/migrations/001_base.sql` | Banco completo das 3 etapas |

## Rodar no computador

```bash
npm install
npm run dev        # abre em http://localhost:3000 com banco em memória (nada fica salvo)
npm test           # testes automáticos
npm run typecheck
```

Para criar a conta da equipe num banco de verdade:

```bash
DATABASE_URL=postgres://... npm run criar-admin -- "Jessica" seu@email.com admin
# atendente (só chamados):
DATABASE_URL=postgres://... npm run criar-admin -- "Nome" email@x.com atendente
```

## Colocar no ar (Dokploy) — só com aprovação da Jessica

1. Crie um banco **Postgres** no Dokploy e copie a URL interna.
2. Crie uma aplicação apontando para este repositório (usa o `Dockerfile`).
3. Preencha as variáveis do `.env.example` (`NODE_ENV=production`, `DATABASE_URL`, `PUBLIC_URL` com https, `SESSION_SECRET` longo, `DATA_DIR=/data`).
4. Monte um **volume persistente** em `/data` (fotos, vídeos e anexos).
5. Configure o domínio (ex.: `app.jessicahair.com.br`) com HTTPS.
6. Depois do primeiro deploy, rode no terminal do container: `node dist/scripts/criar-admin.js "Jessica" seu@email.com admin`.
7. Entre em `/admin` e preencha Configurações (link da loja, WhatsApp, foto do destaque).

As tabelas são criadas sozinhas ao iniciar. Alternativa: `docker compose up -d` com o `docker-compose.yml` (app + Postgres).

**Backup:** todo dia, `pg_dump` do banco **e** cópia da pasta `/data`. No Dokploy, ative o backup do Postgres para um destino S3 e faça cópia do volume.

## Antes de publicar

- Preencher os campos entre colchetes em `public/legal/privacidade.html` e `public/legal/termos.html` (razão social, CNPJ, e-mail do encarregado, prazos). Vale revisão de advogado.
- Cadastrar os conteúdos do manual pelo painel (as categorias começam vazias: nada inventado).
- Enviar a foto do destaque da página inicial (Configurações).
