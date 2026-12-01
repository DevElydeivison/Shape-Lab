# Sprint 2 — Etapa 4: Dashboard, evolução e fotos

## Entregas
- Dashboard autenticado consolidando o dia atual, peso, metas e quantidade de fotos.
- Pesagens por usuário: listar, criar e excluir.
- Preferências por usuário: peso inicial, meta de peso, água e sono.
- Fotos por usuário: criar, listar e excluir, com compressão JPEG no navegador.
- Modo demonstração preservado, sem migração automática dos dados locais.

## Execução
```bash
npm install
docker compose up -d
npm run db:generate
npm run db:migrate
npm run dev:api
# Em outro terminal
npm run dev
```
Configurar `apps/api/.env` conforme `.env.example` e `apps/web/.env` com `VITE_ENABLE_API_AUTH=true` e `VITE_API_URL=http://localhost:3333`.

## Endpoints
- `GET /api/v1/dashboard?date=YYYY-MM-DD`
- `GET/POST /api/v1/weight-logs`
- `DELETE /api/v1/weight-logs/:id`
- `GET/PUT /api/v1/preferences`
- `GET/POST /api/v1/photos`
- `DELETE /api/v1/photos/:id`

## Privacidade e limites
Fotos são dados pessoais sensíveis em contexto de saúde. Esta etapa é um protótipo: armazena imagens JPEG base64 no PostgreSQL (até ~255 KB por imagem, máximo de 20 fotos por conta). Para produção, usar storage privado, URLs assinadas, backups seguros, política de retenção/exclusão, limites por usuário, auditoria e revisão LGPD. O endpoint JSON exige autenticação e isolamento por `userId`, mas não substitui controles de infraestrutura.

O dashboard atualiza ao ser montado. O histórico do modo demonstração não é enviado automaticamente para o backend. Evite ativar o modo API no Vercel sem implantar uma API segura, HTTPS e cookies compatíveis com o domínio.

## Checklist manual de validação
1. Criar duas contas diferentes; verificar isolamento de pesagens, fotos e metas.
2. Salvar peso e meta, atualizar a página e confirmar persistência.
3. Adicionar/excluir foto e confirmar persistência após novo login.
4. Registrar água, refeições e treino; voltar ao dashboard e confirmar valores.
5. Confirmar que o modo demonstração continua funcional sem API.
6. Executar `npm run typecheck`, `npm run typecheck:api`, `npm run build` e `npm run build:api`.
