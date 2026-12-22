# Gestão Saúde: front-end

Front-end em Angular 21 com Bootstrap 5 e Bootstrap Icons. Usa a API do projeto `gestao-saude-api`.

## Executar

1. Inicie a API em `http://localhost:8080` (na pasta dela, `mvn spring-boot:run`).
2. Aqui, na primeira vez, instale as dependências com `npm ci`.
3. Rode `npm start` e abra `http://localhost:4200`.

Em desenvolvimento, `proxy.conf.json` encaminha `/api` para a API.

## Outros comandos

- `npm test`: testes
- `npm run build`: versão de produção, em `dist/`

## Estrutura

- `src/app/farmacia`, `src/app/hospital` e `src/app/transporte`: um por módulo, cada um com suas `paginas`, `model`, `constantes`, `templates` e o arquivo de rotas

Fora dos módulos fica só o que é comum a todos:

- `src/app/constantes`: valores fixos (endereço da API, listas de opções)
- `src/app/model`: interfaces dos dados
- `src/app/paginas`: login, início, trocar senha e usuários; uma pasta por tela, com o componente e o service
- `src/app/templates/menu`: menu lateral com os três módulos da proposta
