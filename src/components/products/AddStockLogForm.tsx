
"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DatePickerComponent } from "@/components/ui/date-picker";
import { useToast } from '@/hooks/use-toast';
import type { ProductStockAdjustmentLog, ProductStockAdjustmentType, UnitOfMeasure, Product as ProductType } from '@/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, PlusCircle, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';

interface StockAdditionItem {
  id: string; 
  productId: string | undefined;
  productName: string; 
  currentStock: number; 
  unitOfMeasure: string; 
  quantityToAdd: number;
}

const createNewStockAdditionItem = (): StockAdditionItem => ({
  id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
  productId: undefined,
  productName: 'N/A',
  currentStock: 0,
  unitOfMeasure: 'N/A',
  quantityToAdd: 0,
});

export default function AddStockLogForm() {
  const router = useRouter();
  const { toast } = useToast();

  const [availableProducts, setAvailableProducts] = useState<ProductType[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  const [batchLogNumber, setBatchLogNumber] = useState(
    `STKBTCH-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 90000) + 10000).padStart(5, '0')}`
  );
  const [items, setItems] = useState<StockAdditionItem[]>([createNewStockAdditionItem()]);
  const [adjustmentDate, setAdjustmentDate] = useState<Date | undefined>(new Date());
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const adjustmentType: ProductStockAdjustmentType = 'ADDITION';

  useEffect(() => {
    setIsLoadingProducts(true);
    fetch('https://sajfoods.net/busa-api/database/get_products.php')
      .then(async (res) => {
        const responseText = await res.text();
        if (!res.ok) {
          console.error("[AddStockLogForm] Products fetch failed: " + res.status + ". Response: " + responseText.substring(0, 200));
          throw new Error(`Products fetch failed: ${res.status}.`);
        }
        try {
          return JSON.parse(responseText);
        } catch (e) {
          console.error("[AddStockLogForm] Failed to parse products JSON. Response: " + responseText.substring(0, 200));
          throw new Error("Invalid JSON response from server for products.");
        }
      })
      .then((data: ProductType[] | { success?: boolean; data?: ProductType[]; message?: string }) => {
        let productsToSet: ProductType[] = [];
        if (Array.isArray(data)) {
          productsToSet = data;
        } else if (data && data.success && Array.isArray(data.data)) {
          productsToSet = data.data;
        } else {
          const errorMsg = (data && typeof data === 'object' && 'message' in data) ? (data as any).message : "Could not load products: Unexpected data format.";
          toast({ title: "Error", description: errorMsg, variant: "destructive" });
        }
        
        setAvailableProducts(
          productsToSet.map((p: any) => ({
            ...p,
            id: String(p.id || `fallback_id_${Math.random().toString(36).substring(2,9)}`), // Ensure ID is a string and exists
            stock: Number(p.stock || 0),
            name: String(p.name || 'Unnamed Product'),
            sku: String(p.sku || 'N/A'),
            unitOfMeasure: String(p.unitOfMeasure || 'PCS')
          }))
        );
      })
      .catch(error => {
        toast({ title: "Fetch Error", description: `Products: ${error.message}`, variant: "destructive" });
        setAvailableProducts([]);
      })
      .finally(() => setIsLoadingProducts(false));
  }, [toast]);

  const handleAddItemRow = () => {
    setItems([...items, createNewStockAdditionItem()]);
  };

  const handleRemoveItemRow = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleItemChange = (id: string, field: keyof StockAdditionItem, value: string | number) => {
    setItems(prevItems => prevItems.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        if (field === 'productId') {
          const selectedProduct = availableProducts.find(p => p.id === value);
          if (selectedProduct) {
            updatedItem.productName = selectedProduct.name;
            updatedItem.currentStock = selectedProduct.stock;
            updatedItem.unitOfMeasure = selectedProduct.unitOfMeasure;
            updatedItem.quantityToAdd = 0; 
          } else {
            updatedItem.productName = 'N/A';
            updatedItem.currentStock = 0;
            updatedItem.unitOfMeasure = 'N/A';
          }
        }
        if (field === 'quantityToAdd') {
            updatedItem.quantityToAdd = Number(value) || 0;
        }
        return updatedItem;
      }
      return item;
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const validItems = items.filter(item => item.productId && item.quantityToAdd > 0);

    if (validItems.length === 0) {
      toast({ title: "Error", description: "Please add at least one product with a quantity greater than zero.", variant: "destructive" });
      setIsLoading(false);
      return;
    }
    if (!adjustmentDate) {
      toast({ title: "Error", description: "Please select an adjustment date.", variant: "destructive" });
      setIsLoading(false);
      return;
    }

    const batchStockLogPayloads = validItems.map((item, index) => {
        return {
            logNumber: `${batchLogNumber}-ITEM-${index + 1}`, 
            productId: item.productId!,
            productName: item.productName,
            quantityAdjusted: Number(item.quantityToAdd),
            adjustmentType,
            adjustmentDate: format(adjustmentDate, "yyyy-MM-dd HH:mm:ss"),
            notes: `Batch: ${batchLogNumber}. ${notes || ''}`.trim(),
            previousStock: Number(item.currentStock),
            newStock: Number(item.currentStock) + Number(item.quantityToAdd),
            createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        };
    });
    
    const overallPayload = {
        batchLogNumber: batchLogNumber, 
        items: batchStockLogPayloads,
    };

    try {
      const response = await fetch('https://sajfoods.net/busa-api/database/save_product_stock_log_batch.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(overallPayload), 
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "Failed to read error from server.");
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }
      const result = await response.json();

      if (result.success) {
        toast({
          title: "Stock Added Successfully",
          description: `${validItems.length} product(s) had stock levels updated. Batch Ref: ${batchLogNumber}`,
        });
        router.push('/products/stock-management/log'); 
      } else {
        throw new Error(result.message || "Failed to save batch stock adjustment log.");
      }
    } catch (error: any) {
      toast({ title: "Save Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6 items-end">
        <div>
          <Label htmlFor="batchLogNumber">Batch Reference ID</Label>
          <Input id="batchLogNumber" value={batchLogNumber} onChange={e => setBatchLogNumber(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="adjustmentDate">Adjustment Date <span className="text-destructive">*</span></Label>
          <DatePickerComponent date={adjustmentDate} setDate={setAdjustmentDate} />
        </div>
      </div>
      
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[40%]">Product</TableHead>
            <TableHead>Current Stock</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead className="w-[20%]">Quantity to Add</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <Select
                  value={item.productId || ""}
                  onValueChange={(value) => handleItemChange(item.id, 'productId', value)}
                  disabled={isLoadingProducts}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingProducts ? "Loading..." : "Select product"} />
                  </SelectTrigger>
                  <SelectContent>
                    {availableProducts.map(p => (
                      <SelectItem key={p.id} value={p.id} disabled={items.some(i => i.productId === p.id && i.id !== item.id)}>
                        {p.name} ({p.sku})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell>
                <Input value={item.currentStock} readOnly disabled className="bg-muted/50"/>
              </TableCell>
              <TableCell>
                <Input value={item.unitOfMeasure} readOnly disabled className="bg-muted/50"/>
              </TableCell>
              <TableCell>
                <Input
                  type="number"
                  value={item.quantityToAdd}
                  onChange={(e) => handleItemChange(item.id, 'quantityToAdd', e.target.value)}
                  min="0"
                  step="any"
                  disabled={!item.productId}
                  className="border-green-500 focus:ring-green-500"
                />
              </TableCell>
              <TableCell>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveItemRow(item.id)}
                  disabled={items.length === 1 && !item.productId}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Button type="button" variant="outline" size="sm" onClick={handleAddItemRow} disabled={isLoadingProducts}>
        <PlusCircle className="mr-2 h-4 w-4" /> Add Another Product
      </Button>

      <div>
        <Label htmlFor="notes">Reason / Notes for Batch (Optional)</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="e.g., Weekly stock replenishment, Production batch XYZ completion"
        />
      </div>
      <div className="flex items-center justify-end gap-2 mt-6">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || isLoadingProducts || items.every(item => !item.productId || item.quantityToAdd <= 0) || !adjustmentDate}>
          {isLoading ? <><RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Recording Batch...</> : 'Record Batch Stock Addition'}
        </Button>
      </div>
    </form>
  );
}
