import { Link } from "wouter";

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-serif text-xl font-bold text-primary">
              Al Jude Travel
            </Link>
            <nav className="hidden md:flex gap-6">
              <Link href="/packages" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                Packages
              </Link>
              <Link href="/hotels-transport" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                Hotels & Transport
              </Link>
              <Link href="/charter-flights" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                Charter Flights
              </Link>
            </nav>
          </div>
        </div>
      </header>
      <main className="flex-1">
        {children}
      </main>
      <footer className="border-t py-6 md:py-0">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4 md:h-16">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Al Jude Travel. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
