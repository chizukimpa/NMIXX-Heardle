# NMIXX Heardle

> Jogo diário de adivinhar músicas do NMIXX por fragmentos de áudio.

## Sobre

Um jogo diário feito de fã para fã (NSWERs) para testar seus conhecimentos sobre a
discografia do **NMIXX**! Adivinhe a música do dia ouvindo pequenos fragmentos
aleatórios.

## Funcionalidades

- Fragmentos aleatórios de 2,5 segundos de qualquer parte da faixa.
- Cinco tentativas por música.
- Refrão completo como recompensa ao acertar.
- Uma nova música todos os dias à meia-noite (horário local).

### Como jogar

1. Aperte **Play** para ouvir o primeiro fragmento.
2. Digite o nome da música na barra de pesquisa.
3. Se errar ou escolher **Pular**, um novo fragmento aleatório é desbloqueado.
4. Você tem **5 tentativas** para acertar.
5. Se acertar, desbloqueia o **Refrão Completo**.
6. Uma nova música é sorteada todos os dias à meia-noite (horário local).

## Tecnologias

- React + Vite
- Tailwind CSS
- Font Awesome
- Vercel

## Download e acesso

Jogue em **https://nmixx-heardle.vercel.app**.

## Como rodar

```bash
npm install
npm run dev
npm run build
```

Requisitos: Node.js e npm.

## Estrutura

```
src/          App.jsx, main.jsx, index.css e songs.json
public/       ícones, logo e arquivos de áudio
index.html
package.json
vite.config.js
tailwind.config.js
```

## Créditos

Projeto sem fins lucrativos. Todos os direitos musicais pertencem à
**JYP Entertainment**.

- **Favicon (logo O.O)**: criado por [@nutmixx](https://twitter.com/nutmixx),
  disponível no [Nutmixx Logos](https://nutmixx.wixsite.com/nutmixx/nmixx-logos).
- **Logo oficial do NMIXX**: retirado do
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:NMIXX_logo.svg).
- Agradecimentos aos NSWERs e aos criadores dos recursos visuais utilizados.

## Licença

Projeto de fã, sem fins lucrativos; não afiliado à JYP Entertainment. Não há licença de
software definida.
