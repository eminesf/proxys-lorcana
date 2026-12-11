import type { ReactNode } from "react";
import { ICONS, ICON_SCALE, type IconKind } from "@/lib/icons";
import { cn } from "@/lib/utils";

const ICON_TITLE: Record<IconKind, string> = {
  E: "exaurir",
  I: "tinta",
  S: "força",
  W: "vontade",
  L: "lore",
};

export function LorcanaIcon({ kind, className }: { kind: IconKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("inline-block -translate-y-[0.08em] align-middle", className)}
      style={{ width: `${1.05 * ICON_SCALE[kind]}em`, height: `${1.05 * ICON_SCALE[kind]}em`, margin: ICON_SCALE[kind] > 1 ? "-0.15em 0" : undefined }}
      role="img"
      aria-label={ICON_TITLE[kind]}
    >
      <title>{ICON_TITLE[kind]}</title>
      {ICONS[kind].map((l, i) =>
        l.stroke ? (
          <path key={i} d={l.d} fill="none" stroke={l.color === "ink" ? "currentColor" : "var(--popover)"} strokeWidth={l.stroke} strokeLinecap="round" />
        ) : (
          <path key={i} d={l.d} fill={l.color === "ink" ? "currentColor" : "var(--popover)"} fillRule={l.evenOdd ? "evenodd" : "nonzero"} />
        )
      )}
    </svg>
  );
}

/** Markup da carta (**NOME**, __Palavra-chave__, {E}...) formatado em HTML. */
export function CardText({ markup, className }: { markup: string; className?: string }) {
  const re = /\*\*(.+?)\*\*|__(.+?)__|\{(IW|E|I|S|W|L)\}/g;
  return (
    <div className={cn("space-y-1.5 leading-relaxed", className)}>
      {markup.split("\n").map((line, li) => {
        const nodes: ReactNode[] = [];
        let last = 0;
        let i = 0;
        const inline = (text: string) => {
          // icones dentro de __...__ (ex.: "Shift 5 {I}")
          const parts: ReactNode[] = [];
          let l2 = 0;
          for (const m of text.matchAll(/\{(IW|E|I|S|W|L)\}/g)) {
            if (m.index > l2) parts.push(text.slice(l2, m.index));
            parts.push(<LorcanaIcon key={`i${i++}`} kind={(m[1] === "IW" ? "I" : m[1]) as IconKind} />);
            l2 = m.index + m[0].length;
          }
          parts.push(text.slice(l2));
          return parts;
        };
        for (const m of line.matchAll(re)) {
          if (m.index > last) nodes.push(line.slice(last, m.index));
          if (m[1])
            nodes.push(
              <span key={i++} className="mr-0.5 rounded bg-[#3d3027] px-1.5 py-px text-[0.85em] font-bold tracking-wide text-[#f6e7c8]">
                {m[1]}
              </span>
            );
          else if (m[2]) nodes.push(<strong key={i++}>{inline(m[2])}</strong>);
          else nodes.push(<LorcanaIcon key={i++} kind={(m[3] === "IW" ? "I" : m[3]) as IconKind} />);
          last = m.index + m[0].length;
        }
        if (last < line.length) nodes.push(line.slice(last));
        return <p key={li}>{nodes}</p>;
      })}
    </div>
  );
}
