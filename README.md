# Proxy Lorcana POA

Site sem fins lucrativos para imprimir proxies de Disney Lorcana **em português**, feito para
a comunidade de Porto Alegre e para quem mais quiser jogar sem a barreira do idioma.

## Como funciona

- **Catálogo:** `src/data/cards.json`, gerado a partir da API aberta da
  [Lorcast](https://lorcast.com). Quando sair coleção nova, rode `npm run sync-cards` e faça o
  commit do JSON.
- **Imagens:** carregadas da Lorcast. Para desenhar no canvas, passam por `/card-img/*`, que é
  um rewrite no `vercel.json` e um proxy no `vite.config.ts`.
- **Tradução:** o texto em PT-BR é desenhado por cima da caixa de texto da carta original
  (`src/lib/renderCard.ts`). A tradução é feita por frase: `src/data/pt-BR.lines.json` é um
  dicionário de frase em inglês para frase em português, e todas as cartas com a mesma frase
  usam a mesma tradução. Lembretes de palavras-chave e de canções que não estão no dicionário
  são gerados por `src/data/glossary.ts`. Se o usuário editar uma carta, a edição fica salva só
  no navegador dele e tem prioridade.
  As palavras-chave (Evasive, Bodyguard, Singer…) e as classificações continuam em inglês e em
  negrito, porque fazem parte da dinâmica do jogo; só a explicação delas é traduzida. O texto
  de história (flavor) também continua em inglês, e o separador entre os dois é copiado da
  própria carta original.
- **PDF:** gerado no navegador com jsPDF, com 9 cartas por folha A4 e guias de corte.

## Contribuindo com traduções

Para corrigir uma frase em todas as cartas, edite `src/data/pt-BR.lines.json`. A chave é a
frase original em inglês, e o valor é a tradução.

Quando sair coleção nova, rode `npm run sync-cards` e depois
`node scripts/translation-todo.ts faltando.json` para listar as frases que ainda não têm
tradução.

Markup do texto:

| Markup | Significado |
| --- | --- |
| `**NOME**` | nome da habilidade (rótulo escuro) |
| `__Evasive__` | palavra-chave em negrito (não traduzir) |
| `{E}` | exaurir |
| `{I}` | tinta |
| `{S}` | força |
| `{W}` | vontade |
| `{L}` | lore |
| `{IW}` | tinteiro (inkwell) |
| `(…)` | lembrete, sai em itálico |

## Desenvolvimento

```bash
npm install
npm run dev          # http://localhost:5173
npm run build
npm run sync-cards   # atualiza o catálogo
```

## Aviso

Projeto de fãs, sem ligação com a Disney ou a Ravensburger. Disney Lorcana é marca da Disney e
da Ravensburger, e as artes pertencem aos seus ilustradores. Proxies não são para venda.
