# Como gerar um arquivo `.exe` para Windows

Este app foi construído como aplicação web e já pode ser **instalado diretamente no Windows** pelo Chrome ou Edge em janela própria (com atalho na área de trabalho e funcionamento offline).

Se você preferir gerar um arquivo `.exe` independente no seu computador Windows:

1. Exporte este projeto para o seu PC e instale o [Node.js LTS](https://nodejs.org/).
2. Abra o terminal na pasta do projeto e execute:
   ```powershell
   npm install
   npm run build
   npm install -D electron electron-builder
   ```
3. Adicione `"main": "desktop/main.cjs"` e `"build-exe": "electron-builder --win portable"` (em `scripts`) no `package.json`, configurando `"base": "./"` no `vite.config.ts`.
4. Rode:
   ```powershell
   npm run build-exe
   ```
   O arquivo `.exe` portátil será salvo dentro da pasta `dist/`.
