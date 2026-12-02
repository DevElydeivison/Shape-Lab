# Sprint 3.4 — Estabilização, observabilidade e preparação para homologação

## Entregas desta etapa
- Middleware com `X-Request-ID` aleatório por requisição para correlacionar erros sem registrar conteúdo sensível.
- Respostas 500 incluem somente erro genérico e identificador de requisição; log registra tipo de erro e ID, não payloads ou tokens.
- Encerramento controlado em SIGTERM/SIGINT: interrompe novas conexões, aguarda conexões ativas e desconecta o Prisma; timeout de segurança de 10 segundos.
- Testes adicionais para validação de configuração de produção e origens confiáveis.
- Pipeline GitHub Actions: instalação, geração Prisma, testes unitários, typecheck frontend/backend e builds.

## Checklist de homologação (executar, não presumir aprovação)
1. `npm install` e `npm run db:generate`.
2. `npm run test:api`, `npm run typecheck:api`, `npm run typecheck`, `npm run build`, `npm run build:api`.
3. Banco isolado: siga `docs/sprint-3-etapa-3.md` e execute `npm run test:integration`.
4. Teste manual no navegador (desktop e mobile): login/logout, registro, notas, treinos, alimentação, hábitos, peso, fotos e migração de backup.
5. Teste com contas A/B: confirmar que B não lê/edita dados de A (incluindo URLs de fotos).
6. Testar rede offline, API fora do ar, cookies expirados, upload inválido e recuperação de sessão.
7. Confirmar HTTPS, CORS `WEB_ORIGIN`, proxy confiável, PostgreSQL com backups e armazenamento persistente de fotos.
8. Revisar política de privacidade, exclusão/exportação de dados e retenção conforme LGPD antes de usuários reais.
9. Simular SIGTERM durante requisições e verificar desligamento controlado.

## Critérios de aceite
- CI verde, integração com PostgreSQL verde, testes manuais de fluxos críticos aprovados, nenhum vazamento de dados entre contas, backup/restauração comprovados.
- Esta entrega **não** implementa uma suíte E2E Playwright, storage S3/R2 ou deploy automático de backend. Esses itens permanecem pendentes.
- O pipeline CI não substitui homologação nem auditoria de segurança.

## Deploy
- Frontend Vercel: usar configuração existente do repositório.
- Backend: hospedar em serviço Node persistente, com PostgreSQL gerenciado, HTTPS, variáveis de ambiente seguras e storage privado persistente. Não usar disco efêmero para fotos.
- Nunca commitar `.env` nem credenciais; configurar secrets na plataforma de hospedagem.
