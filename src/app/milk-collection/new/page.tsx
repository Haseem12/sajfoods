
"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePickerComponent } from '@/components/ui/date-picker';
import { ArrowLeft, RefreshCw, Thermometer, Droplets } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { LedgerAccount } from '@/types';

// Mock data for suppliers
const mockSuppliers: Partial<LedgerAccount>[] = [
    { id: 'sup_1', name: 'Sunnydale Farms' },
    { id: 'sup_2', name: 'Green Pastures Co-op' },
    { id: 'sup_3', name: 'Cloverfield Dairy' },
    { id: 'col_1', name: 'Collection Point A' },
];

export default function RecordMilkDeliveryPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [deliveryId, setDeliveryId] = useState(`DEL-${Date.now().toString().slice(-6)}`);
  const [deliveryDate, setDeliveryDate] = useState<Date | undefined>(new Date());
  const [supplierId, setSupplierId] = useState<string | undefined>();
  const [quantityLtrs, setQuantityLtrs] = useState<number>(0);
  const [temperature, setTemperature] = useState<number | undefined>();
  const [fatPercentage, setFatPercentage] = useState<number | undefined>();
  
  const [isLoading, setIsLoading] = useState(false);

  // In a real app, you'd fetch suppliers from the Ledger Accounts
  // For now, we'll use mock data.

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    if (!deliveryDate || !supplierId || quantityLtrs <= 0) {
        toast({
            title: "Validation Error",
            description: "Please fill all required fields: Date, Supplier, and Quantity.",
            variant: "destructive"
        });
        setIsLoading(false);
        return;
    }

    // TODO: Connect to a real backend endpoint to save the delivery
    console.log("Submitting Milk Delivery:", {
        deliveryId,
        deliveryDate,
        supplierId,
        quantityLtrs,
        temperature,
        fatPercentage,
        status: 'Pending Quality Check' // Default status
    });

    // Simulate API call
    setTimeout(() => {
        toast({
            title: "Milk Delivery Recorded",
            description: `Delivery ${deliveryId} is now pending quality check.`,
        });
        setIsLoading(false);
        router.push('/milk-collection'); 
    }, 1500);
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
          Record New Milk Delivery
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Delivery Details</CardTitle>
            <CardDescription>Log a new batch of milk received from a supplier or collection point.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="deliveryId">Delivery ID</Label>
                <Input id="deliveryId" value={deliveryId} onChange={e => setDeliveryId(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="deliveryDate">Delivery Date <span className="text-destructive">*</span></Label>
                <DatePickerComponent date={deliveryDate} setDate={setDeliveryDate} />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
               <div>
                  <Label htmlFor="supplierId">Supplier / Collection Point <span className="text-destructive">*</span></Label>
                  <Select value={supplierId} onValueChange={setSupplierId} required>
                    <SelectTrigger><SelectValue placeholder="Select a source..."/></SelectTrigger>
                    <SelectContent>
                        {mockSuppliers.map(sup => <SelectItem key={sup.id} value={sup.id!}>{sup.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
               </div>
                <div>
                    <Label htmlFor="quantityLtrs">Quantity (Litres) <span className="text-destructive">*</span></Label>
                    <Input id="quantityLtrs" type="number" min="0.1" step="0.1" value={quantityLtrs} onChange={e => setQuantityLtrs(parseFloat(e.target.value) || 0)} required />
                </div>
            </div>
            
            <CardDescription>Optional Quality Metrics</CardDescription>
            <div className="grid md:grid-cols-2 gap-4 border p-4 rounded-md">
                <div className="relative">
                    <Label htmlFor="temperature">Temperature (°C)</Label>
                    <Thermometer className="absolute left-2.5 top-8 h-4 w-4 text-muted-foreground" />
                    <Input id="temperature" type="number" step="0.1" value={temperature || ''} onChange={e => setTemperature(parseFloat(e.target.value))} className="pl-8"/>
                </div>
                 <div className="relative">
                    <Label htmlFor="fatPercentage">Fat Percentage (%)</Label>
                    <Droplets className="absolute left-2.5 top-8 h-4 w-4 text-muted-foreground" />
                    <Input id="fatPercentage" type="number" step="0.1" value={fatPercentage || ''} onChange={e => setFatPercentage(parseFloat(e.target.value))} className="pl-8"/>
                </div>
            </div>

          </CardContent>
          <CardFooter className="flex justify-end">
             <Button type="submit" disabled={isLoading}>
                {isLoading ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin"/> Saving...</> : 'Save and Send to QA'}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
