import cardsUrl from "./cards.json?url";
import linesUrl from "./pt-BR.lines.json?url";
import type { Catalog } from "../types";
import { setLineDictionary } from "../lib/translate";
import type { LineDict } from "../lib/translateCore";

// Os JSONs sao servidos como arquivos estaticos (fora do bundle JS): a pagina
// abre rapido e catalogo + traducoes carregam em paralelo.
let catalog: Promise<Catalog> | null = null;

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json() as Promise<T>;
}

export function loadCatalog(): Promise<Catalog> {
  catalog ??= Promise.all([getJson<Catalog>(cardsUrl), getJson<LineDict>(linesUrl)]).then(
    ([cat, lines]) => {
      setLineDictionary(lines);
      return cat;
    }
  );
  return catalog;
}
