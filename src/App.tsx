import { useEffect, useMemo, useState } from "react";
import type { Card, Catalog } from "./types";
import { loadCatalog } from "./data/catalog";
import { CartProvider, useCart } from "./state/CartContext";
import { Header, type Route } from "./components/Header";
import { ALL, Filters, inFormat, type FilterState } from "./components/Filters";
import { CardTile } from "./components/CardTile";
import { CardDetail } from "./components/CardDetail";
import { CartSidebar } from "./components/CartSidebar";
import { AboutPage, AUTHOR_URL } from "./components/AboutPage";
import { resolveTranslation, useLocalTranslations, type TranslationSource } from "./lib/translate";
import { Button } from "@/components/ui/button";

const PAGE = 48;

function routeFromHash(): Route {
  return location.hash.startsWith("#/sobre") ? "sobre" : "cartas";
}

function normalize(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

interface Indexed {
  card: Card;
  haystack: string;
  source: TranslationSource;
}

function CardsPage({ catalog }: { catalog: Catalog }) {
  const local = useLocalTranslations();
  const [filters, setFilters] = useState<FilterState>({
    query: "",
    format: ALL,
    set: ALL,
    ink: ALL,
    type: ALL,
    onlyTranslated: false,
  });
  const [limit, setLimit] = useState(PAGE);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const setNames = useMemo(
    () => Object.fromEntries(catalog.sets.map((s) => [s.code, s.name])),
    [catalog]
  );

  // Ordem: coleção mais nova primeiro, depois pelo número da carta.
  const sorted = useMemo(() => {
    const order = new Map(catalog.sets.map((s, i) => [s.code, i]));
    return [...catalog.cards].sort(
      (a, b) =>
        (order.get(b.setCode) ?? 0) - (order.get(a.setCode) ?? 0) ||
        parseInt(a.number) - parseInt(b.number) ||
        a.number.localeCompare(b.number)
    );
  }, [catalog]);

  const indexed: Indexed[] = useMemo(
    () =>
      sorted.map((card) => {
        const tr = resolveTranslation(card, local);
        return {
          card,
          source: tr.source,
          haystack: normalize(
            [card.name, card.version, card.text, tr.text, `${card.setCode}-${card.number}`].join(" ")
          ),
        };
      }),
    [sorted, local]
  );

  const filtered = useMemo(() => {
    const terms = normalize(filters.query).split(/\s+/).filter(Boolean);
    return indexed.filter(({ card, haystack, source }) => {
      if (!inFormat(card.setCode, filters.format)) return false;
      if (filters.set !== ALL && card.setCode !== filters.set) return false;
      if (filters.ink !== ALL && card.ink !== filters.ink && !card.inks?.includes(filters.ink)) return false;
      if (filters.type !== ALL && !card.type.includes(filters.type)) return false;
      if (filters.onlyTranslated && source === "none") return false;
      return terms.every((t) => haystack.includes(t));
    });
  }, [indexed, filters]);

  useEffect(() => setLimit(PAGE), [filters]);

  const open = openIndex !== null ? filtered[openIndex] : null;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-3 py-5 sm:px-5 sm:py-8">
      <div className="space-y-1.5">
        <h1 className="font-heading text-3xl font-bold tracking-wide sm:text-4xl">Proxies de Lorcana em português</h1>
        <p className="max-w-2xl text-muted-foreground">
          Busque as cartas, adicione à lista de impressão e gere um PDF pronto para imprimir, com o texto das
          habilidades em português.
        </p>
      </div>
      <Filters value={filters} onChange={setFilters} sets={catalog.sets} resultCount={filtered.length} />
      <div className="grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {filtered.slice(0, limit).map(({ card, source }, i) => (
          <CardTile
            key={card.id}
            card={card}
            setName={setNames[card.setCode] ?? card.setCode}
            source={source}
            onOpen={() => setOpenIndex(i)}
          />
        ))}
      </div>
      {filtered.length === 0 && <p className="py-12 text-center text-muted-foreground">Nenhuma carta encontrada.</p>}
      {filtered.length > limit && (
        <div className="flex justify-center pt-2">
          <Button variant="secondary" className="h-11 px-6" onClick={() => setLimit((l) => l + PAGE)}>
            Mostrar mais ({filtered.length - limit} restantes)
          </Button>
        </div>
      )}
      <CardDetail
        card={open?.card ?? null}
        setName={open ? (setNames[open.card.setCode] ?? open.card.setCode) : ""}
        onClose={() => setOpenIndex(null)}
        onPrev={openIndex !== null && openIndex > 0 ? () => setOpenIndex(openIndex - 1) : undefined}
        onNext={
          openIndex !== null && openIndex < filtered.length - 1
            ? () => {
                setOpenIndex(openIndex + 1);
                if (openIndex + 1 >= limit) setLimit((l) => l + PAGE);
              }
            : undefined
        }
      />
    </main>
  );
}

function AppContent() {
  const [route, setRoute] = useState<Route>(routeFromHash);
  const [cartOpen, setCartOpen] = useState(false);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState(false);
  const { totalCopies } = useCart();

  useEffect(() => {
    const onHash = () => {
      setRoute(routeFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    loadCatalog().then(setCatalog, (e) => {
      console.error(e);
      setError(true);
    });
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header route={route} cartCount={totalCopies} onOpenCart={() => setCartOpen(true)} />
      {route === "sobre" ? (
        <AboutPage />
      ) : catalog ? (
        <CardsPage catalog={catalog} />
      ) : (
        <p className="flex-1 py-24 text-center text-muted-foreground">
          {error ? "Não foi possível carregar as cartas." : "Carregando cartas…"}
        </p>
      )}
      <footer className="border-t px-4 py-6 text-center text-xs text-muted-foreground">
        Projeto de fãs, sem fins lucrativos · Sem ligação com a Disney ou a Ravensburger ·{" "}
        <a href="#/sobre" className="text-primary underline-offset-4 hover:underline">
          Sobre nós
        </a>
        <br className="sm:hidden" />
        <span className="hidden sm:inline"> · </span>
        Criado por um jogador e programador ·{" "}
        <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">
          LinkedIn
        </a>
      </footer>
      <CartSidebar open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
}
