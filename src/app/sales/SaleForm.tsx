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
import { Trash2, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Sale, SaleItem, Product, LedgerAccount, Invoice, UnitOfMeasure } from '@/types';
import { defaultCompanyDetails } from '@/types'; 
import { getProductPriceForCustomer } from '@/lib/mockData'; // Removed mock imports, defaultCompanyDetails moved to @/types
import { format } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCollectionData } from 'react-firebase-hooks/firestore';
import { collection, doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';


interface SaleFormProps {
  sale?: Sale; 
  onSave: (sale: Sale, invoiceId: string) => void; // Modified to pass invoiceId back
}

const newEmptyItem = (): Omit<SaleItem, 'productName' | 'unitPrice' | 'totalPrice'> & { productId: string, availableStock?: number } => ({
  productId: '',
  quantity: 1,
  availableStock: undefined,
});

const paymentMethods: Sale['paymentMethod'][] = ['Cash', 'Card', 'Transfer', 'Online'];
const saleStatuses: Sale['status'][] = ['Pending', 'Completed', 'Cancelled'];

export default function SaleForm({ sale: existingSale, onSave }: SaleFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [ledgerAccountsData, ledgerLoading, ledgerError] = useCollectionData<LedgerAccount>(
    collection(db, "ledgerAccounts")
  );
  const [productsData, productsLoading, productsError] = useCollectionData<Product>(
    collection(db, "products")
  );


  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(existingSale?.customer.id);
  const [selectedCustomer, setSelectedCustomer] = useState<LedgerAccount | null>(null);
  
  const [saleDate, setSaleDate] = useState<Date | undefined>(existingSale ? new Date(existingSale.saleDate) : new Date());
  
  const [items, setItems] = useState<Array<Partial<SaleItem> & { productId: string; availableStock?: number }>>(
    existingSale?.items.map(item => {
      const product = productsData?.find(p => p.id === item.productId) as Product | undefined;
      return {...item, productId: item.productId, unitOfMeasure: item.unitOfMeasure, availableStock: product?.stock };
    }) || [newEmptyItem()]
  );
  
  const [paymentMethod, setPaymentMethod] = useState<Sale['paymentMethod'] | undefined>(existingSale?.paymentMethod || 'Cash');
  const [status, setStatus] = useState<Sale['status']>(existingSale?.status || 'Pending');
  const [notes, setNotes] = useState(existingSale?.notes || '');
  const [discountAmount, setDiscountAmount] = useState(existingSale?.discountAmount || 0);
  
  const TAX_RATE = 0.075; 

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (selectedCustomerId && ledgerAccountsData) {
      const customer = ledgerAccountsData.find(c => c.id === selectedCustomerId); // No need to cast if ledgerAccountsData is typed
      setSelectedCustomer(customer || null);
    } else {
      setSelectedCustomer(null);
    }
  }, [selectedCustomerId, ledgerAccountsData]);

  const handleCustomerChange = useCallback((customerId: string) => {
    setSelectedCustomerId(customerId);
    if (ledgerAccountsData && productsData) {
      const customer = ledgerAccountsData.find(c => c.id === customerId); // No need to cast
      if (customer) {
        setSelectedCustomer(customer);
        setItems(prevItems => prevItems.map(item => {
          if (item.productId) {
            const product = productsData.find(p => p.id === item.productId); // No need to cast
            if (product) {
              const unitPrice = getProductPriceForCustomer(product, customer.priceLevel);
              return { ...item, unitPrice, totalPrice: unitPrice * (item.quantity || 1), unitOfMeasure: product.unitOfMeasure, availableStock: product.stock };
            }
          }
          return item;
        }));
      }
    }
  }, [ledgerAccountsData, productsData]);
  
  const handleItemChange = (index: number, field: keyof SaleItem | 'productId' | 'availableStock', value: string | number) => {
    const updatedItems = [...items];
    const currentItem = { ...updatedItems[index] };

    if (field === 'productId' && productsData) {
      currentItem.productId = value as string;
      const product = productsData.find(p => p.id === currentItem.productId); // No need to cast
      if (product) {
        currentItem.productName = product.name;
        currentItem.unitOfMeasure = product.unitOfMeasure;
        currentItem.availableStock = product.stock;
        if (selectedCustomer) {
          currentItem.unitPrice = getProductPriceForCustomer(product, selectedCustomer.priceLevel);
        } else {
          currentItem.unitPrice = product.price; 
        }
      } else {
         currentItem.productName = '';
         currentItem.unitPrice = 0;
         currentItem.unitOfMeasure = undefined;
         currentItem.availableStock = undefined;
      }
    } else if (field === 'quantity') {
      currentItem.quantity = Number(value) || 0;
    }
    
    currentItem.totalPrice = (currentItem.unitPrice || 0) * (currentItem.quantity || 0);
    updatedItems[index] = currentItem;
    setItems(updatedItems);
  };

  const addItem = () => {
    setItems([...items, newEmptyItem()]);
  };

  const removeItem = (index: number) => {
    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems.length > 0 ? updatedItems : [newEmptyItem()]);
  };

  const subTotal = useMemo(() => items.reduce((sum, item) => sum + (item.totalPrice || 0), 0), [items]);
  const taxAmount = useMemo(() => subTotal * TAX_RATE, [subTotal, TAX_RATE]);
  const totalAmount = useMemo(() => subTotal - (discountAmount || 0) + taxAmount, [subTotal, discountAmount, taxAmount]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    if (!productsData || !ledgerAccountsData) { // Added check for ledgerAccountsData
        toast({ title: "Error", description: "Data not loaded yet. Please try again shortly.", variant: "destructive"});
        setIsLoading(false);
        return;
    }

    if (!selectedCustomer || !saleDate || !paymentMethod || !status || items.some(item => !item.productId || item.quantity === undefined || item.quantity <= 0)) {
      toast({
        title: "Missing Information",
        description: "Please select a customer, set date, payment method, status, and ensure all items have a product and quantity.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    for (const item of items) {
      if (!item.productId || !item.quantity) continue;
      const product = productsData.find(p => p.id === item.productId); // No need to cast
      if (!product) {
        toast({ title: "Product Not Found", description: `Product for item "${item.productName || item.productId}" could not be found.`, variant: "destructive"});
        setIsLoading(false);
        return;
      }
      if (product.stock < item.quantity) {
        toast({ title: "Insufficient Stock", description: `Not enough stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}. Sale cannot be completed.`, variant: "destructive"});
        setIsLoading(false);
        return;
      }
    }

    const finalItems: SaleItem[] = items.map(item => {
      const product = productsData.find(p => p.id === item.productId) as Product; // Assert product exists after checks
      const unitPrice = item.unitPrice || getProductPriceForCustomer(product, selectedCustomer.priceLevel);
      return {
        productId: item.productId!,
        productName: product.name,
        quantity: item.quantity!,
        unitPrice: unitPrice,
        totalPrice: unitPrice * item.quantity!,
        unitOfMeasure: product.unitOfMeasure,
      };
    });

    const saleId = existingSale?.id || `sale_${Date.now()}`;
    const newSale: Sale = {
      id: saleId,
      saleDate,
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        priceLevel: selectedCustomer.priceLevel,
      },
      items: finalItems,
      subTotal,
      discountAmount: discountAmount || 0,
      taxAmount,
      totalAmount,
      paymentMethod,
      status,
      notes,
      createdAt: existingSale?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    const invoiceId = `inv_${Date.now()}`;
    const invoiceStatus = newSale.status === 'Completed' ? 'Paid' : 'Draft';
    const newInvoice: Invoice = {
      id: invoiceId,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`, // Randomize to avoid clashes with mockData
      issueDate: newSale.saleDate,
      dueDate: new Date(newSale.saleDate.getTime() + 15 * 24 * 60 * 60 * 1000), 
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        email: selectedCustomer.phone || '', // Ensure email is string
        address: selectedCustomer.address || '', // Ensure address is string
        priceLevel: selectedCustomer.priceLevel,
      },
      items: newSale.items,
      subTotal: newSale.subTotal,
      discountAmount: newSale.discountAmount,
      taxAmount: newSale.taxAmount,
      totalAmount: newSale.totalAmount,
      status: invoiceStatus,
      notes: newSale.notes,
      companyDetails: defaultCompanyDetails,
      createdAt: new Date(),
      saleId: newSale.id,
    };

    try {
      const batch = writeBatch(db);
      const saleRef = doc(db, "sales", newSale.id);
      batch.set(saleRef, newSale);

      const invoiceRef = doc(db, "invoices", newInvoice.id);
      batch.set(invoiceRef, newInvoice);

      for (const saleItem of newSale.items) {
        const productRef = doc(db, "products", saleItem.productId);
        const product = productsData.find(p => p.id === saleItem.productId) as Product; // Assert product exists
        batch.update(productRef, { stock: product.stock - saleItem.quantity, updatedAt: new Date() });
      }
      
      await batch.commit();
      onSave(newSale, newInvoice.id); 

      toast({
        title: existingSale ? "Sale Updated" : "Sale Recorded & Invoice Created",
        description: `Sale "${newSale.id}" ${existingSale ? 'updated' : 'recorded'}. Invoice "${newInvoice.invoiceNumber}" created.`,
      });
      
      router.push(`/invoices/${newInvoice.id}`);

    } catch (error) {
      console.error("Error processing sale and invoice: ", error);
      toast({ title: "Error", description: "Failed to process sale and invoice.", variant: "destructive"});
    } finally {
      setIsLoading(false);
    }
  };

  if (ledgerLoading || productsLoading) {
    return <div className="flex items-center justify-center h-full"><p>Loading data...</p></div>;
  }
  if (ledgerError || productsError) {
    return <div className="flex flex-col items-center justify-center h-full"><p className="text-destructive">Error loading data: {ledgerError?.message || productsError?.message}</p><Button onClick={() => window.location.reload()}>Try Again</Button></div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Tabs defaultValue="details" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="details">Sale Details</TabsTrigger>
          <TabsTrigger value="items">Items</TabsTrigger>
          <TabsTrigger value="summary">Summary & Payment</TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle>{existingSale ? 'Edit Sale Details' : 'New Sale Details'}</CardTitle>
              <CardDescription>
                {existingSale ? `Editing details for sale ${existingSale.id}` : 'Customer, date, payment, status, and notes.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="customer">Customer (Ledger Account) <span className="text-destructive">*</span></Label>
                  <Select onValueChange={handleCustomerChange} value={selectedCustomerId} required>
                    <SelectTrigger id="customer">
                      <SelectValue placeholder="Select customer account" />
                    </SelectTrigger>
                    <SelectContent>
                      {ledgerAccountsData?.filter(acc => acc.accountType === 'Customer' || acc.accountType === 'Sales Rep' || acc.accountType === 'Premium Product' || acc.accountType === 'Standard Product').map(acc => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name} ({acc.accountCode}) - Price Level: {acc.priceLevel}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="saleDate">Sale Date <span className="text-destructive">*</span></Label>
                  <DatePickerComponent date={saleDate} setDate={setSaleDate} />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="paymentMethod">Payment Method <span className="text-destructive">*</span></Label>
                  <Select onValueChange={(value: Sale['paymentMethod']) => setPaymentMethod(value)} value={paymentMethod} required>
                    <SelectTrigger id="paymentMethod">
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map(method => (
                        <SelectItem key={method} value={method}>{method}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="status">Status <span className="text-destructive">*</span></Label>
                  <Select onValueChange={(value: Sale['status']) => setStatus(value)} value={status} required>
                    <SelectTrigger id="status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {saleStatuses.map(s => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" placeholder="Optional notes for the sale..." value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="items">
          <Card>
            <CardHeader>
              <CardTitle>Sale Items</CardTitle>
              <CardDescription>Add or edit products for this sale.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40%]">Product</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead className="text-right">Unit Price (NGN)</TableHead>
                    <TableHead className="text-right">Total (NGN)</TableHead>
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
                          disabled={!selectedCustomer}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                          <SelectContent>
                            {productsData?.map(p => (
                              <SelectItem key={p.id} value={p.id}>{p.name} ({p.unitOfMeasure}{p.unitOfMeasure === 'Litres' && p.litres ? ` - ${p.litres}L` : ''})</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {item.productId && item.availableStock !== undefined && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Available Stock: {item.availableStock}
                            </p>
                        )}
                        {!selectedCustomer && index === 0 && <p className="text-xs text-destructive mt-1">Select a customer first to enable product selection and pricing.</p>}
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          min="1"
                          disabled={!item.productId}
                        />
                      </TableCell>
                      <TableCell>{item.unitOfMeasure || 'N/A'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.unitPrice || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.totalPrice || 0)}</TableCell>
                      <TableCell>
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(index)} disabled={items.length === 1}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Button type="button" variant="outline" size="sm" onClick={addItem} className="mt-4">
                <PlusCircle className="mr-2 h-4 w-4" /> Add Item
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="summary">
           <Card>
            <CardHeader><CardTitle>Sale Summary</CardTitle>
            <CardDescription>Review the subtotal, discount, tax, and total amount.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <Label>Subtotal:</Label>
                <span>{formatCurrency(subTotal)}</span>
              </div>
              <div className="flex justify-between items-center">
                <Label htmlFor="discountAmount">Discount (NGN):</Label>
                <Input 
                  id="discountAmount"
                  type="number" 
                  value={discountAmount} 
                  onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)} 
                  className="w-32 text-right"
                  placeholder="0.00"
                  min="0"
                />
              </div>
              <div className="flex justify-between">
                <Label>Tax ({ (TAX_RATE * 100).toFixed(1) }%):</Label>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg border-t pt-2 mt-2">
                <Label>Total Amount:</Label>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex items-center justify-end gap-2 mt-8">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || !selectedCustomer || items.some(item => !item.productId)}>
          {isLoading ? (existingSale ? 'Updating...' : 'Recording...') : (existingSale ? 'Save Changes' : 'Record Sale & Create Invoice')}
        </Button>
      </div>
    </form>
  );
}

