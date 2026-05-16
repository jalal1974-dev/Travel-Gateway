import { Link, useLocation } from "wouter";
import { useAdminGetMe, getAdminGetMeQueryKey } from "@workspace/api-client-react";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const { data: adminSession, isLoading, error } = useAdminGetMe({
    query: {
      queryKey: getAdminGetMeQueryKey(),
      retry: false
    }
  });

  useEffect(() => {
    if (error || (adminSession && !adminSession.authenticated)) {
      setLocation("/admin/login");
    }
  }, [adminSession, error, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!adminSession?.authenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex bg-muted/40">
      <aside className="w-64 border-r bg-background hidden md:block">
        <div className="h-16 flex items-center px-6 border-b">
          <span className="font-serif font-bold text-lg">Admin Panel</span>
        </div>
        <nav className="p-4 space-y-2">
          <Link href="/admin" className="block px-4 py-2 rounded-md hover:bg-accent text-sm font-medium">
            Dashboard
          </Link>
          <Link href="/admin/destinations" className="block px-4 py-2 rounded-md hover:bg-accent text-sm font-medium">
            Destinations
          </Link>
          <Link href="/admin/hotels" className="block px-4 py-2 rounded-md hover:bg-accent text-sm font-medium">
            Hotels
          </Link>
          <Link href="/admin/pricing" className="block px-4 py-2 rounded-md hover:bg-accent text-sm font-medium">
            Pricing Settings
          </Link>
          <Link href="/admin/charter-flights" className="block px-4 py-2 rounded-md hover:bg-accent text-sm font-medium">
            Charter Flights
          </Link>
        </nav>
      </aside>
      <main className="flex-1 flex flex-col">
        <header className="h-16 border-b bg-background flex items-center px-6 justify-end">
          <div className="text-sm font-medium">Hello, {adminSession.username}</div>
        </header>
        <div className="flex-1 p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
