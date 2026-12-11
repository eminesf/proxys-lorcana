// Lista as frases de habilidade que ainda nao tem traducao.
// Uso: node scripts/translation-todo.ts [saida.json]
// Gera um JSON { "frase em ingles": "" } pra preencher e juntar em
// src/data/pt-BR.lines.json.
import { readFileSync, writeFileSync } from "node:fs";
import { translateText, type LineDict } from "../src/lib/translateCore.ts";

const root = new URL("../", import.meta.url);
const catalog = JSON.parse(readFileSync(new URL("src/data/cards.json", root), "utf8"));
const dict: LineDict = JSON.parse(readFileSync(new URL("src/data/pt-BR.lines.json", root), "utf8"));

const missing = new Set<string>();
let done = 0;
for (const card of catalog.cards) {
  if (translateText(card, dict, missing) !== null) done++;
}
const out = process.argv[2];
console.log(`${done}/${catalog.cards.length} cartas traduzidas, ${missing.size} frases faltando`);
if (out) {
  writeFileSync(out, JSON.stringify(Object.fromEntries([...missing].map((l) => [l, ""])), null, 1));
  console.log(`-> ${out}`);
}
