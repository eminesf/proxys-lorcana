// Nucleo da traducao, sem React nem JSON importado: roda no navegador e no
// Node (scripts/translation-todo.ts usa pra listar o que falta traduzir).
import { KEYWORDS, songReminder } from "../data/glossary.ts";

export interface CardLike {
  type: string[];
  text: string;
}

/** Dicionario de frases: texto em ingles (normalizado) -> PT-BR. */
export type LineDict = Record<string, string>;

/** Normaliza uma frase pra servir de chave no dicionario. */
export function normLine(s: string): string {
  return s.replace(/\r/g, "").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
}

const KEYWORD_NAMES = Object.keys(KEYWORDS).sort((a, b) => b.length - a.length);

function subjectOf(card: CardLike): string {
  if (card.type.includes("Location")) return "location";
  if (card.type.includes("Item")) return "item";
  return "character";
}

function shiftTarget(reminder: string): string | null {
  const named = reminder.match(/characters named ([^.)]+)/);
  if (named) return `um dos seus personagens chamado ${named[1].trim()}`;
  const cls = reminder.match(/one of your ([\w' ]+?) characters/);
  if (cls) return `um dos seus personagens ${cls[1]}`;
  return null;
}

/**
 * Traduz uma linha do texto em ingles. Palavras-chave e lembrete de cancao
 * sao gerados pelo glossario; o resto vem do dicionario de frases. Devolve
 * null se faltar traducao. `missing` recebe as frases que faltam.
 */
export function translateLine(
  line: string,
  card: CardLike,
  dict: LineDict,
  missing?: Set<string>
): string | null {
  const s = normLine(line);
  if (!s) return "";

  const known = dict[s];
  if (known !== undefined) return known;

  const song = s.match(
    /^\(A character with cost (\d+) or more can \{E\} to sing this song for free\.\)\s*(.*)$/
  );
  if (song) {
    const rest = translateLine(song[2], card, dict, missing);
    if (rest === null) return null;
    return `(${songReminder(song[1])})${rest ? `\n${rest}` : ""}`;
  }

  // Palavra-chave no inicio. "Puppy Shift 3" (Shift com classificacao) tambem.
  let kw = KEYWORD_NAMES.find((k) => s === k || s.startsWith(`${k} `) || s.startsWith(`${k}(`));
  const classShift = !kw && s.match(/^([A-Z][\w ]*?) Shift\b(?= |$)/);
  if (classShift) kw = `${classShift[1]} Shift`;
  if (!kw) {
    missing?.add(s);
    return null;
  }

  const reminderFn = KEYWORDS[kw] ?? KEYWORDS.Shift;
  let rest = s.slice(kw.length);
  const num = rest.match(/^\s*(\+?\d+)/);
  const n = num ? num[1] : "";
  if (num) rest = rest.slice(num[0].length);
  const inkCost = rest.match(/^\s*\{I\}/);
  if (inkCost) rest = rest.slice(inkCost[0].length);

  let reminderEn = "";
  const rem = rest.match(/^\s*\(([^)]*)\)\.?/);
  if (rem) {
    reminderEn = rem[1];
    rest = rest.slice(rem[0].length);
  }

  const isShift = kw.endsWith("Shift");
  let reminderPt = "";
  if (reminderEn) {
    if (isShift && kw !== "Universal Shift") {
      // Shift com regra diferente (Duo, Temporary...) vem do dicionario.
      const target = /^You may pay \d+ \{I\} to play this on top of one of your [^.]+\.$/.test(reminderEn)
        ? shiftTarget(reminderEn)
        : null;
      if (!target) {
        const whole = dict[normLine(`(${reminderEn})`)];
        if (whole === undefined) {
          missing?.add(normLine(`(${reminderEn})`));
          return null;
        }
        reminderPt = ` ${whole}`;
      } else {
        reminderPt = ` (${reminderFn({ n, named: target, subject: subjectOf(card) })})`;
      }
    } else {
      reminderPt = ` (${reminderFn({ n, named: "", subject: subjectOf(card) })})`;
    }
  }

  // Na carta, "Shift 5 {I}" sai inteiro em negrito.
  const head = `__${kw}${n ? ` ${n}` : ""}${isShift || kw === "Boost" ? " {I}" : ""}__`;
  const tail = translateLine(rest, card, dict, missing);
  if (tail === null) return null;
  return `${head}${reminderPt}${tail ? `\n${tail}` : ""}`;
}

/** Traduz o texto inteiro da carta, ou null se faltar alguma frase. */
export function translateText(card: CardLike, dict: LineDict, missing?: Set<string>): string | null {
  const out: string[] = [];
  let ok = true;
  for (const line of card.text.split("\n")) {
    const t = translateLine(line, card, dict, missing);
    if (t === null) ok = false;
    else if (t) out.push(t);
  }
  return ok ? out.join("\n") : null;
}
