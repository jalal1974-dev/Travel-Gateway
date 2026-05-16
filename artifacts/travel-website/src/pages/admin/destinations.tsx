import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useListDestinations,
  getListDestinationsQueryKey,
  useCreateDestination,
  useUpdateDestination,
  useDeleteDestination,
  getGetPublicPackagesQueryKey,
  getGetPublicHotelsTransportQueryKey,
  getGetPublicDestinationsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Plus, Edit2, Trash2 } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

const destinationSchema = z.object({
  name: z.string().min(1, "Name is required"),
  nameAr: z.string().optional(),
  slug: z.string().min(1, "Slug is required"),
  flag: z.string().min(1, "Flag is required"),
  country: z.string().min(1, "Country is required"),
  sortOrder: z.coerce.number().optional(),
  isActive: z.boolean().default(true),
});

type DestinationFormValues = z.infer<typeof destinationSchema>;

export default function AdminDestinations() {
  const queryClient = useQueryClient();
  const { data: destinations, isLoading } = useListDestinations({ query: { queryKey: getListDestinationsQueryKey() } });
  
  const createMutation = useCreateDestination();
  const updateMutation = useUpdateDestination();
  const deleteMutation = useDeleteDestination();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<DestinationFormValues>({
    resolver: zodResolver(destinationSchema),
    defaultValues: {
      name: "",
      nameAr: "",
      slug: "",
      flag: "",
      country: "",
      sortOrder: 0,
      isActive: true,
    },
  });

  const openCreateDialog = () => {
    setEditingId(null);
    form.reset({
      name: "",
      nameAr: "",
      slug: "",
      flag: "",
      country: "",
      sortOrder: 0,
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (destination: any) => {
    setEditingId(destination.id);
    form.reset({
      name: destination.name,
      nameAr: destination.nameAr || "",
      slug: destination.slug,
      flag: destination.flag,
      country: destination.country,
      sortOrder: destination.sortOrder || 0,
      isActive: destination.isActive,
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: DestinationFormValues) => {
    if (editingId) {
      updateMutation.mutate(
        { id: editingId, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListDestinationsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicPackagesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicHotelsTransportQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicDestinationsSummaryQueryKey() });
            toast.success("Destination updated");
            setIsDialogOpen(false);
          },
          onError: () => toast.error("Failed to update destination"),
        }
      );
    } else {
      createMutation.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListDestinationsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicPackagesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicHotelsTransportQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicDestinationsSummaryQueryKey() });
            toast.success("Destination created");
            setIsDialogOpen(false);
          },
          onError: () => toast.error("Failed to create destination"),
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this destination?")) {
      deleteMutation.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListDestinationsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicPackagesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicHotelsTransportQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetPublicDestinationsSummaryQueryKey() });
            toast.success("Destination deleted");
          },
          onError: () => toast.error("Failed to delete destination"),
        }
      );
    }
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-serif">Destinations</h1>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Add Destination
        </Button>
      </div>

      <DialogPrimitive.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg">
            <div className="flex flex-col space-y-1.5 text-center sm:text-left mb-4">
              <DialogPrimitive.Title className="text-lg font-semibold leading-none tracking-tight">
                {editingId ? "Edit Destination" : "Add Destination"}
              </DialogPrimitive.Title>
            </div>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="nameAr" render={({ field }) => (
                    <FormItem><FormLabel>Name (Arabic)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="slug" render={({ field }) => (
                    <FormItem><FormLabel>Slug</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="country" render={({ field }) => (
                    <FormItem><FormLabel>Country</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField control={form.control} name="flag" render={({ field }) => (
                    <FormItem><FormLabel>Flag</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="sortOrder" render={({ field }) => (
                    <FormItem><FormLabel>Sort Order</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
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
                <TableHead>Flag</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Arabic Name</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></TableCell>
                </TableRow>
              ) : !destinations?.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No destinations found.</TableCell>
                </TableRow>
              ) : (
                destinations.map((dest) => (
                  <TableRow key={dest.id}>
                    <TableCell className="text-2xl">{dest.flag}</TableCell>
                    <TableCell className="font-medium">{dest.name}</TableCell>
                    <TableCell>{dest.nameAr}</TableCell>
                    <TableCell>{dest.country}</TableCell>
                    <TableCell>{dest.sortOrder}</TableCell>
                    <TableCell>
                      <Switch checked={dest.isActive} disabled />
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(dest)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(dest.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
