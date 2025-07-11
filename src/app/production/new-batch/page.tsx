
"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePickerComponent } from '@/components/ui/date-picker';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, PlusCircle, ArrowLeft, Factory, MinusCircle, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { RawMaterial, Product as FinishedGood } from '@/types';

// Mock data for demonstration - in a real app, this would be fetched
const mockRawMaterials: (RawMaterial & { availableStock: number })[] = [
  { id: 'raw_1', name: 'Fresh Cow Milk', sku: 'RAWMLK001', unitOfMeasure: 'Litres', availableStock: 1000, category: 'Milk Inputs', costPrice: 450, stock: 1000, createdAt: new Date(), updatedAt: new Date() },
  { id: 'raw_2', name: 'Granulated Sugar', sku: 'SUG001BG', unitOfMeasure: 'KG', availableStock: 2500, category: 'Sweeteners', costPrice: 600, stock: 2500, createdAt: new Date(), updatedAt: new Date() },
  { id: 'raw_3', name: 'Yogurt Culture A', sku: 'CUL001A', unitOfMeasure: 'Grams', availableStock: 5000, category: 'Cultures', costPrice: 15, stock: 5000, createdAt: new Date(), updatedAt: new Date() },
];
const mockFinishedGoods: (FinishedGood & { currentStock: number })[] = [
  { id: 'prod_1', name: 'Classic Vanilla Yogurt', sku: 'VAN001', unitOfMeasure: 'PCS', currentStock: 150, productCategory: 'Greek Yogurt', price: 1700, stock: 150, createdAt: new Date(), updatedAt: new Date() },
  { id: 'prod_2', name: 'Strawberry Bliss Yogurt', sku: 'STR002', unitOfMeasure: 'PCS', currentStock: 200, productCategory: 'Fruit Yogurt', price: 2000, stock: 200, createdAt: new Date(), updatedAt: new Date() },
];


interface ConsumedItem {
  id: string;
  materialId: string;
  quantity: number;
}

interface ProducedItem {
  id: string;
  goodId: string;
  quantity: number;
  batchNumber?: string;
}

