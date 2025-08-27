
"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DatePickerComponent } from '@/components/ui/date-picker';
import { ArrowLeft, RefreshCw, Thermometer, Droplets } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';


export default function RecordMilkDeliveryPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [deliveryId, setDeliveryId] = useState(`DEL-${Date.now().toString().slice(-6)}`);
  const [deliveryDate, setDeliveryDate] = useState<Date | undefined>(new Date());
  const [quantityLtrs, setQuantityLtrs] = useState<number | undefined>();
  const [temperature, setTemperature] = useState<number | undefined>();
  const [fatPercentage, setFatPercentage] = useState<number | undefined>();
  const [notes, setNotes] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    if (!deliveryDate || !quantityLtrs || quantityLtrs <= 0) {
        toast({
            title: "Validation Error",
            description: "Please fill all required fields: Date and a positive Quantity.",
            variant: "destructive"
        });
        setIsLoading(false);
        return;
    }

    const payload = {
        deliveryId,
        deliveryDate: format(deliveryDate, "yyyy-MM-dd"),
        quantityLtrs,
        temperature,
        fatPercentage,
        notes,
    };

    try {
        const response = await fetch('https://sajfoods.net/busa-api/database/save_milk_collection.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server error: ${response.status} - ${errorText}`);
        }

        const result = await response.json();

        if (result.success) {
            toast({
                title: "Milk Collection Logged",
                description: `${quantityLtrs} litres of milk have been added to the tank.`,
            });
            router.push('/milk-collection'); 
        } else {
            throw new Error(result.message || "Failed to record collection. Please try again.");
        }

    } catch (error: any) {
        toast({ title: "Submission Failed", description: error.message, variant: "destructive" });
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/milk-collection" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Milk Collection</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Record Milk Collection
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Collection Details</CardTitle>
            <CardDescription>Log a new batch of milk collected. This will be added directly to the main tank stock.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="deliveryId">Collection ID</Label>
                <Input id="deliveryId" value={deliveryId} onChange={e => setDeliveryId(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="deliveryDate">Collection Date <span className="text-destructive">*</span></Label>
                <DatePickerComponent date={deliveryDate} setDate={setDeliveryDate} />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                  <Label htmlFor="quantityLtrs">Quantity (Litres) <span className="text-destructive">*</span></Label>
                  <Input id="quantityLtrs" type="number" min="0.1" step="0.1" value={quantityLtrs || ''} onChange={e => setQuantityLtrs(parseFloat(e.target.value) || undefined)} required />
              </div>
            </div>
            
            <CardDescription>Optional Quality Metrics</CardDescription>
            <div className="grid md:grid-cols-2 gap-4 border p-4 rounded-md">
                <div className="relative">
                    <Label htmlFor="temperature">Temperature (°C)</Label>
                    <Thermometer className="absolute left-2.5 top-8 h-4 w-4 text-muted-foreground" />
                    <Input id="temperature" type="number" step="0.1" value={temperature || ''} onChange={e => setTemperature(parseFloat(e.target.value) || undefined)} className="pl-8"/>
                </div>
                 <div className="relative">
                    <Label htmlFor="fatPercentage">Fat Percentage (%)</Label>
                    <Droplets className="absolute left-2.5 top-8 h-4 w-4 text-muted-foreground" />
                    <Input id="fatPercentage" type="number" step="0.1" value={fatPercentage || ''} onChange={e => setFatPercentage(parseFloat(e.target.value) || undefined)} className="pl-8"/>
                </div>
            </div>

             <div>
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Input id="notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g., Collection point, time of arrival..." />
             </div>

          </CardContent>
          <CardFooter className="flex justify-end">
             <Button type="submit" disabled={isLoading}>
                {isLoading ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin"/> Saving...</> : 'Save Collection'}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
