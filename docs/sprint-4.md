# ShapeLab — Sprint 4 (4.1 a 4.4)

## Escopo entregue

A Sprint 4 adiciona a tela **Análises** no modo autenticado (`VITE_ENABLE_API_AUTH=true`). O modo demonstração continua com a navegação original.

- **4.1 Biblioteca e progressão de cargas:** lista a ficha de exercícios compartilhada e apresenta histórico de cargas do exercício selecionado a partir de `DailyRecord.loads`, com melhor carga e comparação com o registro anterior.
- **4.2 Planejamento alimentar:** permite simular metas de calorias e proteína, comparando com as estimativas do cardápio atual. As metas são locais à tela e não alteram o banco ou a dieta.
- **4.3 Indicadores:** treinos registrados, água média nos dias registrados, refeições marcadas, calorias estimadas e peso mais recente; período selecionável de 7, 30 ou 90 dias.
- **4.4 Personalização:** seletor de período, interface responsiva e avisos de privacidade e limitações.

## Decisões de implementação

Esta entrega reutiliza os endpoints existentes de `daily-records`, `weight-logs` e `preferences`; não exige nova migração Prisma. Não foram adicionadas novas dependências. O histórico de cargas não distingue séries, repetições ou equipamentos; o número armazenado é apenas a carga registrada pelo usuário. A lista de exercícios é a ficha padrão do projeto, não um catálogo dinâmico de exercícios.

**Limitações:** metas nutricionais da tela não persistem, indicadores de alimentação são estimativas do cardápio fixo, ausência de registros não equivale a descumprimento, não há prescrições automáticas de dieta ou treino. A Sprint 3 ainda precisa de homologação. Não anunciar o aplicativo como pronto para produção antes de concluir testes.

## Testar localmente

1. `npm install`
2. `docker compose up -d`
3. Configure os arquivos `.env` conforme `.env.example` e rode `npm run db:generate` e `npm run db:migrate`.
4. Ative `VITE_ENABLE_API_AUTH=true` em `apps/web/.env` e configure `VITE_API_URL`.
5. Inicie API e web em terminais separados com `npm run dev:api` e `npm run dev`.
6. Entre na conta e abra **Análises**. Registre cargas em **Treinos** e pesagens em **Evolução**; volte a **Análises** para conferir o histórico.
7. Verifique períodos 7/30/90 dias, contas diferentes, sessão expirada, telas pequenas e ausência de dados.
8. Execute `npm run typecheck`, `npm run build`, `npm run typecheck:api`, `npm run test:api` e os testes de integração.

## Próxima sprint

Sprint 5: persistir metas nutricionais, ampliar biblioteca e histórico de séries, melhorar acessibilidade e experiência offline, e concluir homologação integrada.
