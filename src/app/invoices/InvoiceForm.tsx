
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker'; 
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Invoice, SaleItem, Product, LedgerAccount } from '@/types';
import { defaultCompanyDetails } from '@/types';
import { mockProducts, mockLedgerAccounts, getProductPriceForCustomer, mockInvoices } from '@/lib/mockData';
import { format } from 'date-fns';

interface InvoiceFormProps {
  invoice?: Invoice; // For editing existing invoice
  onSave: (invoice: Invoice) => void;
}

const newEmptyItem = (): Omit<SaleItem, 'productName' | 'unitPrice' | 'totalPrice'> & { productId: string } => ({
  productId: '',
  quantity: 1,
});


export default function InvoiceForm({ invoice: existingInvoice, onSave }: InvoiceFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [invoiceNumber, setInvoiceNumber] = useState(existingInvoice?.invoiceNumber || `INV-${new Date().getFullYear()}-${String(mockInvoices.length + 1).padStart(3, '0')}`);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(existingInvoice?.customer.id);
  const [selectedCustomer, setSelectedCustomer] = useState<LedgerAccount | null>(null);
  
  const [issueDate, setIssueDate] = useState<Date | undefined>(existingInvoice ? new Date(existingInvoice.issueDate) : new Date());
  const [dueDate, setDueDate] = useState<Date | undefined>(existingInvoice ? new Date(existingInvoice.dueDate) : new Date(new Date().setDate(new Date().getDate() + 15)));
  
  const [items, setItems] = useState<Array<Partial<SaleItem> & { productId: string }>>(existingInvoice?.items.map(item => ({...item, productId: item.productId})) || [newEmptyItem()]);
  
  const [notes, setNotes] = useState(existingInvoice?.notes || '');
  const [discountAmount, setDiscountAmount] = useState(existingInvoice?.discountAmount || 0);
  // Tax rate (e.g., 7.5% VAT) - can be made configurable
  const TAX_RATE = 0.075; 


  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (selectedCustomerId) {
      const customer = mockLedgerAccounts.find(c => c.id === selectedCustomerId);
      setSelectedCustomer(customer || null);
    } else {
      setSelectedCustomer(null);
    }
  }, [selectedCustomerId]);

  const handleCustomerChange = (customerId: string) => {
    setSelectedCustomerId(customerId);
    // When customer changes, re-evaluate item prices
    setItems(prevItems => prevItems.map(item => {
      if (item.productId) {
        const product = mockProducts.find(p => p.id === item.productId);
        const customer = mockLedgerAccounts.find(c => c.id === customerId);
        if (product && customer) {
          const unitPrice = getProductPriceForCustomer(product, customer.priceLevel);
          return { ...item, unitPrice, totalPrice: unitPrice * (item.quantity || 1) };
        }
      }
      return item;
    }));
  };
  
  const handleItemChange = (index: number, field: keyof SaleItem | 'productId', value: string | number) => {
    const updatedItems = [...items];
    const currentItem = { ...updatedItems[index] };

    if (field === 'productId') {
      currentItem.productId = value as string;
      const product = mockProducts.find(p => p.id === currentItem.productId);
      if (product && selectedCustomer) {
        currentItem.productName = product.name;
        currentItem.unitPrice = getProductPriceForCustomer(product, selectedCustomer.priceLevel);
      } else if (product) {
        currentItem.productName = product.name;
        currentItem.unitPrice = product.price; // Default price if no customer selected or no price level
      } else {
         currentItem.productName = '';
         currentItem.unitPrice = 0;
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

    if (!selectedCustomer || !issueDate || !dueDate || items.some(item => !item.productId || item.quantity === undefined || item.quantity <= 0)) {
      toast({
        title: "Missing Information",
        description: "Please select a customer, set dates, and ensure all items have a product and quantity.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    const finalItems: SaleItem[] = items.map(item => {
      const product = mockProducts.find(p => p.id === item.productId);
      if (!product) throw new Error("Invalid product in items."); // Should not happen if validation is correct
      const unitPrice = item.unitPrice || getProductPriceForCustomer(product, selectedCustomer.priceLevel);
      return {
        productId: item.productId!,
        productName: product.name,
        quantity: item.quantity!,
        unitPrice: unitPrice,
        totalPrice: unitPrice * item.quantity!,
      };
    });

    const newInvoice: Invoice = {
      id: existingInvoice?.id || `inv_${Date.now()}`,
      invoiceNumber,
      issueDate,
      dueDate,
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        email: selectedCustomer.phone, // Assuming LedgerAccount phone might be used as contact
        address: selectedCustomer.address,
        priceLevel: selectedCustomer.priceLevel,
      },
      items: finalItems,
      subTotal,
      discountAmount: discountAmount || 0,
      taxAmount,
      totalAmount,
      status: existingInvoice?.status || 'Draft',
      notes,
      companyDetails: defaultCompanyDetails,
      createdAt: existingInvoice?.createdAt || new Date(),
    };

    onSave(newInvoice);
    
    toast({
      title: existingInvoice ? "Invoice Updated" : "Invoice Created",
      description: `Invoice "${newInvoice.invoiceNumber}" has been successfully ${existingInvoice ? 'updated' : 'created'}.`,
    });
    router.push('/invoices'); 
    setIsLoading(false);
  };


  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>{existingInvoice ? 'Edit Invoice' : 'Create New Invoice'}</CardTitle>
          <CardDescription>
            {existingInvoice ? `Editing invoice ${existingInvoice.invoiceNumber}` : 'Fill in the details for the new invoice.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <Label htmlFor="customer">Customer (Ledger Account) <span className="text-destructive">*</span></Label>
              <Select onValueChange={handleCustomerChange} value={selectedCustomerId} required>
                <SelectTrigger id="customer">
                  <SelectValue placeholder="Select customer account" />
                </SelectTrigger>
                <SelectContent>
                  {mockLedgerAccounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name} ({acc.accountCode}) - Price Level: {acc.priceLevel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="invoiceNumber">Invoice Number</Label>
              <Input id="invoiceNumber" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
             <div>
              <Label htmlFor="issueDate">Issue Date <span className="text-destructive">*</span></Label>
              <DatePicker date={issueDate} setDate={setIssueDate} />
            </div>
            <div>
              <Label htmlFor="dueDate">Due Date <span className="text-destructive">*</span></Label>
              <DatePicker date={dueDate} setDate={setDueDate} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invoice Items</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40%]">Product</TableHead>
                <TableHead>Quantity</TableHead>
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
                        {mockProducts.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
      
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent>
            <Textarea placeholder="Optional notes for the invoice..." value={notes} onChange={(e) => setNotes(e.target.value)} />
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
              <Label htmlFor="discountAmount">Discount (NGN):</Label>
              <Input 
                id="discountAmount"
                type="number" 
                value={discountAmount} 
                onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)} 
                className="w-32 text-right"
                placeholder="0.00"
              />
            </div>
            <div className="flex justify-between">
              <Label>Tax ({ (TAX_RATE * 100).toFixed(1) }%):</Label>
              <span>{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg border-t pt-2 mt-2">
              <Label>Total Amount Due:</Label>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
          </CardContent>
        </Card>
      </div>


      <div className="flex items-center justify-end gap-2 mt-8">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || !selectedCustomer || items.some(item => !item.productId)}>
          {isLoading ? (existingInvoice ? 'Updating...' : 'Creating...') : (existingInvoice ? 'Save Changes' : 'Create Invoice')}
        </Button>
      </div>
    </form>
  );
}

// Helper component for DatePicker if not already global
// For this example, assuming a simple Input type="date" or a ShadCN DatePicker is used
// const DatePicker = ({ date, setDate }: { date?: Date, setDate: (date?: Date) => void }) => (
//   <Input 
//     type="date" 
//     value={date ? format(date, 'yyyy-MM-dd') : ''} 
//     onChange={e => setDate(e.target.value ? new Date(e.target.value) : undefined)} 
//   />
// );
// Using ShadCN DatePicker:
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"

export function DatePicker({ date, setDate, className }: { date?: Date, setDate: (date?: Date) => void, className?: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={"outline"}
          className={cn(
            "w-full justify-start text-left font-normal",
            !date && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {date ? format(date, "PPP") : <span>Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  )
}
