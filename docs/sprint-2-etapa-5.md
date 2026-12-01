# Sprint 2 — Etapa 5 | Estabilização e preparação para produção

## Entregas implementadas

1. **Proteção contra requisições cross-site:** operações de escrita com sessão por cookie exigem `Origin` ou `Referer` correspondente a uma origem permitida. Leituras GET continuam disponíveis sem esses cabeçalhos. Não usar `*` em `WEB_ORIGIN`.
2. **CORS configurável:** `WEB_ORIGIN` aceita lista de origens separadas por vírgula; somente essas origens recebem autorização CORS para cookies.
3. **Configuração segura em produção:** validação obrigatória de `DATABASE_URL`, origens HTTPS e `TRUST_PROXY=1`. Falha cedo quando a configuração é inadequada.
4. **Saúde e prontidão:** `GET /api/v1/health` verifica o processo; `GET /api/v1/ready` executa `SELECT 1` para verificar conexão com o PostgreSQL.
5. **Testes automatizados iniciais:** testes de segurança independentes do banco (`npm run test:api`).
6. **Portabilidade:** botão “Exportar dados fitness” no modo demonstração. O arquivo JSON contém perfil, metas, registros diários, peso, fotos e notas. Dados legados de agenda/finanças não são exportados.

## Atenção: o que ainda NÃO está pronto

- **Migração automática localStorage → PostgreSQL:** não implementada. O JSON é somente um backup portátil; não há importação nem sincronização automática. Não apague o armazenamento local antes de validar um procedimento de importação.
- **Armazenamento externo de fotos:** não implementado. Fotos ainda são gravadas em base64 no PostgreSQL, com limite de 20 fotos por usuário e payload limitado. Para produção, migrar para bucket privado com URLs assinadas, controle de acesso e limpeza de arquivos órfãos.
- **Testes de integração:** os testes desta etapa são unitários. Ainda faltam testes reais com banco e fluxos completos de autenticação, notas, treinos, refeições e fotos.
- **Deploy automático:** não há pipeline CI/CD ou infraestrutura provisionada. O frontend pode ir para a Vercel; a API Express exige serviço Node persistente com PostgreSQL e TLS.

## Rodar localmente

```bash
npm install
docker compose up -d
npm run db:generate
npm run db:migrate
npm run test:api
npm run typecheck:api
npm run typecheck
npm run dev:api
# outro terminal
npm run dev
```

`apps/api/.env`:
```env
DATABASE_URL="postgresql://shapelab:shapelab@localhost:5432/shapelab?schema=public"
WEB_ORIGIN="http://localhost:5173"
PORT=3333
NODE_ENV=development
```

`apps/web/.env`:
```env
VITE_ENABLE_API_AUTH=true
VITE_API_URL=http://localhost:3333
```

## Produção: checklist mínimo

- [ ] Hospedar API Express em serviço Node com HTTPS na borda e banco PostgreSQL gerenciado.
- [ ] Definir `NODE_ENV=production`, `TRUST_PROXY=1`, `WEB_ORIGIN=https://SEU-FRONTEND`, `DATABASE_URL` seguro.
- [ ] Executar `prisma migrate deploy` antes de iniciar a API (migrations devem estar versionadas; conferir existência no repositório).
- [ ] Configurar `VITE_API_URL` com a URL HTTPS pública da API, sem barra final.
- [ ] **Atenção a cookies:** `SameSite=Lax` com cookie `__Host-` requer frontend e API em contextos same-site. Domínios totalmente diferentes podem bloquear login; use subdomínios do mesmo site ou proxy same-origin.
- [ ] Testar login, logout, criação e isolamento de dados com duas contas diferentes.
- [ ] Implementar backups do PostgreSQL, retenção, logs e alertas sem registrar tokens ou imagens.
- [ ] Validar privacidade e consentimento para fotos corporais; não armazenar imagens sensíveis em serviços públicos.

## Testes manuais sugeridos

1. Abrir `/api/v1/health` e `/api/v1/ready`.
2. Registrar usuário e autenticar pelo frontend.
3. Enviar POST com `Origin: https://site-nao-autorizado.example` e confirmar HTTP 403.
4. Criar registro na conta A; confirmar que a conta B não consegue visualizá-lo.
5. No modo demo, exportar JSON e confirmar que contém apenas dados fitness (não finanças/agenda).
6. Conferir a navegação mobile-first e comportamento após atualizar a página.

## Próxima sprint

Implementar importação assistida e idempotente do backup fitness, armazenamento privado de fotos e testes de integração com PostgreSQL temporário.