export default function NewProductionBatchPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [batchId, setBatchId] = useState(`PRODB-${Date.now().toString().slice(-6)}`);
  const [productionDate, setProductionDate] = useState<Date | undefined>(new Date());
  const [notes, setNotes] = useState('');
  
  const [consumedItems, setConsumedItems] = useState<ConsumedItem[]>([{ id: `c_${Date.now()}`, materialId: '', quantity: 0 }]);
  const [producedItems, setProducedItems] = useState<ProducedItem[]>([{ id: `p_${Date.now()}`, goodId: '', quantity: 0 }]);
  
  const [isLoading, setIsLoading] = useState(false);

  const addConsumedItem = () => setConsumedItems([...consumedItems, { id: `c_${Date.now()}`, materialId: '', quantity: 0 }]);
  const removeConsumedItem = (id: string) => setConsumedItems(consumedItems.filter(item => item.id !== id));
  const handleConsumedChange = (id: string, field: 'materialId' | 'quantity', value: string | number) => {
    setConsumedItems(consumedItems.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const addProducedItem = () => setProducedItems([...producedItems, { id: `p_${Date.now()}`, goodId: '', quantity: 0 }]);
  const removeProducedItem = (id: string) => setProducedItems(producedItems.filter(item => item.id !== id));
  const handleProducedChange = (id: string, field: 'goodId' | 'quantity' | 'batchNumber', value: string | number) => {
    setProducedItems(producedItems.map(item => item.id === id ? { ...item, [field]: value } : item));
  };


  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    // Basic validation
    if (!productionDate || consumedItems.some(i => !i.materialId || i.quantity <= 0) || producedItems.some(i => !i.goodId || i.quantity <= 0)) {
        toast({
            title: "Validation Error",
            description: "Please fill all fields, including production date, and ensure all quantities are greater than zero.",
            variant: "destructive"
        });
        setIsLoading(false);
        return;
    }

    // TODO: Connect to a real backend endpoint
    console.log("Submitting Production Batch:", {
        batchId,
        productionDate,
        consumedItems,
        producedItems,
        notes
    });

    // Simulate API call
    setTimeout(() => {
        toast({
            title: "Production Batch Recorded",
            description: `Batch ${batchId} has been successfully logged. Stock levels have been adjusted.`,
        });
        setIsLoading(false);
        router.push('/production'); // Redirect to production dashboard on success
    }, 1500);
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/production" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Production Dashboard</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Record New Production Batch
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Batch Details</CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="batchId">Production Batch ID</Label>
              <Input id="batchId" value={batchId} onChange={e => setBatchId(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="productionDate">Production Date</Label>
              <DatePickerComponent date={productionDate} setDate={setProductionDate} />
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6 items-start">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><MinusCircle className="text-destructive h-5 w-5"/> Raw Materials Consumed</CardTitle>
                    <CardDescription>Select the raw materials and quantities used in this batch. This will deduct from store inventory.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader><TableRow><TableHead>Material</TableHead><TableHead>Qty</TableHead><TableHead>Act</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {consumedItems.map((item, index) => {
                                const selectedMat = mockRawMaterials.find(m => m.id === item.materialId);
                                return (
                                <TableRow key={item.id}>
                                    <TableCell>
                                        <Select value={item.materialId} onValueChange={(val) => handleConsumedChange(item.id, 'materialId', val)}>
                                            <SelectTrigger><SelectValue placeholder="Select material..." /></SelectTrigger>
                                            <SelectContent>{mockRawMaterials.map(m => <SelectItem key={m.id} value={m.id}>{m.name} (Stock: {m.availableStock})</SelectItem>)}</SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell>
                                        <Input type="number" value={item.quantity} onChange={(e) => handleConsumedChange(item.id, 'quantity', parseFloat(e.target.value) || 0)} placeholder="Qty" className="w-24" />
                                        <span className="text-xs text-muted-foreground ml-1">{selectedMat?.unitOfMeasure || ''}</span>
                                    </TableCell>
                                    <TableCell><Button type="button" variant="ghost" size="icon" onClick={() => removeConsumedItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                                </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                    <Button type="button" variant="outline" size="sm" onClick={addConsumedItem} className="mt-4"><PlusCircle className="mr-2 h-4 w-4"/> Add Material</Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><PlusCircle className="text-green-600 h-5 w-5"/> Finished Goods Produced</CardTitle>
                    <CardDescription>Enter the finished goods and quantities produced. This will add to finished goods inventory.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Table>
                        <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Qty</TableHead><TableHead>Act</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {producedItems.map((item, index) => {
                                 const selectedGood = mockFinishedGoods.find(g => g.id === item.goodId);
                                return(
                                <TableRow key={item.id}>
                                    <TableCell>
                                        <Select value={item.goodId} onValueChange={(val) => handleProducedChange(item.id, 'goodId', val)}>
                                            <SelectTrigger><SelectValue placeholder="Select product..." /></SelectTrigger>
                                            <SelectContent>{mockFinishedGoods.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell>
                                        <Input type="number" value={item.quantity} onChange={(e) => handleProducedChange(item.id, 'quantity', parseInt(e.target.value) || 0)} placeholder="Qty" className="w-24" />
                                        <span className="text-xs text-muted-foreground ml-1">{selectedGood?.unitOfMeasure || ''}</span>
                                    </TableCell>
                                    <TableCell><Button type="button" variant="ghost" size="icon" onClick={() => removeProducedItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                                </TableRow>
                            )})}
                        </TableBody>
                    </Table>
                    <Button type="button" variant="outline" size="sm" onClick={addProducedItem} className="mt-4"><PlusCircle className="mr-2 h-4 w-4"/> Add Product</Button>
                </CardContent>
            </Card>
        </div>

        <Card>
            <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
            <CardContent><Textarea placeholder="Add any notes about this production batch..." value={notes} onChange={e => setNotes(e.target.value)}/></CardContent>
        </Card>

        <CardFooter className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>Cancel</Button>
            <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Saving Batch...' : 'Complete and Save Batch'}
            </Button>
        </CardFooter>
      </form>
    </div>
  );
}
