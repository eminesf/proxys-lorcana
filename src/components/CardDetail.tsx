import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Minus, Plus, X } from "lucide-react";
import type { Card } from "@/types";
import { useCart } from "@/state/CartContext";
import { directImageUrl, renderCardUrl } from "@/lib/renderCard";
import {
  SOURCE_LABEL,
  canOverlay,
  englishAsMarkup,
  resolveTranslation,
  setLocalTranslation,
  translationKey,
  useLocalTranslations,
} from "@/lib/translate";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { CardText } from "./CardText";
import { cn } from "@/lib/utils";

interface CardDetailProps {
  card: Card | null;
  setName: string;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

export function CardDetail({ card, setName, onClose, onPrev, onNext }: CardDetailProps) {
  return (
    <Dialog open={!!card} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto p-3 sm:max-w-4xl sm:p-5"
      >
        <DialogClose
          render={
            <Button
              size="icon"
              aria-label="Fechar"
              className="absolute top-2 right-2 z-20 size-10 rounded-full bg-primary text-primary-foreground shadow-lg ring-2 ring-background/60 hover:bg-primary/90 sm:top-3 sm:right-3 sm:size-9 sm:bg-secondary sm:text-secondary-foreground sm:ring-0 sm:hover:bg-secondary/80"
            />
          }
        >
          <X className="size-5" />
        </DialogClose>
        {card && <DetailBody card={card} setName={setName} onPrev={onPrev} onNext={onNext} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function DetailBody({ card, setName, onPrev, onNext, onClose }: Omit<CardDetailProps, "card"> & { card: Card }) {
  const local = useLocalTranslations();
  const tr = resolveTranslation(card, local);
  const key = translationKey(card);
  const { qtyOf, add, setQty } = useCart();
  const qty = qtyOf(card.id);

  const overlayOk = canOverlay(card);
  const translated = tr.source !== "none";
  const [showPt, setShowPt] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const showingPt = showPt && translated && overlayOk && !!tr.text;

  useEffect(() => {
    setEditing(false);
  }, [card.id]);

  useEffect(() => {
    let alive = true;
    setPreview(null);
    setPreviewError(false);
    if (!showingPt) return;
    renderCardUrl(card, { translate: true, proxyMark: false })
      .then((u) => alive && setPreview(u))
      .catch((e) => {
        console.error(e);
        if (alive) setPreviewError(true);
      });
    return () => {
      alive = false;
    };
  }, [card, showingPt, tr.text]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editing || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === "ArrowLeft" && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === "ArrowRight" && onNext) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onPrev, onNext, editing]);

  // Gestos no mobile: arrastar para o lado troca de carta; arrastar para baixo (com o
  // modal no topo da rolagem) fecha a carta.
  const touchStart = useRef<{ x: number; y: number; atTop: boolean; pulling: boolean } | null>(null);
  const [pullDown, setPullDown] = useState(0);
  const CLOSE_DISTANCE = 110;
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const scroller = (e.currentTarget as HTMLElement).closest('[data-slot="dialog-content"]');
    touchStart.current = { x: t.clientX, y: t.clientY, atTop: !scroller || scroller.scrollTop <= 0, pulling: false };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const start = touchStart.current;
    if (!start?.atTop) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    start.pulling = dy > 0 && dy > Math.abs(dx) * 1.2;
    setPullDown(start.pulling ? dy : 0);
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const wasPulling = start.pulling;
    touchStart.current = null;
    setPullDown(0);
    if (wasPulling && dy >= CLOSE_DISTANCE) {
      onClose();
      return;
    }
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) onNext?.();
    else onPrev?.();
  };

