import { Minus, Plus } from "lucide-react";
import type { Card } from "@/types";
import { useCart } from "@/state/CartContext";
import { directImageUrl } from "@/lib/renderCard";
import type { TranslationSource } from "@/lib/translate";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CardTileProps {
  card: Card;
  setName: string;
  source: TranslationSource;
  onOpen: () => void;
}

export function CardTile({ card, setName, source, onOpen }: CardTileProps) {
  const { qtyOf, add, setQty } = useCart();
  const qty = qtyOf(card.id);
  const translated = source !== "none";

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-1.5 sm:p-2">
      <button
        onClick={onOpen}
        aria-label={`Ver ${card.name}`}
        className="group relative aspect-[674/940] overflow-hidden rounded-lg bg-muted"
      >
        <img
          src={directImageUrl(card, "small")}
          alt={card.name}
          loading="lazy"
          className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
        {qty > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-6 rounded-full bg-primary px-1.5 text-sm font-bold text-primary-foreground tabular-nums">
            {qty}
          </span>
        )}
        <span
          className={cn(
            "absolute right-1.5 bottom-1.5 rounded px-1.5 text-[0.65rem] font-bold",
            translated ? "bg-emerald-600 text-white" : "bg-black/60 text-white/80"
          )}
        >
          {translated ? "PT" : "EN"}
        </span>
      </button>
      <div className="min-w-0 px-0.5 leading-tight">
        <p className="truncate text-sm font-semibold" title={card.name}>
          {card.name}
        </p>
        <p className="truncate text-xs text-muted-foreground" title={card.version ?? ""}>
          {card.version ?? " "}
        </p>
        <p className="truncate text-[0.7rem] text-muted-foreground/80" title={setName}>
          {setName} · #{card.number}
        </p>
      </div>
      {qty === 0 ? (
        <Button className="h-9 w-full" onClick={() => add(card)}>
          Adicionar
        </Button>
      ) : (
        <div className="flex h-9 items-center justify-between gap-1">
          <Button variant="secondary" size="icon" className="size-9" onClick={() => setQty(card, qty - 1)} aria-label="Diminuir">
            <Minus />
          </Button>
          <span className="font-bold tabular-nums">{qty}</span>
          <Button variant="secondary" size="icon" className="size-9" onClick={() => add(card)} aria-label="Aumentar">
            <Plus />
          </Button>
        </div>
      )}
    </div>
  );
}
