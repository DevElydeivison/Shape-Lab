# ShapeLab — Sprint 3, Etapa 2: fotos privadas

## O que mudou
- Novas fotos JPEG comprimidas são salvas como arquivos em `PHOTO_STORAGE_DIR`, com nome UUID e permissão restrita.
- PostgreSQL mantém metadados e marcador `private-file:<uuid>.jpg` em `ProgressPhoto.imageData` para evitar uma migração destrutiva imediata.
- `GET /api/v1/photos` devolve metadados e `imageUrl`, sem bytes de imagem.
- `GET /api/v1/photos/:id/image` exige sessão válida e verifica `userId`; respostas com `Cache-Control: private, no-store`.
- Exclusão remove metadados e tenta apagar o arquivo privado.
- Registros antigos com `data:image/jpeg;base64,...` permanecem legíveis na rota protegida, sem expor o base64 na listagem.
- Testes unitários iniciais cobrem validação de formato e proteção de caminhos.

## Execução
1. `npm install`
2. Defina `PHOTO_STORAGE_DIR` em `apps/api/.env` com caminho para **volume persistente privado**, inacessível pela web.
3. Configure PostgreSQL e rode `npm run db:generate && npm run db:migrate`.
4. Rode `npm run dev:api` e `npm run dev`.
5. `npm run test:api`, `npm run typecheck:api`, `npm run typecheck` e `npm run build`.

## Avisos importantes
- **Não hospede esta versão em um filesystem efêmero**, como funções serverless sem volume persistente. Fotos novas desaparecerão após reinicializações ou redeploys. Para esse tipo de hospedagem, implemente armazenamento de objetos privado (S3/R2) e URLs assinadas.
- A migração da Sprint 3.1 ainda importa fotos legadas como base64 no banco. Conversão em lote para arquivos privados é trabalho pendente; não apague esses dados antes de uma migração testada.
- A exclusão de metadados antes da exclusão do arquivo pode deixar um arquivo órfão se o armazenamento falhar. Em produção, adote fila de limpeza/reconciliação e backup com restauração testada.
- Imagens contêm dados pessoais: definir retenção, exclusão, consentimento e política de privacidade antes do lançamento.
- Testes de integração com PostgreSQL e duas contas distintas ainda são necessários. Não considere pronto para produção sem eles.

## Checklist de integração manual
1. Conta A envia foto e vê miniatura.
2. Conta B recebe 404 ao acessar `GET /api/v1/photos/<id-da-conta-A>/image`.
3. Usuário sem sessão recebe 401 na rota de imagem.
4. A lista de fotos não contém `imageData`.
5. Após reiniciar o backend, foto continua disponível no volume.
6. Exclusão remove foto e o arquivo.
7. Foto importada na Sprint 3.1 continua visível.