  const toggleRow = (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-muted p-1">
            {[
              { pt: false, label: "Original" },
              { pt: true, label: "PT-BR" },
            ].map((o) => (
              <button
                key={o.label}
                disabled={o.pt && !(translated && overlayOk && tr.text)}
                onClick={() => setShowPt(o.pt)}
                className={cn(
                  "rounded-full px-4 py-1 text-sm transition-colors disabled:opacity-40",
                  showingPt === o.pt ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground"
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
          <Badge variant={translated ? "default" : "secondary"} className={cn(translated && "bg-emerald-600 text-white")}>
            {SOURCE_LABEL[tr.source]}
          </Badge>
        </div>
  );

  const addControl = (
    <>
              {qty === 0 ? (
                <Button className="h-10 px-5" onClick={() => add(card)}>
                  Adicionar à impressão
                </Button>
              ) : (
                <div className="flex h-10 items-center gap-2 rounded-lg bg-muted px-1">
                  <Button variant="ghost" size="icon" onClick={() => setQty(card, qty - 1)} aria-label="Diminuir">
                    <Minus />
                  </Button>
                  <span className="min-w-28 text-center text-sm font-semibold">{qty} na impressão</span>
                  <Button variant="ghost" size="icon" onClick={() => add(card)} aria-label="Aumentar">
                    <Plus />
                  </Button>
                </div>
              )}
    </>
  );

  return (
    <div
      className="grid gap-4 sm:grid-cols-[minmax(0,380px)_minmax(0,1fr)] sm:gap-6"
      style={{
        transform: pullDown ? `translateY(${pullDown}px)` : undefined,
        opacity: pullDown ? Math.max(0.35, 1 - pullDown / (CLOSE_DISTANCE * 3)) : undefined,
        transition: pullDown ? "none" : "transform 200ms ease, opacity 200ms ease",
      }}
    >
      <div
        className="relative mx-auto w-full max-w-[min(340px,calc(58dvh*674/940))] touch-pan-y select-none sm:max-w-none"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => {
          touchStart.current = null;
          setPullDown(0);
        }}
      >
        {showingPt ? (
          preview ? (
            <img src={preview} alt={`${key} (PT-BR)`} className="aspect-[674/940] w-full rounded-[4.5%]" />
          ) : (
            <div className="relative">
              <img
                src={directImageUrl(card, "large")}
                alt=""
                aria-hidden
                className="aspect-[674/940] w-full rounded-[4.5%] opacity-40 blur-[1px]"
              />
              <div
                role="status"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm font-medium"
              >
                {previewError ? (
                  <span className="rounded-lg bg-background/80 px-3 py-2">Não consegui gerar a prévia.</span>
                ) : (
                  <>
                    <Loader2 className="size-10 animate-spin text-primary drop-shadow" />
                    <span className="rounded-lg bg-background/80 px-3 py-1.5">Traduzindo a carta…</span>
                  </>
                )}
              </div>
            </div>
          )
        ) : (
          <img src={directImageUrl(card, "large")} alt={key} className="aspect-[674/940] w-full rounded-[4.5%]" />
        )}
        {onPrev && (
          <Button variant="secondary" size="icon" onClick={onPrev} aria-label="Anterior" className="absolute top-1/2 -left-1 size-9 -translate-y-1/2 rounded-full opacity-90 shadow-lg">
            <ChevronLeft />
          </Button>
        )}
        {onNext && (
          <Button variant="secondary" size="icon" onClick={onNext} aria-label="Próxima" className="absolute top-1/2 -right-1 size-9 -translate-y-1/2 rounded-full opacity-90 shadow-lg">
            <ChevronRight />
          </Button>
        )}
      </div>

      <div className="-mt-1 flex flex-col items-center gap-2 sm:hidden">
        {toggleRow}
        {!editing && <div className="flex justify-center">{addControl}</div>}
      </div>

      <div className="min-w-0 space-y-4">
        <div className="pr-8">
          <DialogTitle className="font-heading text-3xl font-bold tracking-wide">{card.name}</DialogTitle>
          {card.version && <p className="text-lg text-primary">{card.version}</p>}
          <DialogDescription className="mt-1">
            {setName} · #{card.number} · {card.rarity.replace("_", " ")}
            {card.illustrators.length > 0 && <> · Arte: {card.illustrators.join(", ")}</>}
          </DialogDescription>
        </div>

        <div className="hidden sm:block">{toggleRow}</div>
        {!overlayOk && (
          <p className="text-sm text-muted-foreground">
            Carta com moldura especial ({card.rarity}): é impressa no original. Para jogar em português, imprima a
            versão comum da mesma carta.
          </p>
        )}

        {!editing ? (
          <>
            {translated && tr.text && (
              <section className="space-y-1.5">
                <h3 className="text-xs font-semibold tracking-widest text-primary uppercase">Texto em português</h3>
                <CardText markup={tr.text} />
              </section>
            )}
            <Separator />
            <section className="space-y-1.5 text-muted-foreground">
              <h3 className="text-xs font-semibold tracking-widest text-primary/80 uppercase">Texto original</h3>
              {card.text ? <CardText markup={englishAsMarkup(card.text)} /> : <p className="italic">Sem habilidades.</p>}
              {card.flavor && <p className="whitespace-pre-line italic opacity-80">{card.flavor}</p>}
            </section>

            <div className="flex flex-wrap gap-2 pt-1">
              <div className="hidden sm:contents">{addControl}</div>
              {card.text && (
                <Button
                  variant="outline"
                  className="h-10"
                  onClick={() => {
                    setDraft(tr.text || englishAsMarkup(card.text));
                    setEditing(true);
                  }}
                >
                  {translated ? "Sugerir correção" : "Traduzir esta carta"}
                </Button>
              )}
              {tr.source === "local" && (
                <Button variant="ghost" className="h-10 text-destructive" onClick={() => setLocalTranslation(key, null)}>
                  Descartar minha edição
                </Button>
              )}
            </div>
          </>
        ) : (
          <section className="space-y-3">
            <p className="text-sm text-muted-foreground">
              <code>**NOME**</code> nome da habilidade, <code>__Evasive__</code> palavra-chave em negrito (não traduza),{" "}
              <code>{"{E}"}</code> exaurir, <code>{"{I}"}</code> tinta, <code>{"{S}"}</code> força,{" "}
              <code>{"{W}"}</code> vontade, <code>{"{L}"}</code> lore. Uma habilidade por linha. A edição fica salva só
              neste navegador; para valer para todo mundo, copie o JSON e mande para a organização.
            </p>
            <Textarea rows={7} value={draft} onChange={(e) => setDraft(e.target.value)} className="text-base" />
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  setLocalTranslation(key, { text: draft.trim() });
                  setEditing(false);
                  setShowPt(true);
                }}
              >
                Salvar
              </Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
