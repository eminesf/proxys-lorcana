import { useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "@/state/CartContext";
import { directImageUrl } from "@/lib/renderCard";
import { exportCartToPdf, cardsPerPage, type PageSize } from "@/lib/pdf";
import { canOverlay, resolveTranslation, useLocalTranslations } from "@/lib/translate";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const SETTINGS_KEY = "proxy-lorcana-opcoes";

interface Settings {
  pageSize: PageSize;
  cropMarks: boolean;
  translate: boolean;
  proxyMark: boolean;
  scale: number;
}

const DEFAULTS: Settings = { pageSize: "a4", cropMarks: true, translate: true, proxyMark: true, scale: 1 };

function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}

const PAPER = [
  { value: "a4", label: "A4" },
  { value: "letter", label: "Carta (Letter)" },
];
const SCALE = [
  { value: "1", label: "Real (63,5 × 88,9 mm)" },
  { value: "0.97", label: "3% menor (sleeve com a original)" },
];

interface CartSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function CartSidebar({ open, onClose }: CartSidebarProps) {
  const { lines, totalCopies, setQty, remove, clear } = useCart();
  const local = useLocalTranslations();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const upd = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v }));

  const perPage = cardsPerPage(settings.pageSize, settings.scale);
  const pageCount = totalCopies ? Math.ceil(totalCopies / perPage) : 0;

  async function handleExport() {
    setExporting(true);
    setError(null);
    setProgress({ done: 0, total: totalCopies });
    try {
      await exportCartToPdf(lines, settings, setProgress);
    } catch (err) {
      console.error(err);
      setError("Erro ao gerar o PDF. Tente de novo.");
    } finally {
      setExporting(false);
    }
  }

  const check = (k: "translate" | "proxyMark" | "cropMarks", label: string) => (
    <Label className="flex cursor-pointer items-center gap-2.5 font-normal">
      <Checkbox checked={settings[k]} onCheckedChange={(c) => upd(k, c === true)} />
      {label}
    </Label>
  );

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetClose
          render={
            <Button
              size="icon"
              aria-label="Fechar"
              className="absolute top-3 right-3 z-20 size-10 rounded-full bg-primary text-primary-foreground shadow-lg ring-2 ring-background/60 hover:bg-primary/90 sm:size-9 sm:bg-secondary sm:text-secondary-foreground sm:ring-0 sm:hover:bg-secondary/80"
            />
          }
        >
          <X className="size-5" />
        </SheetClose>
        <SheetHeader className="border-b px-4 py-3 pr-16">
          <SheetTitle className="font-heading text-2xl font-bold tracking-wide">Impressão</SheetTitle>
          <SheetDescription>
            {totalCopies} {totalCopies === 1 ? "cópia" : "cópias"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
          {lines.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Adicione cartas na busca para montar sua folha de proxies.
            </p>
          ) : (
            lines.map(({ card, qty }) => {
              const tr = resolveTranslation(card, local);
              const pt = settings.translate && tr.source !== "none" && !!tr.text && canOverlay(card);
              return (
                <div key={card.id} className="flex items-center gap-3 rounded-lg bg-muted/60 p-2">
                  <img src={directImageUrl(card, "small")} alt="" className="w-11 shrink-0 rounded" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-sm font-semibold">{card.name}</p>
                    {card.version && <p className="truncate text-xs text-muted-foreground">{card.version}</p>}
                    <span
                      className={cn(
                        "mt-1 inline-block rounded px-1.5 text-[0.65rem] font-bold",
                        pt ? "bg-emerald-600 text-white" : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {pt ? "PT-BR" : "Inglês"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => setQty(card, qty - 1)} aria-label="Diminuir">
                      <Minus />
                    </Button>
                    <span className="w-5 text-center font-bold tabular-nums">{qty}</span>
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => setQty(card, qty + 1)} aria-label="Aumentar">
                      <Plus />
                    </Button>
                  </div>
                  <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" onClick={() => remove(card.id)} aria-label="Remover">
                    <X />
                  </Button>
                </div>
              );
            })
          )}
        </div>

        {lines.length > 0 && (
          <SheetFooter className="gap-3 border-t px-4 py-4">
            <div className="space-y-2.5 text-sm">
              {check("translate", "Imprimir em português (quando houver tradução)")}
              {check("proxyMark", "Marcar “PROXY” na borda")}
              {check("cropMarks", "Guias de corte")}
            </div>
            <div className="grid grid-cols-[1fr_1.5fr] gap-2">
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Papel</span>
                <Select items={PAPER} value={settings.pageSize} onValueChange={(v) => upd("pageSize", v as PageSize)}>
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAPER.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Tamanho</span>
                <Select items={SCALE} value={String(settings.scale)} onValueChange={(v) => upd("scale", Number(v))}>
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCALE.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {perPage} cartas por página · {pageCount} {pageCount === 1 ? "página" : "páginas"}. Na impressora, use
              “Tamanho real / 100%”.
            </p>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button className="h-11 text-base" onClick={handleExport} disabled={exporting}>
              {exporting ? `Gerando PDF… ${progress.done}/${progress.total}` : "Gerar PDF"}
            </Button>
            <Button variant="ghost" onClick={clear} disabled={exporting}>
              Limpar lista
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
