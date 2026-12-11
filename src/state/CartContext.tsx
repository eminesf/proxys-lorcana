import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Card, CartLine } from "../types";

const STORAGE_KEY = "proxy-lorcana-carrinho";

interface CartContextValue {
  lines: CartLine[];
  totalCopies: number;
  qtyOf: (cardId: string) => number;
  add: (card: Card, amount?: number) => void;
  setQty: (card: Card, qty: number) => void;
  remove: (cardId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitial(): Record<string, CartLine> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, CartLine>;
  } catch {
    return {};
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [byId, setById] = useState<Record<string, CartLine>>(loadInitial);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(byId));
  }, [byId]);

  const add = useCallback((card: Card, amount = 1) => {
    setById((prev) => ({
      ...prev,
      [card.id]: { card, qty: (prev[card.id]?.qty ?? 0) + amount },
    }));
  }, []);

  const remove = useCallback((cardId: string) => {
    setById((prev) => {
      const next = { ...prev };
      delete next[cardId];
      return next;
    });
  }, []);

  const setQty = useCallback((card: Card, qty: number) => {
    setById((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[card.id];
      else next[card.id] = { card, qty };
      return next;
    });
  }, []);

  const clear = useCallback(() => setById({}), []);

  // Object.values mantem a ordem de insercao (ids nao sao numericos).
  const lines = useMemo(() => Object.values(byId), [byId]);
  const totalCopies = useMemo(() => lines.reduce((s, l) => s + l.qty, 0), [lines]);
  const qtyOf = useCallback((id: string) => byId[id]?.qty ?? 0, [byId]);

  return (
    <CartContext.Provider value={{ lines, totalCopies, qtyOf, add, setQty, remove, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart deve ser usado dentro de CartProvider");
  return ctx;
}
