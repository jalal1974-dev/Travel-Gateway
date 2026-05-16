import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useListDestinations,
  getListDestinationsQueryKey,
  useListPricingSettings,
  getListPricingSettingsQueryKey,
  useUpsertPricingSettings,
  getGetPublicPackagesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

const pricingSchema = z.object({
  defaultNights: z.coerce.number().min(1),
  ticketPriceJod: z.coerce.number().min(0),
  transportJod: z.coerce.number().min(0),
  profitJod: z.coerce.number().min(0),
  profitPct: z.coerce.number().min(0),
  exchangeRateUsdToJod: z.coerce.number().min(0.001),
  exchangeRateEurToJod: z.coerce.number().min(0.001),
});

type PricingFormValues = z.infer<typeof pricingSchema>;

function PricingCard({ destination, existingSettings }: { destination: any, existingSettings: any }) {
  const queryClient = useQueryClient();
  const upsertMutation = useUpsertPricingSettings();

  const form = useForm<PricingFormValues>({
    resolver: zodResolver(pricingSchema),
    defaultValues: {
      defaultNights: existingSettings?.defaultNights || 7,
      ticketPriceJod: existingSettings?.ticketPriceJod || 0,
      transportJod: existingSettings?.transportJod || 0,
      profitJod: existingSettings?.profitJod || 0,
      profitPct: existingSettings?.profitPct || 10,
      exchangeRateUsdToJod: existingSettings?.exchangeRateUsdToJod || 0.709,
      exchangeRateEurToJod: existingSettings?.exchangeRateEurToJod || 0.800,
    },
  });

  const onSubmit = (data: PricingFormValues) => {
    upsertMutation.mutate(
      { destinationId: destination.id, data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPricingSettingsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetPublicPackagesQueryKey() });
          toast.success(`Pricing settings for ${destination.name} saved`);
        },
        onError: () => toast.error(`Failed to save settings for ${destination.name}`),
      }
    );
  };

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <span>{destination.flag}</span>
          {destination.name}
        </CardTitle>
        <CardDescription>Configure pricing rules, margins, and exchange rates for this destination.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-4">
                <h4 className="font-medium border-b pb-2">Base Settings</h4>
                <FormField control={form.control} name="defaultNights" render={({ field }) => (
                  <FormItem><FormLabel>Default Nights</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="ticketPriceJod" render={({ field }) => (
                  <FormItem><FormLabel>Ticket Price (JOD)</FormLabel><FormControl><Input type="number" step="0.001" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="transportJod" render={({ field }) => (
                  <FormItem><FormLabel>Transport Price (JOD)</FormLabel><FormControl><Input type="number" step="0.001" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <div className="space-y-4">
                <h4 className="font-medium border-b pb-2">Margins</h4>
                <FormField control={form.control} name="profitJod" render={({ field }) => (
                  <FormItem><FormLabel>Fixed Profit (JOD)</FormLabel><FormControl><Input type="number" step="0.001" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="profitPct" render={({ field }) => (
                  <FormItem><FormLabel>Profit Percentage (%)</FormLabel><FormControl><Input type="number" step="0.1" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <div className="space-y-4">
                <h4 className="font-medium border-b pb-2">Exchange Rates</h4>
                <FormField control={form.control} name="exchangeRateUsdToJod" render={({ field }) => (
                  <FormItem><FormLabel>1 USD = ? JOD</FormLabel><FormControl><Input type="number" step="0.001" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="exchangeRateEurToJod" render={({ field }) => (
                  <FormItem><FormLabel>1 EUR = ? JOD</FormLabel><FormControl><Input type="number" step="0.001" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={upsertMutation.isPending}>
                {upsertMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Settings
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export default function AdminPricing() {
  const { data: destinations, isLoading: destLoading } = useListDestinations({ query: { queryKey: getListDestinationsQueryKey() } });
  const { data: allSettings, isLoading: settingsLoading } = useListPricingSettings({ query: { queryKey: getListPricingSettingsQueryKey() } });

  const isLoading = destLoading || settingsLoading;

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold font-serif">Pricing Settings</h1>
        <p className="text-muted-foreground mt-1">Manage global pricing variables per destination.</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : (
        <Accordion type="single" collapsible className="w-full" defaultValue={destinations?.[0]?.id.toString()}>
          {destinations?.map((dest) => {
            const destSettings = allSettings?.find(s => s.destinationId === dest.id);
            return (
              <AccordionItem key={dest.id} value={dest.id.toString()} className="border rounded-lg mb-4 bg-card px-4">
                <AccordionTrigger className="hover:no-underline font-serif text-lg py-4">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{dest.flag}</span>
                    {dest.name}
                    {destSettings ? (
                      <span className="ml-4 text-xs font-sans font-normal px-2 py-1 bg-primary/10 text-primary rounded-full">Configured</span>
                    ) : (
                      <span className="ml-4 text-xs font-sans font-normal px-2 py-1 bg-destructive/10 text-destructive rounded-full">Not Configured</span>
                    )}
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="pt-2 pb-4">
                    <PricingCard destination={dest} existingSettings={destSettings} />
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}
    </AdminLayout>
  );
}
