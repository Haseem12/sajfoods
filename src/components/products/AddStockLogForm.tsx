
"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DatePickerComponent } from "@/components/ui/date-picker";
import { useToast } from '@/hooks/use-toast';
import type { ProductStockAdjustmentLog, ProductStockAdjustmentType, UnitOfMeasure } from '@/types'; // Assuming ProductStockAdjustmentLog is defined
import { productStockAdjustmentTypes } from '@/types';
import { format } from 'date-fns';
import { RefreshCw } from 'lucide-react';

interface AddStockLogFormProps {
  productId: string;
  productName: string;
  currentStock: number;
  unitOfMeasure: string; // Keep as string for display from query param
}

export default function AddStockLogForm({ productId, productName, currentStock, unitOfMeasure }: AddStockLogFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [logNumber, setLogNumber] = useState(
    `STKADD-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 90000) + 10000).padStart(5, '0')}`
  );
  const [quantityAdjusted, setQuantityAdjusted] = useState<number>(0);
  const [adjustmentDate, setAdjustmentDate] = useState<Date | undefined>(new Date());
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // Adjustment type is fixed to 'ADDITION' for this form
  const adjustmentType: ProductStockAdjustmentType = 'ADDITION';


  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    if (quantityAdjusted <= 0) {
      toast({ title: "Error", description: "Quantity to add must be greater than zero.", variant: "destructive" });
      setIsLoading(false);
      return;
    }
    if (!adjustmentDate) {
      toast({ title: "Error", description: "Please select an adjustment date.", variant: "destructive" });
      setIsLoading(false);
      return;
    }

    const newStockLevel = currentStock + quantityAdjusted;

    const stockLogPayload: any = {
      logNumber,
      productId,
      productName, 
      quantityAdjusted: Number(quantityAdjusted), // Ensure it's a number
      adjustmentType,
      adjustmentDate: format(adjustmentDate, "yyyy-MM-dd HH:mm:ss"), // Format for PHP
      notes: notes || null,
      previousStock: Number(currentStock), // Ensure it's a number
      newStock: Number(newStockLevel),     // Ensure it's a number
      // recordedBy: 'current_user_id', // TODO: Implement user context if needed
      createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"), // Current time for creation
    };

    try {
      const response = await fetch('https://sajfoods.net/busa-api/database/save_product_stock_log.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stockLogPayload),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "Failed to read error from server.");
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }
      const result = await response.json();

      if (result.success) {
        toast({
          title: "Stock Added Successfully",
          description: `${quantityAdjusted} ${unitOfMeasure} of ${productName} added. New stock: ${newStockLevel}.`,
        });
        router.push('/products/stock-management/log'); // Redirect to the stock log page
      } else {
        throw new Error(result.message || "Failed to save stock adjustment log.");
      }
    } catch (error: any) {
      toast({ title: "Save Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="productNameDisplay">Product</Label>
          <Input id="productNameDisplay" value={productName} readOnly disabled className="bg-muted/50" />
        </div>
         <div>
          <Label htmlFor="logNumber">Log ID</Label>
          <Input id="logNumber" value={logNumber} onChange={e => setLogNumber(e.target.value)} />
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
         <div>
          <Label htmlFor="currentStockDisplay">Current Stock</Label>
          <Input id="currentStockDisplay" value={`${currentStock} ${unitOfMeasure}`} readOnly disabled className="bg-muted/50" />
        </div>
        <div>
          <Label htmlFor="quantityAdjusted">Quantity to Add <span className="text-destructive">*</span></Label>
          <Input
            id="quantityAdjusted"
            type="number"
            value={quantityAdjusted}
            onChange={e => setQuantityAdjusted(parseFloat(e.target.value) || 0)}
            min="0.01"
            step="any"
            required
            className="border-green-500 focus:ring-green-500"
          />
           <p className="mt-1 text-xs text-muted-foreground">Unit: {unitOfMeasure}</p>
        </div>
      </div>
       <div>
        <Label htmlFor="adjustmentDate">Adjustment Date <span className="text-destructive">*</span></Label>
        <DatePickerComponent date={adjustmentDate} setDate={setAdjustmentDate} />
      </div>
      <div>
        <Label htmlFor="notes">Reason / Notes (Optional)</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="e.g., Received new shipment, Production batch completion, Initial stock count"
        />
      </div>
      <div className="flex items-center justify-end gap-2 mt-6">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || quantityAdjusted <= 0 || !adjustmentDate}>
          {isLoading ? <><RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Recording...</> : 'Record Stock Addition'}
        </Button>
      </div>
    </form>
  );
}
