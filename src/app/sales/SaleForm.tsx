
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePickerComponent } from "@/components/ui/date-picker";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, PlusCircle, Calendar as CalendarIcon, Search, Info } from 'lucide-react'; 
import { useToast } from '@/hooks/use-toast';
import type { Sale, SaleItem, Product, LedgerAccount, Invoice, UnitOfMeasure } from '@/types';
import { mockProducts, mockLedgerAccounts, getProductPriceForCustomer, mockSales, mockInvoices } from '@/lib/mockData'; 
import { defaultCompanyDetails } from '@/types';
import { format } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { collection, doc, setDoc, writeBatch, WriteBatch, CollectionReference } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { cn } from "@/lib/utils";
import { Badge } from '@/components/ui/badge';


interface SaleFormProps {
  sale?: Sale;
  onSave: (sale: Sale, invoiceId: string) => void;
}

const newEmptyItem = (): Omit<SaleItem, 'productName' | 'unitPrice' | 'totalPrice'> & { productId: string } => ({
  productId: '',
  quantity: 1,
});


export default function SaleForm({ sale: existingSale, onSave }: SaleFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(existingSale?.customer.id);
  const [selectedCustomer, setSelectedCustomer] = useState<LedgerAccount | null>(null);
  
  const [saleDate, setSaleDate] = useState<Date | undefined>(existingSale ? new Date(existingSale.saleDate) : new Date());
  const [items, setItems] = useState<Array<Partial<SaleItem> & { productId: string }>>(existingSale?.items.map(item => ({...item, productId: item.productId, unitOfMeasure: item.unitOfMeasure as UnitOfMeasure | undefined})) || [newEmptyItem()]);
  
  const [paymentMethod, setPaymentMethod] = useState<Sale['paymentMethod']>(existingSale?.paymentMethod || 'Cash');
  const [notes, setNotes] = useState(existingSale?.notes || '');
  const [discountAmount, setDiscountAmount] = useState(existingSale?.discountAmount || 0);
  const TAX_RATE = 0.075; 

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState("customer-products");

  // Use mock data for products and ledger accounts for form population
  const productsData = mockProducts;
  const ledgerAccountsData = mockLedgerAccounts;
  const productsLoading = false; // Mock data is loaded synchronously
  const productsError = null;
  const ledgerAccountsLoading = false; // Mock data is loaded synchronously
  const ledgerAccountsError = null;


  useEffect(() => {
    if (selectedCustomerId) {
      const customer = ledgerAccountsData?.find(c => c.id === selectedCustomerId);
      setSelectedCustomer(customer || null);
    } else {
      setSelectedCustomer(null);
    }
  }, [selectedCustomerId, ledgerAccountsData]);

  const handleCustomerChange = (customerId: string) => {
    setSelectedCustomerId(customerId);
    const customer = ledgerAccountsData?.find(c => c.id === customerId);
    if (customer) {
      setSelectedCustomer(customer);
      setItems(prevItems => prevItems.map(item => {
        if (item.productId) {
          const product = productsData?.find(p => p.id === item.productId);
          if (product) {
            const unitPrice = getProductPriceForCustomer(product, customer.priceLevel);
            return { ...item, unitPrice, totalPrice: unitPrice * (item.quantity || 1), unitOfMeasure: product.unitOfMeasure };
          }
        }
        return item;
      }));
    }
  };
  
  const handleItemChange = (index: number, field: keyof SaleItem | 'productId', value: string | number) => {
    const updatedItems = [...items];
    const currentItem = { ...updatedItems[index] };

    if (field === 'productId') {
      currentItem.productId = value as string;
      const product = productsData?.find(p => p.id === currentItem.productId);
      if (product) {
        currentItem.productName = product.name;
        currentItem.unitOfMeasure = product.unitOfMeasure;
        if (selectedCustomer) {
          currentItem.unitPrice = getProductPriceForCustomer(product, selectedCustomer.priceLevel);
        } else {
           currentItem.unitPrice = product.price; 
        }
      } else {
         currentItem.productName = '';
         currentItem.unitPrice = 0;
         currentItem.unitOfMeasure = undefined;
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
  const taxAmount = useMemo(() => (subTotal - (discountAmount || 0)) * TAX_RATE, [subTotal, discountAmount, TAX_RATE]);
  const totalAmount = useMemo(() => subTotal - (discountAmount || 0) + taxAmount, [subTotal, discountAmount, taxAmount]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setIsLoading(true);

    if (!selectedCustomer || !saleDate || items.some(item => !item.productId || item.quantity === undefined || item.quantity <= 0)) {
      toast({
        title: "Missing Information",
        description: "Please select a customer, set sale date, and ensure all items have a product and quantity.",
        variant: "destructive",
      });
      setIsSubmitting(false);
      setIsLoading(false);
      return;
    }

    const batch = writeBatch(db);

    const finalSaleItems: SaleItem[] = [];
    let stockUpdateError = false;

    for (const item of items) {
      const product = productsData?.find(p => p.id === item.productId);
      if (!product) {
        toast({ title: "Error", description: `Product with ID ${item.productId} not found.`, variant: "destructive" });
        stockUpdateError = true;
        break;
      }
      if (product.stock < (item.quantity || 0) && !existingSale) { 
        toast({
          title: "Insufficient Stock",
          description: `Not enough stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}.`,
          variant: "destructive",
        });
        stockUpdateError = true;
        break;
      }
      const unitPrice = item.unitPrice || getProductPriceForCustomer(product, selectedCustomer.priceLevel);
      finalSaleItems.push({
        productId: item.productId!,
        productName: product.name,
        quantity: item.quantity!,
        unitPrice: unitPrice,
        totalPrice: unitPrice * item.quantity!,
        unitOfMeasure: product.unitOfMeasure,
      });

      // If still saving to Firebase, update stock in Firebase
      // Otherwise, if fully reverting to mock, update mockProducts stock
      if (!existingSale) { 
        const productRef = doc(db, "products", product.id);
        batch.update(productRef, { stock: product.stock - (item.quantity || 0) });
        
        // Also update mockProducts stock if we want mock data to reflect changes during session
        const mockProductIndex = mockProducts.findIndex(p => p.id === product.id);
        if (mockProductIndex !== -1) {
          mockProducts[mockProductIndex].stock -= (item.quantity || 0);
        }
      }
    }
    
    if (stockUpdateError) {
      setIsSubmitting(false);
      setIsLoading(false);
      return;
    }

    const saleId = existingSale?.id || `sale_${Date.now()}`;
    const newSale: Sale = {
      id: saleId,
      saleDate,
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        priceLevel: selectedCustomer.priceLevel,
      },
      items: finalSaleItems,
      subTotal,
      discountAmount: discountAmount || 0,
      taxAmount,
      totalAmount,
      paymentMethod,
      status: 'Completed', 
      notes,
      createdAt: existingSale?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    const saleRef = doc(db, "sales", newSale.id);
    batch.set(saleRef, newSale);

    const invoiceId = `inv_${Date.now()}`;
    const newInvoice: Invoice = {
      id: invoiceId,
      saleId: newSale.id,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`, 
      issueDate: saleDate,
      dueDate: new Date(saleDate.getTime() + (selectedCustomer.creditPeriod || 15) * 24 * 60 * 60 * 1000), 
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        email: selectedCustomer.phone, 
        address: selectedCustomer.address,
        priceLevel: selectedCustomer.priceLevel,
      },
      items: finalSaleItems,
      subTotal,
      discountAmount: discountAmount || 0,
      taxAmount,
      totalAmount,
      status: 'Sent', 
      notes: `Sale ID: ${newSale.id}. ${notes || ''}`,
      companyDetails: defaultCompanyDetails,
      createdAt: new Date(),
    };
    const invoiceRef = doc(db, "invoices", newInvoice.id);
    batch.set(invoiceRef, newInvoice);

    try {
      await batch.commit();
      onSave(newSale, newInvoice.id); // This onSave prop likely updates mockSales if that's what NewSalePage does
      toast({
        title: existingSale ? "Sale Updated" : "Sale Recorded & Invoice Created",
        description: `Sale "${newSale.id}" and Invoice "${newInvoice.invoiceNumber}" have been successfully processed.`,
      });
      router.push('/sales');
    } catch (error) {
      console.error("Error committing sale and invoice batch: ", error);
      toast({
        title: "Transaction Failed",
        description: "Could not save the sale and invoice. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setIsLoading(false);
    }
  };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <Card>
        <CardHeader>
          <CardTitle>{existingSale ? 'Edit Sale' : 'Record New Sale'}</CardTitle>
          <CardDescription>
            {existingSale ? `Editing sale ${existingSale.id}` : 'Fill in the details for the new sale.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0"> 
          <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="customer-products">Customer & Products</TabsTrigger>
              <TabsTrigger value="payment-summary">Payment & Summary</TabsTrigger>
          </TabsList>
          <TabsContent value="customer-products" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="customer">Customer (Ledger Account) <span className="text-destructive">*</span></Label>
                <Select
                  onValueChange={handleCustomerChange}
                  value={selectedCustomerId}
                  required
                >
                  <SelectTrigger id="customer">
                    <SelectValue placeholder={ledgerAccountsLoading ? "Loading customers..." : "Select customer account"} />
                  </SelectTrigger>
                  <SelectContent>
                    {ledgerAccountsError && <SelectItem value="error-ledger" disabled>Error loading customers</SelectItem>}
                    {!ledgerAccountsLoading && !ledgerAccountsError && ledgerAccountsData?.length === 0 && <SelectItem value="no-ledger" disabled>No customers found</SelectItem>}
                    {ledgerAccountsData?.filter(acc =>
                      acc.accountType === 'Customer' ||
                      acc.accountType === 'Sales Rep' ||
                      acc.accountType === 'Premium Product' ||
                      acc.accountType === 'Standard Product'
                    ).map(acc => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name} ({acc.accountCode}) - Price Level: {acc.priceLevel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedCustomerId && selectedCustomer && (
                  <div className="mt-2 text-sm text-muted-foreground p-2 border rounded-md bg-muted/50">
                    <p className="font-medium">Selected: {selectedCustomer.name}</p>
                    <div>Price Level: <Badge variant="secondary" className="ml-1">{selectedCustomer.priceLevel}</Badge></div>
                    <div>Zone: <Badge variant="outline" className="ml-1">{selectedCustomer.zone}</Badge></div>
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="saleDate">Sale Date <span className="text-destructive">*</span></Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !saleDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {saleDate ? format(saleDate, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={saleDate}
                      onSelect={setSaleDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            <Card> 
              <CardHeader>
                <CardTitle>Sale Items</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[35%]">Product</TableHead>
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
                            disabled={!selectedCustomer || productsLoading}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder={productsLoading ? "Loading products..." : "Select product"} />
                            </SelectTrigger>
                            <SelectContent>
                              {productsLoading && (
                                <SelectItem value="loading" disabled>Loading products...</SelectItem>
                              )}
                              {!productsLoading && productsError && (
                                <SelectItem value="error" disabled>Error loading products. Please try again.</SelectItem>
                              )}
                              {!productsLoading && !productsError && (!productsData || productsData.length === 0) && (
                                <SelectItem value="no-products" disabled>No products found. Please add products first.</SelectItem>
                              )}
                              {!productsLoading && !productsError && productsData && productsData.length > 0 && (
                                productsData.map(p => (
                                  <SelectItem key={p.id} value={p.id}>
                                    {p.name} ({p.unitOfMeasure}{p.unitOfMeasure === 'Litres' && p.litres ? ` - ${p.litres}L` : ''}) - Stock: {p.stock}
                                  </SelectItem>
                                ))
                              )}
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
          <TabsContent value="payment-summary" className="space-y-6">
             <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader><CardTitle>Payment & Notes</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="paymentMethod">Payment Method</Label>
                      <Select onValueChange={(value: Sale['paymentMethod']) => setPaymentMethod(value)} value={paymentMethod}>
                        <SelectTrigger id="paymentMethod">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cash">Cash</SelectItem>
                          <SelectItem value="Card">Card</SelectItem>
                          <SelectItem value="Transfer">Bank Transfer</SelectItem>
                          <SelectItem value="Online">Online Payment</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="notes">Notes (Optional)</Label>
                      <Textarea id="notes" placeholder="Any special instructions or notes..." value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle>Sale Summary</CardTitle></CardHeader>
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
          </TabsContent>
        </CardContent>
        <CardFooter className="flex items-center justify-end gap-2 mt-4">
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading || isSubmitting}>
            Cancel
          </Button>
          <Button form="sale-form" type="submit" disabled={isLoading || isSubmitting || !selectedCustomer || items.some(item => !item.productId)}>
            {isSubmitting ? (existingSale ? 'Updating Sale...' : 'Recording Sale...') : (existingSale ? 'Save Changes' : 'Record Sale & Create Invoice')}
          </Button>
        </CardFooter>
      </Card>
      <form id="sale-form" onSubmit={handleSubmit} className="hidden"></form>
    </Tabs>
  );
}
