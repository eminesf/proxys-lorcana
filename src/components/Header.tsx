import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type Route = "cartas" | "sobre";

interface HeaderProps {
  route: Route;
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({ route, cartCount, onOpenCart }: HeaderProps) {
  const link = (to: Route, href: string, label: string) => (
    <a
      href={href}
      className={cn(
        "rounded-full px-3 py-1.5 text-sm transition-colors",
        route === to ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {label}
    </a>
  );
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-5">
        <a href="#/" className="flex shrink-0 items-center gap-1.5 font-heading text-xl font-bold tracking-wide whitespace-nowrap sm:text-2xl">
          <span className="text-primary">◆</span>
          <span>
            <span className="hidden min-[440px]:inline">Proxy </span>Lorcana <span className="text-primary">POA</span>
          </span>
        </a>
        <nav className="ml-auto flex items-center gap-1 sm:ml-4 sm:mr-auto">
          {link("cartas", "#/", "Cartas")}
          {link("sobre", "#/sobre", "Sobre")}
        </nav>
        <Button onClick={onOpenCart} className="relative h-9 gap-2 rounded-full px-3 sm:px-4" aria-label="Abrir lista de impressão">
          <Printer className="size-4" />
          <span className="hidden sm:inline">Impressão</span>
          {cartCount > 0 && (
            <Badge variant="secondary" className="h-5 min-w-5 rounded-full px-1.5 tabular-nums">
              {cartCount}
            </Badge>
          )}
        </Button>
      </div>
    </header>
  );
}
