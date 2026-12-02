# Sprint 3 — Etapa 1: migração assistida dos dados locais

## Escopo

- Tela de prévia, exportação de backup JSON e confirmação explícita na página inicial autenticada.
- Migração de metas, até 365 registros diários, 100 pesagens, 200 notas e 20 fotos JPEG compactadas.
- Endpoint `POST /api/v1/migration/fitness` protegido por sessão e validação Zod.
- Transação atômica: se qualquer inserção falhar, nenhuma alteração será confirmada.
- Proteção contra duplicações: somente conta sem registros de notas, dias, pesos, fotos e preferências pode importar.
- Dados locais NÃO são apagados após a migração. Não há importação automática.
- Módulos financeiros e agenda não são migrados.

## Passo a passo

1. Rode o banco e a API e faça login na conta real com `VITE_ENABLE_API_AUTH=true`.
2. Na Visão geral, clique em **Baixar backup JSON** e guarde-o em local privado.
3. Clique em **Pré-visualizar dados**. Revise as quantidades e os avisos.
4. Marque a confirmação e clique em **Importar para minha conta**.
5. Recarregue a página e confira metas, pesos, notas, treinos, refeições e hábitos.
6. Caso a conta já tenha qualquer registro, a API retorna HTTP 409 sem modificar nada. Não há mesclagem automática.

## Restrições conhecidas

- Fotos locais PNG, WebP ou JPEG acima de ~195 KB são ignoradas com aviso; continuam no backup. Fotos importadas permanecem em texto base64 no PostgreSQL nesta etapa, não em storage externo.
- A prévia usa os dados `shapelab-v3` (ou `shapelab-v2` legado) carregados pelo navegador atual. O JSON exportado serve como backup, mas não há upload de arquivo JSON nesta etapa.
- O endpoint aceita JSON até 5 MB. Fotos e demais campos são validados pelo servidor.
- O servidor deve ser publicado com HTTPS, origem confiável e banco protegido. Não use essa importação com dados sensíveis em ambientes públicos sem revisão de segurança e privacidade.

## Testes recomendados

- Importar conta vazia e conferir totais.
- Repetir importação e receber HTTP 409.
- Tentar importar como usuário não autenticado e receber HTTP 401.
- Enviar dia inválido e receber HTTP 400.
- Simular falha de banco e verificar rollback.
- Validar que usuário B não visualiza os registros do usuário A.

## Próxima etapa

Sprint 3.2: armazenamento privado de imagens fora do banco, políticas de acesso e testes de integração automatizados.
