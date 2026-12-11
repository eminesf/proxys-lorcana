// Glossario PT-BR.
//
// Palavras-chave (Evasive, Bodyguard, Shift...) NAO sao traduzidas: fazem
// parte da dinamica do jogo e todo mundo as conhece pelo nome em ingles. Na
// carta elas saem em negrito; so o lembrete entre parenteses e traduzido.
// Mudou aqui, muda em todas as cartas.

export const TYPES: Record<string, string> = {
  Character: "Personagem",
  Action: "Ação",
  Song: "Canção",
  Item: "Item",
  Location: "Local",
};

// Lembretes das palavras-chave. `n` e o numero (Shift 5 -> "5"), `named` o
// alvo do Shift, `subject` o tipo da carta (character, item, location).
export type ReminderArgs = { n: string; named: string; subject: string };

export const KEYWORDS: Record<string, (a: ReminderArgs) => string> = {
  Evasive: () => "Apenas personagens com Evasive podem desafiar este personagem.",
  Bodyguard: () =>
    "Este personagem pode entrar em jogo exaurido. Um personagem oponente que desafiar um dos seus personagens deve escolher um com Bodyguard, se possível.",
  Challenger: ({ n }) => `Ao desafiar, este personagem recebe ${n} {S}.`,
  Rush: () => "Este personagem pode desafiar no turno em que é jogado.",
  Ward: ({ subject }) =>
    subject === "item"
      ? "Oponentes não podem escolher este item."
      : "Oponentes não podem escolher este personagem, exceto para desafiar.",
  Reckless: () =>
    "Este personagem não pode cumprir missões e deve desafiar a cada turno, se possível.",
  Resist: ({ n }) => `O dano causado a este personagem é reduzido em ${n.replace("+", "")}.`,
  Support: () =>
    "Sempre que este personagem cumprir uma missão, você pode adicionar a {S} dele à {S} de outro personagem escolhido neste turno.",
  Singer: ({ n }) => `Este personagem conta como custo ${n} para cantar canções.`,
  "Sing Together": ({ n }) =>
    `Qualquer número de personagens seus ou dos seus colegas de equipe com custo total ${n} ou mais pode {E} para cantar esta canção de graça.`,
  Vanish: () => "Quando um oponente escolher este personagem para uma ação, bana-o.",
  Alert: () => "Este personagem pode desafiar como se tivesse Evasive.",
  Boost: ({ n, subject }) =>
    `Uma vez durante o seu turno, você pode pagar ${n} {I} para colocar a carta do topo do seu deck virada para baixo sob ${subject === "location" ? "este local" : "este personagem"}.`,
  Shift: ({ n, named }) => `Você pode pagar ${n} {I} para jogar esta carta por cima de ${named}.`,
  "Universal Shift": ({ n }) =>
    `Você pode pagar ${n} {I} para jogar esta carta por cima de qualquer um dos seus personagens.`,
};

// Lembrete de cancao: "(A character with cost N or more can {E} to sing this
// song for free.)"
export const songReminder = (n: string) =>
  `Um personagem com custo ${n} ou mais pode {E} para cantar esta canção de graça.`;
