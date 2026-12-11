// Baixa o catalogo de cartas da API da Lorcast (https://lorcast.com) e grava
// um JSON enxuto em src/data/cards.json. Rodar com `npm run sync-cards`
// sempre que sair coleção nova. O site nao chama a API em tempo real: assim
// fica rapido, funciona mesmo se a API cair e nao sobrecarrega a Lorcast.
import { writeFile, mkdir } from "node:fs/promises";

const API = "https://api.lorcast.com/v0";
const OUT = new URL("../src/data/cards.json", import.meta.url);
// A Lorcast pede um intervalo entre requisicoes.
const DELAY_MS = 150;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path) {
  const res = await fetch(`${API}${path}`, {
    headers: { "User-Agent": "proxy-lorcana-sync/1.0" },
  });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

// Guarda so o caminho da imagem: o site busca via /card-img/ (rewrite da
// Vercel e proxy do Vite), que deixa a imagem same-origin pro canvas.
function imagePath(url) {
  if (!url) return null;
  const u = new URL(url);
  return u.pathname.replace(/^\/card\/digital\/[a-z]+\//, "") + u.search;
}

const { results: sets } = await get("/sets");
const cards = [];
const setList = [];

for (const set of sets) {
  await sleep(DELAY_MS);
  const list = await get(`/sets/${encodeURIComponent(set.code)}/cards`);
  if (!Array.isArray(list) || list.length === 0) continue;
  setList.push({
    code: set.code,
    name: set.name,
    releasedAt: set.released_at,
  });
  for (const c of list) {
    const img = imagePath(c.image_uris?.digital?.large);
    if (!img) continue;
    cards.push({
      id: c.id,
      name: c.name,
      version: c.version ?? null,
      setCode: set.code,
      number: c.collector_number,
      rarity: c.rarity,
      ink: c.ink ?? null,
      inks: c.inks ?? null,
      type: c.type ?? [],
      classifications: c.classifications ?? [],
      cost: c.cost,
      inkwell: c.inkwell,
      strength: c.strength ?? null,
      willpower: c.willpower ?? null,
      lore: c.lore ?? null,
      moveCost: c.move_cost ?? null,
      text: c.text ?? "",
      flavor: c.flavor_text ?? null,
      illustrators: c.illustrators ?? [],
      image: img,
    });
  }
  console.log(`${set.code.padEnd(8)} ${String(list.length).padStart(4)}  ${set.name}`);
}

setList.sort((a, b) => (a.releasedAt ?? "").localeCompare(b.releasedAt ?? ""));

await mkdir(new URL(".", OUT), { recursive: true });
await writeFile(
  OUT,
  JSON.stringify({ syncedAt: new Date().toISOString(), sets: setList, cards })
);
console.log(`\n${cards.length} cartas em ${setList.length} coleções -> src/data/cards.json`);
