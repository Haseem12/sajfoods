
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// Removed DatePicker import from here as CustomDatePicker is used.
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, PlusCircle, CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Sale, SaleItem, Product, LedgerAccount, Invoice } from '@/types';
import { defaultCompanyDetails } from '@/types'; // Corrected import
import { mockProducts, mockLedgerAccounts, getProductPriceForCustomer, mockSales, mockInvoices } from '@/lib/mockData';
import { format } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";


interface SaleFormProps {
  sale?: Sale; // For editing existing sale
  onSave: (sale: Sale) => void;
}

const newEmptyItem = (): Omit<SaleItem, 'productName' | 'unitPrice' | 'totalPrice'> & { productId: string } => ({
  productId: '',
  quantity: 1,
});

const paymentMethods: Sale['paymentMethod'][] = ['Cash', 'Card', 'Transfer', 'Online'];
const saleStatuses: Sale['status'][] = ['Pending', 'Completed', 'Cancelled'];

export default function SaleForm({ sale: existingSale, onSave }: SaleFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(existingSale?.customer.id);
  const [selectedCustomer, setSelectedCustomer] = useState<LedgerAccount | null>(null);
  
  const [saleDate, setSaleDate] = useState<Date | undefined>(existingSale ? new Date(existingSale.saleDate) : new Date());
  
  const [items, setItems] = useState<Array<Partial<SaleItem> & { productId: string }>>(existingSale?.items.map(item => ({...item, productId: item.productId})) || [newEmptyItem()]);
  
  const [paymentMethod, setPaymentMethod] = useState<Sale['paymentMethod'] | undefined>(existingSale?.paymentMethod || 'Cash');
  const [status, setStatus] = useState<Sale['status']>(existingSale?.status || 'Pending');
  const [notes, setNotes] = useState(existingSale?.notes || '');
  const [discountAmount, setDiscountAmount] = useState(existingSale?.discountAmount || 0);
  
  const TAX_RATE = 0.075; // Example VAT rate, can be made configurable

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (selectedCustomerId) {
      const customer = mockLedgerAccounts.find(c => c.id === selectedCustomerId);
      setSelectedCustomer(customer || null);
    } else {
      setSelectedCustomer(null);
    }
  }, [selectedCustomerId]);

  const handleCustomerChange = useCallback((customerId: string) => {
    setSelectedCustomerId(customerId);
    const customer = mockLedgerAccounts.find(c => c.id === customerId);
    if (customer) {
      setSelectedCustomer(customer);
      setItems(prevItems => prevItems.map(item => {
        if (item.productId) {
          const product = mockProducts.find(p => p.id === item.productId);
          if (product) {
            const unitPrice = getProductPriceForCustomer(product, customer.priceLevel);
            return { ...item, unitPrice, totalPrice: unitPrice * (item.quantity || 1) };
          }
        }
        return item;
      }));
    }
  }, []);
  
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
        // Fallback if customer not selected, though ideally UI would prevent this
        currentItem.productName = product.name;
        currentItem.unitPrice = product.price; 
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

    if (!selectedCustomer || !saleDate || !paymentMethod || !status || items.some(item => !item.productId || item.quantity === undefined || item.quantity <= 0)) {
      toast({
        title: "Missing Information",
        description: "Please select a customer, set date, payment method, status, and ensure all items have a product and quantity.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    const finalItems: SaleItem[] = items.map(item => {
      const product = mockProducts.find(p => p.id === item.productId);
      if (!product) throw new Error("Invalid product in items.");
      const unitPrice = item.unitPrice || getProductPriceForCustomer(product, selectedCustomer.priceLevel);
      return {
        productId: item.productId!,
        productName: product.name,
        quantity: item.quantity!,
        unitPrice: unitPrice,
        totalPrice: unitPrice * item.quantity!,
      };
    });

    const newSale: Sale = {
      id: existingSale?.id || `sale_${Date.now()}`,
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

    onSave(newSale); // This will save to mockSales or call API

    // Create and save invoice
    const invoiceStatus = newSale.status === 'Completed' ? 'Paid' : 'Draft';
    const newInvoice: Invoice = {
      id: `inv_${Date.now()}`,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(mockInvoices.length + 1).padStart(3, '0')}`,
      issueDate: newSale.saleDate,
      dueDate: new Date(newSale.saleDate.getTime() + 15 * 24 * 60 * 60 * 1000), // Due 15 days from issue date
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        email: selectedCustomer.phone, // Using phone as email placeholder as per InvoiceForm logic
        address: selectedCustomer.address,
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

    mockInvoices.push(newInvoice);
    console.log("New invoice created (mock):", newInvoice);
    
    toast({
      title: existingSale ? "Sale Updated" : "Sale Recorded & Invoice Created",
      description: `Sale "${newSale.id}" ${existingSale ? 'updated' : 'recorded'}. Invoice "${newInvoice.invoiceNumber}" created.`,
    });
    
    router.push(`/invoices/${newInvoice.id}`); 
    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>{existingSale ? 'Edit Sale' : 'Record New Sale'}</CardTitle>
          <CardDescription>
            {existingSale ? `Editing sale ${existingSale.id}` : 'Fill in the details for the new sales transaction.'}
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
                  {mockLedgerAccounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name} ({acc.accountCode}) - Price Level: {acc.priceLevel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="saleDate">Sale Date <span className="text-destructive">*</span></Label>
              <CustomDatePicker date={saleDate} setDate={setSaleDate} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sale Items</CardTitle>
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
          <CardHeader><CardTitle>Payment & Status</CardTitle></CardHeader>
          <CardContent className="space-y-4">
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
             <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" placeholder="Optional notes for the sale..." value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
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
      </div>

      <div className="flex items-center justify-end gap-2 mt-8">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || !selectedCustomer || items.some(item => !item.productId)}>
          {isLoading ? (existingSale ? 'Updating...' : 'Recording...') : (existingSale ? 'Save Changes' : 'Record Sale')}
        </Button>
      </div>
    </form>
  );
}

// CustomDatePicker to avoid conflicts if DatePicker is defined elsewhere or for specific styling
function CustomDatePicker({ date, setDate, className }: { date?: Date, setDate: (date?: Date) => void, className?: string }) {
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
  );
}

