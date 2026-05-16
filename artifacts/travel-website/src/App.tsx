import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import Packages from "@/pages/packages";
import HotelsTransport from "@/pages/hotels-transport";
import CharterFlights from "@/pages/charter-flights";

import AdminLogin from "@/pages/admin/login";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminDestinations from "@/pages/admin/destinations";
import AdminHotels from "@/pages/admin/hotels";
import AdminPricing from "@/pages/admin/pricing";
import AdminCharterFlights from "@/pages/admin/charter-flights";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/packages" component={Packages} />
      <Route path="/hotels-transport" component={HotelsTransport} />
      <Route path="/charter-flights" component={CharterFlights} />
      
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/destinations" component={AdminDestinations} />
      <Route path="/admin/hotels" component={AdminHotels} />
      <Route path="/admin/pricing" component={AdminPricing} />
      <Route path="/admin/charter-flights" component={AdminCharterFlights} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
