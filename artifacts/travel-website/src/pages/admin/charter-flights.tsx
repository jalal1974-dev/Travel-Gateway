import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useListDestinations,
  getListDestinationsQueryKey,
  useListCharterFlights,
  getListCharterFlightsQueryKey,
  useCreateCharterFlight,
  useUpdateCharterFlight,
  useDeleteCharterFlight,
  getGetPublicCharterFlightsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Plus, Edit2, Trash2 } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

const flightSchema = z.object({
  destinationId: z.coerce.number().min(1, "Destination is required"),
  airline: z.string().min(1, "Airline is required"),
  departure: z.string().min(1, "Departure is required"),
  arrival: z.string().min(1, "Arrival is required"),
  departureTime: z.string().min(1, "Departure time is required"),
  returnTime: z.string().min(1, "Return time is required"),
  durationNights: z.coerce.number().min(1),
  roundTripPriceJod: z.coerce.number().min(0),
  oneWayPriceJod: z.coerce.number().optional(),
  baggageKg: z.coerce.number().optional(),
  periodLabel: z.string().optional(),
  isActive: z.boolean().default(true),
});

type FlightFormValues = z.infer<typeof flightSchema>;

export default function AdminCharterFlights() {
  const queryClient = useQueryClient();
  const [filterDestinationId, setFilterDestinationId] = useState<string>("all");

  const { data: destinations } = useListDestinations({ query: { queryKey: getListDestinationsQueryKey() } });
  
  const parsedDestId = filterDestinationId !== "all" ? parseInt(filterDestinationId) : undefined;
  const { data: flights, isLoading } = useListCharterFlights(
    { destinationId: parsedDestId },
    { query: { queryKey: getListCharterFlightsQueryKey({ destinationId: parsedDestId }) } }
  );

  const createMutation = useCreateCharterFlight();
  const updateMutation = useUpdateCharterFlight();
  const deleteMutation = useDeleteCharterFlight();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<FlightFormValues>({
    resolver: zodResolver(flightSchema),
    defaultValues: {
      destinationId: 0,
      airline: "",
      departure: "Amman",
      arrival: "",
      departureTime: "",
      returnTime: "",
      durationNights: 7,
      roundTripPriceJod: 0,
      oneWayPriceJod: 0,
      baggageKg: 20,
      periodLabel: "",
      isActive: true,
    },
  });

  const openCreateDialog = () => {
    setEditingId(null);
    form.reset({
      destinationId: parsedDestId || (destinations?.[0]?.id || 0),
      airline: "",
      departure: "Amman",
      arrival: "",
      departureTime: "",
      returnTime: "",
      durationNights: 7,
      roundTripPriceJod: 0,
      oneWayPriceJod: undefined,
      baggageKg: 20,
      periodLabel: "",
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (flight: any) => {
    setEditingId(flight.id);
    form.reset({
      destinationId: flight.destinationId,
      airline: flight.airline,
      departure: flight.departure,
      arrival: flight.arrival,
      departureTime: flight.departureTime,
      returnTime: flight.returnTime,
      durationNights: flight.durationNights,
      roundTripPriceJod: flight.roundTripPriceJod,
      oneWayPriceJod: flight.oneWayPriceJod || undefined,
      baggageKg: flight.baggageKg || undefined,
      periodLabel: flight.periodLabel || "",
      isActive: flight.isActive,
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: FlightFormValues) => {
    if (editingId) {
      updateMutation.mutate(
        { id: editingId, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListCharterFlightsQueryKey({ destinationId: parsedDestId }) });
            queryClient.invalidateQueries({ queryKey: getGetPublicCharterFlightsQueryKey() });
            toast.success("Flight updated");
            setIsDialogOpen(false);
          },
          onError: () => toast.error("Failed to update flight"),
        }
      );
    } else {
      createMutation.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListCharterFlightsQueryKey({ destinationId: parsedDestId }) });
            queryClient.invalidateQueries({ queryKey: getGetPublicCharterFlightsQueryKey() });
            toast.success("Flight created");
            setIsDialogOpen(false);
          },
          onError: () => toast.error("Failed to create flight"),
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this flight?")) {
      deleteMutation.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListCharterFlightsQueryKey({ destinationId: parsedDestId }) });
            queryClient.invalidateQueries({ queryKey: getGetPublicCharterFlightsQueryKey() });
            toast.success("Flight deleted");
          },
          onError: () => toast.error("Failed to delete flight"),
        }
      );
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h1 className="text-3xl font-bold font-serif">Charter Flights</h1>
        <div className="flex gap-4 items-center">
          <Select value={filterDestinationId} onValueChange={setFilterDestinationId}>
            <SelectTrigger className="w-[200px]">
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
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Flight
          </Button>
        </div>
      </div>

      <DialogPrimitive.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-2xl translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg max-h-[90vh] overflow-y-auto">
            <div className="flex flex-col space-y-1.5 text-center sm:text-left mb-4">
              <DialogPrimitive.Title className="text-lg font-semibold leading-none tracking-tight">
                {editingId ? "Edit Flight" : "Add Flight"}
              </DialogPrimitive.Title>
            </div>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="airline" render={({ field }) => (
                    <FormItem><FormLabel>Airline</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="destinationId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Destination</FormLabel>
                      <Select value={field.value?.toString()} onValueChange={field.onChange}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger></FormControl>
                        <SelectContent>
                          {destinations?.map((d) => (
                            <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="departure" render={({ field }) => (
                    <FormItem><FormLabel>Departure City</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="arrival" render={({ field }) => (
                    <FormItem><FormLabel>Arrival City</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField control={form.control} name="departureTime" render={({ field }) => (
                    <FormItem><FormLabel>Dep. Time</FormLabel><FormControl><Input {...field} placeholder="e.g. 10:00 AM" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="returnTime" render={({ field }) => (
                    <FormItem><FormLabel>Ret. Time</FormLabel><FormControl><Input {...field} placeholder="e.g. 14:30 PM" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="durationNights" render={({ field }) => (
                    <FormItem><FormLabel>Nights</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField control={form.control} name="roundTripPriceJod" render={({ field }) => (
                    <FormItem><FormLabel>RT Price (JOD)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="oneWayPriceJod" render={({ field }) => (
                    <FormItem><FormLabel>OW Price (Optional)</FormLabel><FormControl><Input type="number" step="0.01" {...field} value={field.value || ""} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="baggageKg" render={({ field }) => (
                    <FormItem><FormLabel>Baggage (kg)</FormLabel><FormControl><Input type="number" {...field} value={field.value || ""} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="periodLabel" render={({ field }) => (
                    <FormItem><FormLabel>Period Label (Optional)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="isActive" render={({ field }) => (
                    <FormItem className="flex flex-col justify-center mt-2">
                      <FormLabel>Active</FormLabel>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )} />
                </div>
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                    {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save
                  </Button>
                </div>
              </form>
            </Form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Airline</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Details</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></TableCell>
                </TableRow>
              ) : !flights?.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No flights found.</TableCell>
                </TableRow>
              ) : (
                flights.map((flight) => {
                  const dest = destinations?.find(d => d.id === flight.destinationId);
                  return (
                    <TableRow key={flight.id}>
                      <TableCell className="font-medium">{flight.airline}</TableCell>
                      <TableCell>
                        <div className="flex flex-col text-sm">
                          <span className="font-medium">{dest?.flag} {dest?.name}</span>
                          <span className="text-muted-foreground">{flight.departure} → {flight.arrival}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs space-y-1">
                          <div>Out: {flight.departureTime}</div>
                          <div>In: {flight.returnTime}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs space-y-1">
                          <div>{flight.durationNights} Nights</div>
                          {flight.baggageKg && <div>{flight.baggageKg}kg Baggage</div>}
                          {flight.periodLabel && <div>{flight.periodLabel}</div>}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="text-xs space-y-1">
                          <div className="font-bold">RT: {flight.roundTripPriceJod} JOD</div>
                          {flight.oneWayPriceJod && <div className="text-muted-foreground">OW: {flight.oneWayPriceJod} JOD</div>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Switch checked={flight.isActive} disabled />
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(flight)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(flight.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
