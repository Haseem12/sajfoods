
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePickerComponent } from "@/components/ui/date-picker";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, PlusCircle, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { PurchaseOrder, PurchaseItem, RawMaterial, LedgerAccount, UnitOfMeasure } from '@/types';
import { purchaseOrderStatuses } from '@/types';
// Mock data imports removed

interface PurchaseOrderFormProps {
  purchaseOrder?: PurchaseOrder;
  // onSave prop removed
}

const newEmptyPurchaseItem = (): Omit<PurchaseItem, 'productName' | 'unitCost' | 'totalCost'> & { productId: string } => ({
  productId: '', 
  quantity: 1,
});

export default function PurchaseOrderForm({ purchaseOrder: existingPO }: PurchaseOrderFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [fetchedSuppliers, setFetchedSuppliers] = useState<LedgerAccount[]>([]);
  const [fetchedRawMaterials, setFetchedRawMaterials] = useState<RawMaterial[]>([]);
  const [isLoadingSuppliers, setIsLoadingSuppliers] = useState(true);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(true);

  const [poNumber, setPoNumber] = useState(existingPO?.poNumber || `PO-${new Date().getFullYear()}-${String(Math.floor(Math.random()*9000)+1000).padStart(4, '0')}`);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | undefined>(existingPO?.supplier.id);
  const [selectedSupplier, setSelectedSupplier] = useState<LedgerAccount | null>(null);
  
  const [orderDate, setOrderDate] = useState<Date | undefined>(existingPO ? new Date(existingPO.orderDate) : new Date());
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<Date | undefined>(
    existingPO?.expectedDeliveryDate ? new Date(existingPO.expectedDeliveryDate) : undefined
  );
  
  const [items, setItems] = useState<Array<Partial<PurchaseItem> & { productId: string }>>(
    existingPO?.items.map(item => ({ ...item, productId: item.productId, unitOfMeasure: item.unitOfMeasure as UnitOfMeasure | undefined })) || [newEmptyPurchaseItem()]
  );
  
  const [status, setStatus] = useState<PurchaseOrder['status']>(existingPO?.status || 'Draft');
  const [notes, setNotes] = useState(existingPO?.notes || '');
  const [shippingCost, setShippingCost] = useState(existingPO?.shippingCost || 0);
  const [otherCharges, setOtherCharges] = useState(existingPO?.otherCharges || 0);
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIsLoadingSuppliers(true);
    fetch('https://sajfoods.net/busa-api/database/getLedgerAccounts.php') // Assuming type filter can be added if needed
      .then(res => {
        if (!res.ok) throw new Error(`Failed to fetch suppliers: ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          setFetchedSuppliers(data.data.filter((acc: LedgerAccount) => acc.accountType === 'Supplier'));
        } else {
          toast({ title: "Error", description: "Could not load supplier accounts.", variant: "destructive" });
        }
      })
      .catch(error => toast({ title: "Fetch Error", description: `Suppliers: ${error.message}`, variant: "destructive" }))
      .finally(() => setIsLoadingSuppliers(false));

    setIsLoadingMaterials(true);
    fetch('https://sajfoods.net/busa-api/database/get_raw_materials.php')
      .then(res => {
        if (!res.ok) throw new Error(`Failed to fetch raw materials: ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          setFetchedRawMaterials(data.data);
        } else {
          toast({ title: "Error", description: data.message || "Could not load raw materials.", variant: "destructive" });
          setFetchedRawMaterials([]);
        }
      })
      .catch(error => {
        toast({ title: "Fetch Error", description: `Raw Materials: ${error.message}`, variant: "destructive" });
        setFetchedRawMaterials([]);
      })
      .finally(() => setIsLoadingMaterials(false));
  }, [toast]);

  useEffect(() => {
    if (selectedSupplierId) {
      const supplier = fetchedSuppliers.find(s => s.id === selectedSupplierId);
      setSelectedSupplier(supplier || null);
    } else {
      setSelectedSupplier(null);
    }
  }, [selectedSupplierId, fetchedSuppliers]);

  const handleItemChange = (index: number, field: keyof PurchaseItem | 'productId', value: string | number) => {
    const updatedItems = [...items];
    const currentItem = { ...updatedItems[index] };

    if (field === 'productId') {
      currentItem.productId = value as string; 
      const rawMaterial = fetchedRawMaterials.find(p => p.id === currentItem.productId); 
      if (rawMaterial) {
        currentItem.productName = rawMaterial.name;
        currentItem.unitCost = rawMaterial.costPrice || 0; 
        currentItem.unitOfMeasure = rawMaterial.unitOfMeasure;
      } else {
         currentItem.productName = '';
         currentItem.unitCost = 0;
         currentItem.unitOfMeasure = undefined;
      }
    } else if (field === 'quantity') {
      currentItem.quantity = Number(value) || 0;
    } else if (field === 'unitCost') {
      currentItem.unitCost = Number(value) || 0;
    }
    
    currentItem.totalCost = (currentItem.unitCost || 0) * (currentItem.quantity || 0);
    updatedItems[index] = currentItem;
    setItems(updatedItems);
  };

  const addItem = () => {
    setItems([...items, newEmptyPurchaseItem()]);
  };

  const removeItem = (index: number) => {
    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems.length > 0 ? updatedItems : [newEmptyPurchaseItem()]);
  };

  const subTotal = useMemo(() => items.reduce((sum, item) => sum + (item.totalCost || 0), 0), [items]);
  const totalCost = useMemo(() => subTotal + (Number(shippingCost) || 0) + (Number(otherCharges) || 0), [subTotal, shippingCost, otherCharges]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!selectedSupplier || !orderDate || !status || items.some(item => !item.productId || item.quantity === undefined || item.quantity <= 0)) {
      toast({
        title: "Missing Information",
        description: "Please select a supplier, set order date, status, and ensure all items have a material and quantity.",
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }

    const finalItems: PurchaseItem[] = items.map(item => {
      const rawMaterial = fetchedRawMaterials.find(p => p.id === item.productId); 
      if (!rawMaterial) throw new Error("Invalid raw material in items."); // Should not happen if UI is correct
      const unitCost = item.unitCost || rawMaterial.costPrice || 0;
      return {
        productId: item.productId!,
        productName: rawMaterial.name,
        quantity: item.quantity!,
        unitCost: unitCost,
        totalCost: unitCost * item.quantity!,
        unitOfMeasure: rawMaterial.unitOfMeasure as UnitOfMeasure,
      };
    });

    const poPayload: any = {
      id: existingPO?.id,
      poNumber,
      orderDate: orderDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
      expectedDeliveryDate: expectedDeliveryDate ? expectedDeliveryDate.toISOString().split('T')[0] : null,
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.name, // Denormalize for easier display later
      items: finalItems,
      subTotal,
      shippingCost: Number(shippingCost) || 0,
      otherCharges: Number(otherCharges) || 0,
      totalCost,
      status,
      notes,
      createdAt: existingPO?.createdAt ? (new Date(existingPO.createdAt as any)).toISOString() : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
     if (!existingPO?.id) { 
      delete poPayload.id; 
    }

    try {
      const response = await fetch('https://sajfoods.net/busa-api/database/save_purchase_order.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(poPayload),
      });
      if (!response.ok) {
        const errorText = await response.text().catch(() => "Failed to read error from server.");
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }
      const result = await response.json();

      if (result.success && result.id) {
        toast({
          title: existingPO ? "Purchase Order Updated" : "Purchase Order Created",
          description: `PO "${poPayload.poNumber}" processed.`,
        });
        router.push(`/purchases/${result.id}`); 
      } else {
        throw new Error(result.message || "Failed to save PO. No ID returned.");
      }
    } catch (error: any) {
      toast({ title: "Save Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };
  /*
  PHP SCRIPT: save_purchase_order.php
  <?php
  // ... (CORS headers, DB connection $conn) ...
  // $data = json_decode(file_get_contents("php://input"));
  // ... (input validation for orderDate, supplierId, items array etc.) ...

  // $conn->begin_transaction();
  // try {
  //   $poId = $data->id ?? "po_" . uniqid("", true);
  //   $isExistingPO = isset($data->id) && !empty($data->id);
  //   $currentTime = date("Y-m-d H:i:s");

  //   if ($isExistingPO) {
  //       $stmtPO = $conn->prepare("UPDATE purchase_orders SET poNumber=?, orderDate=?, expectedDeliveryDate=?, supplierId=?, supplierName=?, subTotal=?, shippingCost=?, otherCharges=?, totalCost=?, status=?, notes=?, updatedAt=? WHERE id=?");
  //       $stmtPO->bind_param("sssssddddssss", $data->poNumber, $data->orderDate, $data->expectedDeliveryDate, $data->supplierId, $data->supplierName, $data->subTotal, $data->shippingCost, $data->otherCharges, $data->totalCost, $data->status, $data->notes, ($data->updatedAt ?? $currentTime), $poId);
  //   } else {
  //       $stmtPO = $conn->prepare("INSERT INTO purchase_orders (id, poNumber, orderDate, expectedDeliveryDate, supplierId, supplierName, subTotal, shippingCost, otherCharges, totalCost, status, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  //       $stmtPO->bind_param("ssssssddddssss", $poId, $data->poNumber, $data->orderDate, $data->expectedDeliveryDate, $data->supplierId, $data->supplierName, $data->subTotal, $data->shippingCost, $data->otherCharges, $data->totalCost, $data->status, $data->notes, ($data->createdAt ?? $currentTime), ($data->updatedAt ?? $currentTime));
  //   }
  //   if (!$stmtPO->execute()) throw new Exception("PO save failed: " . $stmtPO->error);
  //   $stmtPO->close();

  //   // Handle items: Delete old items if updating, then insert new ones
  //   if ($isExistingPO) {
  //       $stmtDelItems = $conn->prepare("DELETE FROM purchase_items WHERE purchaseOrderId = ?");
  //       $stmtDelItems->bind_param("s", $poId);
  //       $stmtDelItems->execute();
  //       $stmtDelItems->close();
  //   }
  //   $stmtItem = $conn->prepare("INSERT INTO purchase_items (purchaseOrderId, productId, productName, quantity, unitCost, totalCost, unitOfMeasure) VALUES (?, ?, ?, ?, ?, ?, ?)");
  //   foreach ($data->items as $item) {
  //       $stmtItem->bind_param("sssddds", $poId, $item->productId, $item->productName, $item->quantity, $item->unitCost, $item->totalCost, $item->unitOfMeasure);
  //       if (!$stmtItem->execute()) throw new Exception("PO item save failed: " . $stmtItem->error);
  //   }
  //   $stmtItem->close();
  //
  //   $conn->commit();
  //   echo json_encode(["success" => true, "message" => "Purchase Order saved.", "id" => $poId]);
  // } catch (Exception $e) {
  //   $conn->rollback();
  //   error_log("Save PO Failed: " . $e->getMessage());
  //   echo json_encode(["success" => false, "message" => $e->getMessage()]);
  // }
  // $conn->close();
  ?>
  */

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>{existingPO ? 'Edit Purchase Order' : 'Create New Purchase Order'}</CardTitle>
          <CardDescription>
            {existingPO ? `Editing PO ${existingPO.poNumber}` : 'Fill in the details for the new purchase order.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <Label htmlFor="supplier">Supplier (Ledger Account) <span className="text-destructive">*</span></Label>
              <Select onValueChange={setSelectedSupplierId} value={selectedSupplierId} required disabled={isLoadingSuppliers}>
                <SelectTrigger id="supplier">
                  <SelectValue placeholder={isLoadingSuppliers ? "Loading suppliers..." : "Select supplier account"} />
                </SelectTrigger>
                <SelectContent>
                  {fetchedSuppliers.map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name} ({acc.accountCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="poNumber">PO Number</Label>
              <Input id="poNumber" value={poNumber} onChange={e => setPoNumber(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="status">Status <span className="text-destructive">*</span></Label>
              <Select onValueChange={(value: PurchaseOrder['status']) => setStatus(value)} value={status} required>
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {purchaseOrderStatuses.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
             <div>
              <Label htmlFor="orderDate">Order Date <span className="text-destructive">*</span></Label>
              <DatePickerComponent date={orderDate} setDate={setOrderDate} />
            </div>
            <div>
              <Label htmlFor="expectedDeliveryDate">Expected Delivery Date</Label>
              <DatePickerComponent date={expectedDeliveryDate} setDate={setExpectedDeliveryDate} placeholder="Optional delivery date"/>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Purchase Items (Raw Materials/Store Items)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[35%]">Item</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead className="text-right">Unit Cost (NGN)</TableHead>
                <TableHead className="text-right">Total Cost (NGN)</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Select
                      value={item.productId} 
                      onValueChange={(value) => handleItemChange(index, 'productId', value)}
                      disabled={isLoadingMaterials}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={isLoadingMaterials ? "Loading items..." : "Select item"} />
                      </SelectTrigger>
                      <SelectContent>
                        {fetchedRawMaterials.map(material => ( 
                          <SelectItem key={material.id} value={material.id}>
                            {material.name} ({material.unitOfMeasure}{material.unitOfMeasure === 'Litres' && material.litres ? ` - ${material.litres}L` : ''}) - Cost: {formatCurrency(material.costPrice || 0)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                      min="0.01"
                      step="any"
                      disabled={!item.productId}
                    />
                  </TableCell>
                  <TableCell>{item.unitOfMeasure || 'N/A'}</TableCell>
                   <TableCell>
                    <Input
                        type="number"
                        value={item.unitCost || 0}
                        onChange={(e) => handleItemChange(index, 'unitCost', e.target.value)}
                        min="0"
                        step="0.01"
                        className="text-right"
                        disabled={!item.productId}
                    />
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(item.totalCost || 0)}</TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)} disabled={items.length === 1 && !item.productId}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Button type="button" variant="outline" size="sm" onClick={addItem} className="mt-4" disabled={isLoadingMaterials}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Item
          </Button>
        </CardContent>
      </Card>
      
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent>
            <Textarea placeholder="Optional notes for the purchase order..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <Label>Subtotal:</Label>
              <span>{formatCurrency(subTotal)}</span>
            </div>
             <div className="flex justify-between items-center">
              <Label htmlFor="shippingCost">Shipping Cost (NGN):</Label>
              <Input 
                id="shippingCost"
                type="number" 
                value={shippingCost} 
                onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)} 
                className="w-32 text-right"
                placeholder="0.00"
                min="0"
              />
            </div>
            <div className="flex justify-between items-center">
              <Label htmlFor="otherCharges">Other Charges (NGN):</Label>
              <Input 
                id="otherCharges"
                type="number" 
                value={otherCharges} 
                onChange={(e) => setOtherCharges(parseFloat(e.target.value) || 0)} 
                className="w-32 text-right"
                placeholder="0.00"
                min="0"
              />
            </div>
            <div className="flex justify-between font-bold text-lg border-t pt-2 mt-2">
              <Label>Total Cost:</Label>
              <span>{formatCurrency(totalCost)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-end gap-2 mt-8">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || isLoadingSuppliers || isLoadingMaterials || !selectedSupplier || items.some(item => !item.productId)}>
          {isSubmitting ? (existingPO ? 'Updating...' : 'Creating...') : (existingPO ? 'Save Changes' : 'Create Purchase Order')}
        </Button>
      </div>
    </form>
  );
}

    