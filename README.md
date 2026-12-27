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

Cada arquivo fica o mais perto possível de quem o usa:

1. **Usado por uma funcionalidade:** no pacote dela, em `paginas/<nome>`. A tela e o service ficam na raiz do pacote; o resto, em `components`, `model`, `constantes` e `util`.
2. **Usado por várias do mesmo módulo:** nas pastas do módulo (`farmacia`, `hospital` ou `transporte`): `templates` para componentes, `model`, `constantes` e `util`.
3. **Usado por mais de um módulo:** nas mesmas pastas, em `src/app`.
4. **Diretivas:** em `src/app/diretivas/<nome>`.
5. **Testes:** ao lado do que testam, com o mesmo nome.

Na raiz de `src/app` ficam só os arquivos `app.*`. Login, sessão e permissões ficam em `src/app/seguranca`.
