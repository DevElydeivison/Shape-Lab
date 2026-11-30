# Sprint 2 — Etapa 2: notas por usuário

## Entregue
- Prisma `Note` com relação ao usuário, timestamps e exclusão em cascata.
- Rotas autenticadas `GET/POST /api/v1/notes`, `PATCH/DELETE /api/v1/notes/:id`.
- Validação Zod de entradas, limites de tamanho e filtro obrigatório por `userId` em todas as operações.
- Interface React para notas no modo autenticado, com estados de carregamento, erro e salvamento.
- Modo demonstração continua usando localStorage, sem alterar o deploy estático padrão.

## Rodar localmente
1. Na raiz, `npm install`.
2. Copie `apps/api/.env.example` para `apps/api/.env` e configure `DATABASE_URL` e `WEB_ORIGIN`.
3. Inicie PostgreSQL: `docker compose up -d` (se tiver Docker).
4. `npm run db:generate` e `npm run db:migrate` (confirme o nome da migração quando solicitado).
5. `npm run dev:api` em um terminal.
6. Copie `apps/web/.env.example` para `apps/web/.env` e defina `VITE_ENABLE_API_AUTH=true` e `VITE_API_URL=http://localhost:3333`.
7. `npm run dev` em outro terminal. Cadastre-se, crie notas, saia e entre novamente para testar a persistência.

## Importante
- Notas antigas do localStorage **não são importadas automaticamente**. Exporte um backup antes de alternar os modos.
- Treinos, alimentação, hábitos, fotos e demais dados ainda são locais; não há isolamento multiusuário desses módulos.
- A API deve ser implantada separadamente para uso real; ativar `VITE_ENABLE_API_AUTH` no Vercel sem API publicada quebra o login.
- Não usar com informações sensíveis em produção antes de implementar e validar HTTPS, CSRF, testes de integração, backups e políticas de privacidade.

## Próxima etapa sugerida
Migrar treinos, alimentação e hábitos com tabelas por usuário e testes de autorização; posteriormente fotos em storage privado.
