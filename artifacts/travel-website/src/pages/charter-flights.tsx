import { PublicLayout } from "@/components/layout/PublicLayout";
import {
  useGetPublicCharterFlights,
  getGetPublicCharterFlightsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, PlaneTakeoff, PlaneLanding, Clock, Luggage } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function CharterFlights() {
  const { data: flights, isLoading } = useGetPublicCharterFlights({
    query: { queryKey: getGetPublicCharterFlightsQueryKey() },
  });

  const groupedByDestination = (flights || []).reduce((acc, flight) => {
    if (!acc[flight.destinationId]) {
      acc[flight.destinationId] = [];
    }
    acc[flight.destinationId].push(flight);
    return acc;
  }, {} as Record<number, NonNullable<typeof flights>>);

  return (
    <PublicLayout>
      <div className="bg-primary/5 py-12 border-b">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl font-serif font-bold tracking-tight mb-4">Charter Flights</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Direct flights to top holiday destinations
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !flights?.length ? (
          <div className="text-center py-20 text-muted-foreground">
            <p>No charter flights available at the moment.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.values(groupedByDestination).map((destFlights) => {
              const firstFlight = destFlights[0];
              return (
                <Card key={firstFlight.destinationId}>
                  <CardHeader className="bg-muted/30">
                    <CardTitle className="text-2xl font-serif flex items-center gap-3">
                      <span className="text-3xl">{firstFlight.destinationFlag}</span>
                      Flights to {firstFlight.destinationName}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Airline</TableHead>
                          <TableHead>Route</TableHead>
                          <TableHead>Schedule</TableHead>
                          <TableHead>Details</TableHead>
                          <TableHead className="text-right">Price (JOD)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {destFlights.map((flight) => (
                          <TableRow key={flight.id}>
                            <TableCell className="font-medium">{flight.airline}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2 text-sm">
                                <PlaneTakeoff className="h-4 w-4 text-muted-foreground" />
                                <span>{flight.departure}</span>
                                <span>→</span>
                                <span>{flight.arrival}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm space-y-1">
                                <div className="flex items-center gap-2">
                                  <Clock className="h-3 w-3 text-muted-foreground" />
                                  <span>Dep: {flight.departureTime}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <PlaneLanding className="h-3 w-3 text-muted-foreground" />
                                  <span>Ret: {flight.returnTime}</span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <Badge variant="secondary">{flight.durationNights} Nights</Badge>
                                {flight.periodLabel && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    {flight.periodLabel}
                                  </div>
                                )}
                                {flight.baggageKg && (
                                  <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                    <Luggage className="h-3 w-3" />
                                    {flight.baggageKg}kg included
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="space-y-1">
                                <div className="font-bold text-primary">
                                  {flight.roundTripPriceJod.toFixed(3)} <span className="text-xs font-normal">RT</span>
                                </div>
                                {flight.oneWayPriceJod != null && (
                                  <div className="text-sm text-muted-foreground">
                                    {flight.oneWayPriceJod.toFixed(3)} <span className="text-xs">OW</span>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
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
