import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
import { FlagBR, FlagUS } from "./Flags";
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
        className="max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto overscroll-contain p-3 sm:max-w-4xl sm:p-5"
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

  // Gestos no mobile: a carta acompanha o dedo. Para o lado troca de carta; para baixo
  // (com o modal no topo da rolagem) fecha. A direção é decidida no começo do gesto.
  type Drag = { x: number; y: number; atTop: boolean; mode: "none" | "x" | "y" };
  const touchStart = useRef<Drag | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [animating, setAnimating] = useState(true);
  const CLOSE_DISTANCE = 110;
  const SWIPE_DISTANCE = 60;
  const resetDrag = () => {
    touchStart.current = null;
    setAnimating(true);
    setOffset({ x: 0, y: 0 });
  };
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const scroller = (e.currentTarget as HTMLElement).closest('[data-slot="dialog-content"]');
    touchStart.current = { x: t.clientX, y: t.clientY, atTop: !scroller || scroller.scrollTop <= 0, mode: "none" };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const start = touchStart.current;
    if (!start) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (start.mode === "none") {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) && (onPrev || onNext)) start.mode = "x";
      else if (dy > 0 && start.atTop) start.mode = "y";
      else {
        touchStart.current = null; // rolagem normal
        return;
      }
      setAnimating(false);
    }
    if (start.mode === "x") {
      // Resistência quando não há carta naquela direção.
      const blocked = (dx > 0 && !onPrev) || (dx < 0 && !onNext);
      setOffset({ x: blocked ? dx / 4 : dx, y: 0 });
    } else {
      setOffset({ x: 0, y: Math.max(0, dy) });
    }
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    if (!start || start.mode === "none") {
      touchStart.current = null;
      return;
    }
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    touchStart.current = null;
    setAnimating(true);
    if (start.mode === "y") {
      if (dy >= CLOSE_DISTANCE) {
        setOffset({ x: 0, y: window.innerHeight });
        setTimeout(onClose, 160);
      } else setOffset({ x: 0, y: 0 });
      return;
    }
    const go = dx < 0 ? onNext : onPrev;
    if (Math.abs(dx) < SWIPE_DISTANCE || !go) {
      setOffset({ x: 0, y: 0 });
      return;
    }
    // Sai pelo lado, troca a carta e a nova entra pelo lado oposto.
    const w = window.innerWidth;
    setOffset({ x: dx < 0 ? -w : w, y: 0 });
    setTimeout(() => {
      go();
      setAnimating(false);
      setOffset({ x: dx < 0 ? w : -w, y: 0 });
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setAnimating(true);
          setOffset({ x: 0, y: 0 });
        })
      );
    }, 160);
  };
  const pullProgress = Math.min(1, offset.y / CLOSE_DISTANCE);

  const toggleRow = (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-border bg-background/60 p-1">
            {[
              { pt: false, label: "EN-US", Flag: FlagUS, active: "bg-blue-700 text-white shadow" },
              { pt: true, label: "PT-BR", Flag: FlagBR, active: "bg-emerald-600 text-white shadow" },
            ].map((o) => (
              <button
                key={o.label}
                disabled={o.pt && !(translated && overlayOk && tr.text)}
                onClick={() => setShowPt(o.pt)}
                aria-pressed={showingPt === o.pt}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm transition-colors disabled:opacity-40",
                  showingPt === o.pt ? cn(o.active, "font-semibold") : "text-muted-foreground hover:text-foreground"
                )}
              >
                <o.Flag className="h-3 w-[1.15rem] shrink-0 rounded-[2px] ring-1 ring-black/20" />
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
        transform: offset.y ? `translateY(${offset.y}px)` : undefined,
        opacity: offset.y ? Math.max(0.35, 1 - offset.y / (CLOSE_DISTANCE * 3)) : undefined,
        transition: animating ? "transform 160ms ease-out, opacity 160ms ease-out" : "none",
      }}
    >
      {offset.y > 0 &&
        createPortal(
          <div
            aria-hidden
            className="pointer-events-none fixed inset-x-0 bottom-8 z-[60] flex justify-center sm:hidden"
            style={{ opacity: Math.min(1, offset.y / 40) }}
          >
            <div
              className={cn(
                "flex size-16 items-center justify-center rounded-full border-2 border-red-500 text-red-500 shadow-xl transition-colors",
                pullProgress >= 1 ? "bg-red-600 text-white" : "bg-background/90"
              )}
              style={{ transform: `scale(${0.7 + pullProgress * 0.4})` }}
            >
              <X className="size-8" strokeWidth={3} />
            </div>
          </div>,
          document.body
        )}
      <div
        className="relative mx-auto w-full max-w-[min(340px,calc(58dvh*674/940))] touch-pan-y select-none sm:max-w-none"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={resetDrag}
        style={{
          transform: offset.x ? `translateX(${offset.x}px) rotate(${offset.x / 30}deg)` : undefined,
          transition: animating ? "transform 160ms ease-out" : "none",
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
