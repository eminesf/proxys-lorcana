import { useSyncExternalStore } from "react";
import type { Card, TranslationEntry } from "../types";
import { translateText, type LineDict } from "./translateCore";

/** Chave das edicoes locais: "Nome - Versao" (todas as impressoes juntas). */
export function translationKey(card: Pick<Card, "name" | "version">): string {
  return card.version ? `${card.name} - ${card.version}` : card.name;
}

// ---------------------------------------------------------------------------
// Dicionario de frases (src/data/pt-BR.lines.json), carregado com o catalogo.

let lineDict: LineDict = {};
export function setLineDictionary(dict: LineDict) {
  lineDict = dict;
}

// ---------------------------------------------------------------------------
// Edicoes locais (feitas no navegador, ainda nao enviadas pro repositorio)

const LOCAL_KEY = "proxy-lorcana-traducoes";
type LocalMap = Record<string, TranslationEntry>;
let localMap: LocalMap = readLocal();
const listeners = new Set<() => void>();

function readLocal(): LocalMap {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "{}") as LocalMap;
  } catch {
    return {};
  }
}

export function setLocalTranslation(key: string, entry: TranslationEntry | null) {
  const next = { ...localMap };
  if (entry) next[key] = entry;
  else delete next[key];
  localMap = next;
  localStorage.setItem(LOCAL_KEY, JSON.stringify(localMap));
  listeners.forEach((l) => l());
}

export function useLocalTranslations(): LocalMap {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => localMap
  );
}

// ---------------------------------------------------------------------------

export type TranslationSource = "local" | "pt" | "none";

export interface ResolvedTranslation {
  source: TranslationSource;
  text: string;
}

export function resolveTranslation(card: Card, local: LocalMap = localMap): ResolvedTranslation {
  const own = local[translationKey(card)];
  if (own) return { source: "local", text: own.text };
  const text = translateText(card, lineDict);
  if (text !== null) return { source: "pt", text };
  return { source: "none", text: "" };
}

/** Raridades com moldura especial: a sobreposicao nao bate com o layout. */
const SPECIAL_FRAMES = new Set(["Enchanted", "Iconic", "Epic"]);

export function canOverlay(card: Card): boolean {
  return !SPECIAL_FRAMES.has(card.rarity);
}

export const SOURCE_LABEL: Record<TranslationSource, string> = {
  local: "PT-BR (sua edição)",
  pt: "PT-BR",
  none: "Só em inglês",
};

/** Texto em ingles no mesmo markup das traducoes (nomes de habilidade em **). */
export function englishAsMarkup(text: string): string {
  return text
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/^([A-Z0-9][A-Z0-9'’!?.,&\- ]*[A-Z0-9!?.'’])(?= )/, "**$1**"))
    .join("\n");
}
