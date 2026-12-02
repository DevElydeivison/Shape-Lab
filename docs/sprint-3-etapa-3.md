# Sprint 3.3 — Testes integrados e isolamento por usuário

## Escopo
- Separação da inicialização HTTP (`src/main.ts`) da aplicação Express (`src/server.ts`) para testes sem iniciar servidor de produção.
- Testes HTTP + PostgreSQL reais, com contas efêmeras, autenticação por cookie, isolamento entre usuários, CRUD de notas, registros diários, pesagens e fotos.
- Migração: rejeição de payload inválido, atomicidade básica e prevenção de importação duplicada.
- Banco descartável separado por Docker Compose; testes nunca devem usar banco de produção.

## Executar
1. `npm install`
2. `docker compose -f docker-compose.test.yml up -d`
3. Em terminal Bash (Linux/macOS/WSL):

```bash
export TEST_DATABASE_URL='postgresql://shapelab_test:shapelab_test_local_only@127.0.0.1:55433/shapelab_test?schema=public'
export DATABASE_URL="$TEST_DATABASE_URL"
export RUN_INTEGRATION_TESTS=1
export NODE_ENV=test
export PHOTO_STORAGE_DIR="$(mktemp -d)"
npx prisma db push --schema apps/api/prisma/schema.prisma
npm run test:integration
```

No PowerShell, use `$env:VARIAVEL = 'valor'` para configurar cada variável. **Nunca** execute `db push` contra banco de produção.

## Verificações adicionais antes de homologar
- `npm run test:api`, `npm run typecheck:api`, `npm run typecheck`, `npm run build`.
- Conferir cabeçalhos de origem/CSRF em navegador real e cookies cross-origin em produção.
- Testar upload de JPEG válido e inválido; o teste automatizado usa bytes mínimos de fixture e não avalia processamento visual.
- Testar rollback de falhas de banco, limites de tamanho, concorrência e limpeza de fotos órfãs.
- Validar backups, logs sem dados pessoais, LGPD e configuração de volume persistente.

## Limites
O pacote adiciona uma suíte inicial de integração, não certifica segurança ou prontidão de produção. Testes de carga, E2E com navegador, cobertura abrangente e storage S3/R2 continuam pendentes.
