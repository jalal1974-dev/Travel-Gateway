import { PublicLayout } from "@/components/layout/PublicLayout";
import { useGetPublicDestinationsSummary, getGetPublicDestinationsSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { data: destinations, isLoading } = useGetPublicDestinationsSummary({
    query: { queryKey: getGetPublicDestinationsSummaryQueryKey() }
  });

  return (
    <PublicLayout>
      <div className="relative overflow-hidden bg-primary text-primary-foreground py-24 sm:py-32">
        <div className="container mx-auto px-4 relative z-10 text-center">
          <h1 className="text-4xl sm:text-6xl font-serif font-bold tracking-tight mb-6">
            Discover Your Next Adventure
          </h1>
          <p className="text-lg sm:text-xl max-w-2xl mx-auto opacity-90 mb-10">
            Premium holiday packages from Jordan to the most beautiful destinations.
          </p>
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-serif font-bold text-center mb-12">Popular Destinations</h2>
        
        {isLoading ? (
          <div className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {destinations?.map((dest) => (
              <Card key={dest.id} className="overflow-hidden group hover:shadow-lg transition-all">
                <div className="aspect-[4/3] bg-muted relative">
                  <div className="absolute inset-0 flex items-center justify-center text-4xl">
                    {dest.flag}
                  </div>
                </div>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold font-serif">{dest.name}</h3>
                      <p className="text-sm text-muted-foreground">{dest.country}</p>
                    </div>
                    {dest.startingPackagePriceJod && (
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">From</p>
                        <p className="font-bold text-lg text-primary">{dest.startingPackagePriceJod.toFixed(3)} JOD</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 mt-4">
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                      {dest.hotelCount} Hotels
                    </span>
                    {dest.hasCharter && (
                      <span className="inline-flex items-center rounded-full bg-secondary/10 text-secondary border-transparent px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                        Charter Flights
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
