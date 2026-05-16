import { useState } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import {
  useListDestinations,
  getListDestinationsQueryKey,
  useGetPublicPackages,
  getGetPublicPackagesQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Packages() {
  const [destinationId, setDestinationId] = useState<string>("all");
  const [nights, setNights] = useState<string>("7");

  const { data: destinations } = useListDestinations({
    query: { queryKey: getListDestinationsQueryKey() },
  });

  const parsedDestId = destinationId !== "all" ? parseInt(destinationId) : undefined;
  const parsedNights = parseInt(nights);

  const { data: packages, isLoading } = useGetPublicPackages(
    { destinationId: parsedDestId, nights: parsedNights },
    {
      query: {
        queryKey: getGetPublicPackagesQueryKey({ destinationId: parsedDestId, nights: parsedNights }),
      },
    }
  );

  const groupedByHotel = (packages || []).reduce((acc, pkg) => {
    if (!acc[pkg.hotelId]) {
      acc[pkg.hotelId] = [];
    }
    acc[pkg.hotelId].push(pkg);
    return acc;
  }, {} as Record<number, NonNullable<typeof packages>>);

  return (
    <PublicLayout>
      <div className="bg-primary/5 py-12 border-b">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl font-serif font-bold tracking-tight mb-4">Holiday Packages</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Complete packages including hotel, flights, and transport
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row gap-4 mb-8 bg-card p-4 rounded-xl border shadow-sm items-center justify-center">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Destination:</span>
            <Select value={destinationId} onValueChange={setDestinationId}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Destinations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Destinations</SelectItem>
                {destinations?.map((d) => (
                  <SelectItem key={d.id} value={d.id.toString()}>
                    {d.flag} {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Nights:</span>
            <Select value={nights} onValueChange={setNights}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 Nights</SelectItem>
                <SelectItem value="5">5 Nights</SelectItem>
                <SelectItem value="7">7 Nights</SelectItem>
                <SelectItem value="10">10 Nights</SelectItem>
                <SelectItem value="14">14 Nights</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !packages?.length ? (
          <div className="text-center py-20 text-muted-foreground">
            <p>No packages found for the selected criteria.</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {Object.values(groupedByHotel).map((hotelPackages) => {
              const firstPkg = hotelPackages[0];
              return (
                <Card key={firstPkg.hotelId} className="overflow-hidden">
                  <CardHeader className="bg-muted/50 border-b pb-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xl">{firstPkg.destinationFlag}</span>
                          <CardTitle className="text-xl font-serif">{firstPkg.hotelName}</CardTitle>
                          <div className="flex text-amber-500">
                            {Array.from({ length: firstPkg.stars }).map((_, i) => (
                              <Star key={i} className="h-4 w-4 fill-current" />
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>{firstPkg.destinationName}</span>
                          {firstPkg.area && (
                            <>
                              <span>•</span>
                              <span>{firstPkg.area}</span>
                            </>
                          )}
                          <span>•</span>
                          <Badge variant="outline" className="font-normal">
                            {firstPkg.mealBasis}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="divide-y">
                      {hotelPackages.map((pkg) => (
                        <div key={pkg.roomType} className="p-4 sm:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-muted/20 transition-colors">
                          <div>
                            <h4 className="font-bold text-lg mb-1">{pkg.roomType} Room</h4>
                            <div className="text-xs text-muted-foreground space-y-1">
                              <div>Package breakdown:</div>
                              <div>Hotel: {pkg.hotelCostJod.toFixed(3)} JOD</div>
                              <div>Flight: {pkg.ticketJod.toFixed(3)} JOD</div>
                              <div>Transport: {pkg.transportJod.toFixed(3)} JOD</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground mb-1">Total per person / {pkg.nights} nights</p>
                            <p className="text-2xl font-bold text-primary">{pkg.priceJod.toFixed(3)} JOD</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
