# Sprint 2 — Etapa 3: Treinos, Alimentação e Hábitos na API

## Entrega
- Prisma: `DailyRecord` com índice único `(userId,date)` e `UserPreferences` por usuário.
- API autenticada: `GET /api/v1/daily-records?from=YYYY-MM-DD&to=YYYY-MM-DD` (máximo 92 dias), `GET/PUT /api/v1/daily-records/:date`, `GET/PUT /api/v1/preferences`.
- Zod valida data real, limites de hidratação, índices de refeições, exercícios, cargas e horário de sono.
- React: `CloudDaily` oferece interface para os três módulos quando `VITE_ENABLE_API_AUTH=true`. No modo demo, permanecem os componentes com localStorage.
- Nenhuma migração automática de registros locais para a nuvem: a transferência de dados será uma etapa futura com consentimento explícito.

## Executar
```bash
npm install
docker compose up -d
# Configure apps/api/.env a partir de apps/api/.env.example
npm run db:generate
npm run db:migrate
npm run dev:api
# Outro terminal
npm run dev
```

Em `apps/web/.env`:
```
VITE_ENABLE_API_AUTH=true
VITE_API_URL=http://localhost:3333
```

## Verificação
1. Registrar conta A e registrar água, refeições, treinos e metas.
2. Atualizar página; dados devem permanecer.
3. Sair, criar conta B; nenhum registro de A deve aparecer.
4. Testar datas inválidas, água acima de 20.000 ml, horários incorretos; API deve responder 400.
5. Desativar flag de autenticação e verificar funcionamento demo.

## Limites atuais
- Os módulos Dashboard, Evolução e Fotos continuam locais e não refletem automaticamente os registros em nuvem.
- Registros diários em nuvem são editados na data atual na interface; consulta histórica existe na API.
- A persistência do banco requer hospedagem própria da API e PostgreSQL; o deploy estático do frontend na Vercel não hospeda automaticamente esse backend.
- Para produção, configurar CORS, cookies seguros, HTTPS e origem compatível. Verificar política de cookies entre domínios.
