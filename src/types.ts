export interface Card {
  id: string;
  name: string;
  version: string | null;
  setCode: string;
  number: string;
  rarity: string;
  ink: string | null;
  inks: string[] | null;
  type: string[];
  classifications: string[];
  cost: number;
  inkwell: boolean;
  strength: number | null;
  willpower: number | null;
  lore: number | null;
  moveCost: number | null;
  text: string;
  flavor: string | null;
  illustrators: string[];
  /** Caminho relativo da imagem na Lorcast, ex.: "crd_xxx.avif?123" */
  image: string;
}

export interface CardSet {
  code: string;
  name: string;
  releasedAt: string | null;
}

export interface Catalog {
  syncedAt: string;
  sets: CardSet[];
  cards: Card[];
}

/**
 * Traducao do texto de habilidades de uma carta (o flavor fica em ingles).
 * Markup: **NOME DA HABILIDADE**, {E} {I} {S} {W} {L}.
 */
export interface TranslationEntry {
  text: string;
}

export interface CartLine {
  card: Card;
  qty: number;
}
