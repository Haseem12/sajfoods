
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
  id: string; // Unique ID for the row in the form
  productId: string | undefined;
  productName: string; // Denormalized
  currentStock: number; // Denormalized
  unitOfMeasure: string; // Denormalized
  quantityToAdd: number;
}

const createNewStockAdditionItem = (): StockAdditionItem => ({
  id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`, // Simple unique ID for UI key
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
      .then(res => {
        if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          setAvailableProducts(data.data.map((p:any) => ({...p, stock: Number(p.stock || 0)})));
        } else {
          setAvailableProducts([]);
          toast({ title: "Error", description: data.message || "Could not load products.", variant: "destructive" });
        }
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
            updatedItem.quantityToAdd = 0; // Reset quantity when product changes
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
        const productDetails = availableProducts.find(p => p.id === item.productId);
        return {
            logNumber: `${batchLogNumber}-ITEM-${index + 1}`, // Unique log number per item in batch
            productId: item.productId!,
            productName: item.productName,
            quantityAdjusted: Number(item.quantityToAdd),
            adjustmentType,
            adjustmentDate: format(adjustmentDate, "yyyy-MM-dd HH:mm:ss"),
            notes: `Batch: ${batchLogNumber}. ${notes || ''}`.trim(),
            previousStock: Number(item.currentStock),
            newStock: Number(item.currentStock) + Number(item.quantityToAdd),
            // recordedBy: 'current_user_id', 
            createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        };
    });
    
    const overallPayload = {
        batchLogNumber: batchLogNumber, // For the main batch reference if your PHP expects it
        items: batchStockLogPayloads,
    };


    try {
      // The PHP endpoint should be updated to handle an array of log items
      // and process each one, ideally within a transaction.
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
  /*
  Conceptual PHP (save_product_stock_log_batch.php):
  <?php
  // ... (CORS, DB connection $conn)
  // $requestData = json_decode(file_get_contents("php://input"));
  // if (!isset($requestData->items) || !is_array($requestData->items) || empty($requestData->items)) {
  //   echo json_encode(["success" => false, "message" => "No items provided in the batch."]); exit;
  // }
  // $batchItems = $requestData->items;
  // $conn->begin_transaction();
  // $errors = [];
  // $successCount = 0;
  //
  // foreach ($batchItems as $item) {
  //   // Validate each $item: productId, quantityAdjusted, adjustmentDate, etc.
  //   // For each item:
  //   // 1. Check current stock of $item->productId
  //   // 2. INSERT into product_stock_adjustment_logs table (using $item->logNumber, etc.)
  //   // 3. UPDATE products table: stock = stock + $item->quantityAdjusted WHERE id = $item->productId
  //   // If any step fails for an item, add to $errors and consider how to handle (e.g., skip or rollback all)
  //   // For simplicity here, we'll assume each is an independent success/failure within the batch conceptually,
  //   // but a full transaction for the *whole batch* is better.
  //
  //   // Simplified example for one item (repeat in loop with proper error handling and transaction)
  //   $stmtLog = $conn->prepare("INSERT INTO product_stock_adjustment_logs (id, logNumber, productId, productName, quantityAdjusted, adjustmentType, adjustmentDate, notes, previousStock, newStock, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  //   $logId = "stklog_" . uniqid(); // Generate unique ID for log entry
  //   $stmtLog->bind_param("ssssdssdsss", $logId, $item->logNumber, $item->productId, $item->productName, $item->quantityAdjusted, $item->adjustmentType, $item->adjustmentDate, $item->notes, $item->previousStock, $item->newStock, $item->createdAt);
  //   if ($stmtLog->execute()) {
  //       $stmtStock = $conn->prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
  //       $stmtStock->bind_param("ds", $item->quantityAdjusted, $item->productId);
  //       if ($stmtStock->execute()) {
  //           $successCount++;
  //       } else { $errors[] = "Stock update failed for " . $item->productName . ": " . $stmtStock->error; }
  //       $stmtStock->close();
  //   } else { $errors[] = "Log creation failed for " . $item->productName . ": " . $stmtLog->error; }
  //   $stmtLog->close();
  // }
  //
  // if (empty($errors) && $successCount === count($batchItems)) {
  //   $conn->commit();
  //   echo json_encode(["success" => true, "message" => "Batch stock update successful."]);
  // } else {
  //   $conn->rollback();
  //   echo json_encode(["success" => false, "message" => "Batch stock update partially failed or fully failed. Errors: " . implode("; ", $errors)]);
  // }
  // $conn->close();
  ?>
  */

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
          {items.map((item, index) => (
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
                  disabled={items.length === 1}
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

