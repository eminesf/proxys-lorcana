# Proxy Lorcana POA

Site sem fins lucrativos para imprimir proxies de Disney Lorcana **em português**, feito para
as ligas de Porto Alegre (até 12 proxies por deck).

## Como funciona

- **Catálogo:** `src/data/cards.json`, gerado a partir da API aberta da
  [Lorcast](https://lorcast.com). Quando sair coleção nova, rode `npm run sync-cards` e faça o
  commit do JSON.
- **Imagens:** carregadas da Lorcast. Para desenhar no canvas, passam por `/card-img/*`, que é
  um rewrite no `vercel.json` e um proxy no `vite.config.ts`.
- **Tradução:** o texto em PT-BR é desenhado por cima da caixa de texto da carta original
  (`src/lib/renderCard.ts`). A ordem de prioridade é:
  1. edição local do usuário (fica salva só no navegador);
  2. tradução curada em `src/data/pt-BR.json`;
  3. tradução automática das palavras-chave e lembretes, usando `src/data/glossary.ts`.
  Cartas com texto que ainda não foi traduzido saem em inglês.
  Só o texto de habilidades é traduzido. O texto de história (flavor) continua em inglês, e o
  separador entre os dois é copiado da própria carta original.
- **PDF:** gerado no navegador com jsPDF, com 9 cartas por folha A4 e guias de corte.

## Contribuindo com traduções

No site, abra a carta, clique em **Traduzir esta carta**, confira a prévia e depois em
**Copiar JSON da tradução**. Cole o resultado em `src/data/pt-BR.json`. A chave é
`"Nome - Versão"`, e todas as impressões da mesma carta usam a mesma tradução.

Markup do texto:

| Markup | Significado |
| --- | --- |
| `**NOME**` | nome da habilidade (rótulo escuro) |
| `{E}` | exaurir |
| `{I}` | tinta |
| `{S}` | força |
| `{W}` | vontade |
| `{L}` | lore |
| `(…)` | lembrete, sai em itálico |

Uma habilidade por linha. Para mudar um termo em todas as cartas (por exemplo, o nome de uma
palavra-chave), edite `src/data/glossary.ts`.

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
