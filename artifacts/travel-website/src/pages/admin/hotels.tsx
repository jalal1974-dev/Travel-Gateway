import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useListDestinations,
  getListDestinationsQueryKey,
  useListHotels,
  getListHotelsQueryKey,
  useCreateHotel,
  useUpdateHotel,
  useDeleteHotel,
  getGetPublicPackagesQueryKey,
  getGetPublicHotelsTransportQueryKey,
  getGetPublicDestinationsSummaryQueryKey,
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
import { Loader2, Plus, Edit2, Trash2, Star } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

const hotelSchema = z.object({
  destinationId: z.coerce.number().min(1, "Destination is required"),
  name: z.string().min(1, "Name is required"),
  area: z.string().optional(),
  stars: z.coerce.number().min(1).max(5),
  mealBasis: z.string().min(1, "Meal basis is required"),
  currency: z.string().min(1, "Currency is required"),
  sglPricePerNight: z.coerce.number().min(0),
  dblPricePerNight: z.coerce.number().min(0),
  tplPricePerNight: z.coerce.number().min(0),
  isActive: z.boolean().default(true),
  periodLabel: z.string().optional(),
});

type HotelFormValues = z.infer<typeof hotelSchema>;

export default function AdminHotels() {
  const queryClient = useQueryClient();
  const [filterDestinationId, setFilterDestinationId] = useState<string>("all");

  const { data: destinations } = useListDestinations({ query: { queryKey: getListDestinationsQueryKey() } });
  
  const parsedDestId = filterDestinationId !== "all" ? parseInt(filterDestinationId) : undefined;
  const { data: hotels, isLoading } = useListHotels(
    { destinationId: parsedDestId },
    { query: { queryKey: getListHotelsQueryKey({ destinationId: parsedDestId }) } }
  );

  const createMutation = useCreateHotel();
  const updateMutation = useUpdateHotel();
  const deleteMutation = useDeleteHotel();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<HotelFormValues>({
    resolver: zodResolver(hotelSchema),
    defaultValues: {
      destinationId: 0,
      name: "",
      area: "",
      stars: 3,
      mealBasis: "BB",
      currency: "USD",
      sglPricePerNight: 0,
      dblPricePerNight: 0,
      tplPricePerNight: 0,
      isActive: true,
      periodLabel: "",
    },
  });

  const openCreateDialog = () => {
    setEditingId(null);
    form.reset({
      destinationId: parsedDestId || (destinations?.[0]?.id || 0),
      name: "",
      area: "",
      stars: 3,
      mealBasis: "BB",
      currency: "USD",
      sglPricePerNight: 0,
      dblPricePerNight: 0,
      tplPricePerNight: 0,
      isActive: true,
      periodLabel: "",
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (hotel: any) => {
    setEditingId(hotel.id);
    form.reset({
      destinationId: hotel.destinationId,
      name: hotel.name,
      area: hotel.area || "",
      stars: hotel.stars,
      mealBasis: hotel.mealBasis,
      currency: hotel.currency,
      sglPricePerNight: hotel.sglPricePerNight,
      dblPricePerNight: hotel.dblPricePerNight,
      tplPricePerNight: hotel.tplPricePerNight,
      isActive: hotel.isActive,
      periodLabel: hotel.periodLabel || "",
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: HotelFormValues) => {
    if (editingId) {
      updateMutation.mutate(
        { id: editingId, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListHotelsQueryKey({ destinationId: parsedDestId }) });
            queryClient.invalidateQueries({ queryKey: getGetPublicPackagesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicHotelsTransportQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicDestinationsSummaryQueryKey() });
            toast.success("Hotel updated");
            setIsDialogOpen(false);
          },
          onError: () => toast.error("Failed to update hotel"),
        }
      );
    } else {
      createMutation.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListHotelsQueryKey({ destinationId: parsedDestId }) });
            queryClient.invalidateQueries({ queryKey: getGetPublicPackagesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicHotelsTransportQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicDestinationsSummaryQueryKey() });
            toast.success("Hotel created");
            setIsDialogOpen(false);
          },
          onError: () => toast.error("Failed to create hotel"),
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this hotel?")) {
      deleteMutation.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListHotelsQueryKey({ destinationId: parsedDestId }) });
            queryClient.invalidateQueries({ queryKey: getGetPublicPackagesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicHotelsTransportQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicDestinationsSummaryQueryKey() });
            toast.success("Hotel deleted");
          },
          onError: () => toast.error("Failed to delete hotel"),
        }
      );
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h1 className="text-3xl font-bold font-serif">Hotels</h1>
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
            Add Hotel
          </Button>
        </div>
      </div>

      <DialogPrimitive.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-2xl translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg max-h-[90vh] overflow-y-auto">
            <div className="flex flex-col space-y-1.5 text-center sm:text-left mb-4">
              <DialogPrimitive.Title className="text-lg font-semibold leading-none tracking-tight">
                {editingId ? "Edit Hotel" : "Add Hotel"}
              </DialogPrimitive.Title>
            </div>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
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
                  <FormField control={form.control} name="area" render={({ field }) => (
                    <FormItem><FormLabel>Area</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="stars" render={({ field }) => (
                    <FormItem><FormLabel>Stars</FormLabel><FormControl><Input type="number" min={1} max={5} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="mealBasis" render={({ field }) => (
                    <FormItem><FormLabel>Meal Basis</FormLabel><FormControl><Input {...field} placeholder="e.g. BB, HB, FB, AI" /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="currency" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="USD">USD</SelectItem>
                          <SelectItem value="EUR">EUR</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField control={form.control} name="sglPricePerNight" render={({ field }) => (
                    <FormItem><FormLabel>SGL / Night</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="dblPricePerNight" render={({ field }) => (
                    <FormItem><FormLabel>DBL / Night</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="tplPricePerNight" render={({ field }) => (
                    <FormItem><FormLabel>TPL / Night</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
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
                <TableHead>Hotel</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Area</TableHead>
                <TableHead>Basis</TableHead>
                <TableHead className="text-right">Rates/Night</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></TableCell>
                </TableRow>
              ) : !hotels?.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No hotels found.</TableCell>
                </TableRow>
              ) : (
                hotels.map((hotel) => {
                  const dest = destinations?.find(d => d.id === hotel.destinationId);
                  return (
                    <TableRow key={hotel.id}>
                      <TableCell>
                        <div className="font-medium">{hotel.name}</div>
                        <div className="flex text-amber-500 mt-1">
                          {Array.from({ length: hotel.stars }).map((_, i) => (
                            <Star key={i} className="h-3 w-3 fill-current" />
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <span>{dest?.flag}</span>
                          <span>{dest?.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{hotel.area || "-"}</TableCell>
                      <TableCell>{hotel.mealBasis}</TableCell>
                      <TableCell className="text-right">
                        <div className="text-xs space-y-1">
                          <div>SGL: {hotel.sglPricePerNight} {hotel.currency}</div>
                          <div>DBL: {hotel.dblPricePerNight} {hotel.currency}</div>
                          <div>TPL: {hotel.tplPricePerNight} {hotel.currency}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Switch checked={hotel.isActive} disabled />
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(hotel)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(hotel.id)}>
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
