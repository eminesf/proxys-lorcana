import { useRef } from "react";
import { Search, X } from "lucide-react";
import type { CardSet } from "@/types";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface FilterState {
  query: string;
  format: string;
  set: string;
  ink: string;
  type: string;
  onlyTranslated: boolean;
}

export const ALL = "all";

/** Coleções principais numeradas (1, 2, …). As demais são promos/especiais. */
export const isMainSet = (code: string) => /^\d+$/.test(code);

/** Formato Core: por enquanto, coleções 9 a 14. Infinity aceita tudo. */
export const CORE_SETS = new Set(["9", "10", "11", "12", "13", "14"]);

export function inFormat(setCode: string, format: string) {
  return format !== "core" || CORE_SETS.has(setCode);
}

export const INK_COLORS: Record<string, string> = {
  Amber: "#f4b223",
  Amethyst: "#8b4fa0",
  Emerald: "#2f9a48",
  Ruby: "#d3203a",
  Sapphire: "#1593d1",
  Steel: "#a3acb8",
};

function InkDot({ ink }: { ink: string }) {
  const color = INK_COLORS[ink];
  if (!color) return null;
  return (
    <span
      aria-hidden
      className="inline-block size-3 shrink-0 rounded-full ring-1 ring-black/30"
      style={{ background: `radial-gradient(circle at 35% 30%, #ffffff66, transparent 55%), ${color}` }}
    />
  );
}

const INKS: Record<string, string> = {
  Amber: "Âmbar",
  Amethyst: "Ametista",
  Emerald: "Esmeralda",
  Ruby: "Rubi",
  Sapphire: "Safira",
  Steel: "Aço",
};

const TYPES: Record<string, string> = {
  Character: "Personagem",
  Action: "Ação",
  Song: "Canção",
  Item: "Item",
  Location: "Local",
};

interface Option {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface OptionGroup {
  label?: string;
  options: Option[];
}

function FilterSelect({
  value,
  onChange,
  groups,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  groups: OptionGroup[];
  label: string;
}) {
  const all = groups.flatMap((g) => g.options);
  const current = all.find((o) => o.value === value);
  return (
    <Select items={all} value={value} onValueChange={(v) => onChange((v as string) ?? ALL)}>
      <SelectTrigger className="h-10 w-full min-w-0" aria-label={label}>
        <SelectValue>
          {() => (
            <span className="flex min-w-0 items-center gap-2">
              {current?.icon}
              <span className="truncate">{current?.label ?? ""}</span>
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {groups.map((g, i) => (
          <SelectGroup key={g.label ?? i}>
            {i > 0 && <SelectSeparator />}
            {g.label && <SelectLabel>{g.label}</SelectLabel>}
            {g.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                <span className="flex items-center gap-2">
                  {o.icon}
                  {o.label}
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

interface FiltersProps {
  value: FilterState;
  onChange: (v: FilterState) => void;
  sets: CardSet[];
  resultCount: number;
}

export function Filters({ value, onChange, sets, resultCount }: FiltersProps) {
  const set = <K extends keyof FilterState>(k: K, v: FilterState[K]) => onChange({ ...value, [k]: v });
  const searchRef = useRef<HTMLInputElement>(null);

  const visibleSets = [...sets].reverse().filter((s) => inFormat(s.code, value.format));
  const setGroups: OptionGroup[] = [
    { options: [{ value: ALL, label: "Todas as coleções" }] },
    {
      label: "Coleções principais",
      options: visibleSets
        .filter((s) => isMainSet(s.code))
        .map((s) => ({ value: s.code, label: `${s.code}. ${s.name}` })),
    },
    {
      label: "Coleções especiais",
      options: visibleSets.filter((s) => !isMainSet(s.code)).map((s) => ({ value: s.code, label: s.name })),
    },
  ].filter((g) => g.options.length > 0);
  const formatGroups: OptionGroup[] = [
    {
      options: [
        { value: ALL, label: "Todos os formatos" },
        { value: "core", label: "Core (coleções 9–14)" },
        { value: "infinity", label: "Infinity (todas)" },
      ],
    },
  ];
  const inkGroups: OptionGroup[] = [
    {
      options: [
        { value: ALL, label: "Todas as tintas" },
        ...Object.entries(INKS).map(([v, l]) => ({ value: v, label: l, icon: <InkDot ink={v} /> })),
      ],
    },
  ];
  const typeGroups: OptionGroup[] = [
    { options: [{ value: ALL, label: "Todos os tipos" }, ...Object.entries(TYPES).map(([v, l]) => ({ value: v, label: l }))] },
  ];

  const setFormat = (format: string) =>
    onChange({ ...value, format, set: inFormat(value.set, format) || value.set === ALL ? value.set : ALL });

  return (
    <>
      {/* Busca fixa no topo no mobile (logo abaixo do cabeçalho de 3.5rem + borda). Precisa ser
          filha direta do <main> para o sticky valer pela página toda. */}
      <div className="sticky top-[calc(3.5rem+1px)] z-20 -mx-3 bg-background/90 px-3 py-2 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          inputMode="search"
          placeholder="Buscar por nome, versão, texto ou número…"
          ref={searchRef}
          value={value.query}
          onChange={(e) => set("query", e.target.value)}
          className="h-11 pr-12 pl-9 text-base [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value.query && (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => {
              set("query", "");
              searchRef.current?.focus();
            }}
            className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow transition-colors hover:bg-primary/85"
          >
            <X className="size-4.5" strokeWidth={2.75} />
          </button>
        )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center">
        <FilterSelect label="Formato" value={value.format} onChange={setFormat} groups={formatGroups} />
        <FilterSelect label="Coleção" value={value.set} onChange={(v) => set("set", v)} groups={setGroups} />
        <FilterSelect label="Tinta" value={value.ink} onChange={(v) => set("ink", v)} groups={inkGroups} />
        <FilterSelect label="Tipo" value={value.type} onChange={(v) => set("type", v)} groups={typeGroups} />
        <div className="col-span-2 flex items-center justify-between gap-4 lg:col-span-1 lg:justify-end">
          <Label className="flex cursor-pointer items-center gap-2 font-normal">
            <Checkbox checked={value.onlyTranslated} onCheckedChange={(c) => set("onlyTranslated", c === true)} />
            Só traduzidas
          </Label>
          <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">{resultCount} cartas</span>
        </div>
      </div>
    </>
  );
}
