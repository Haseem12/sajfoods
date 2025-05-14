
"use client";

import React, { useMemo, useEffect, useState } from 'react';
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
import type { Sale, SaleItem, Product, LedgerAccount, Invoice, UnitOfMeasure, PriceTier } from '@/types';
import { defaultCompanyDetails } from '@/types';
import { format } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { Badge } from '@/components/ui/badge';
// Removed direct mockData imports for products and ledger accounts
import { mockSales, mockInvoices } from '@/lib/mockData'; // Keep mockSales, mockInvoices for now


interface SaleFormProps {
  sale?: Sale;
  onSave: (sale: Sale, invoiceId: string) => void;
}

const newEmptyItem = (): Omit<SaleItem, 'productName' | 'unitPrice' | 'totalPrice'> & { productId: string; appliedPriceLevel?: string } => ({
  productId: '',
  quantity: 1,
  appliedPriceLevel: undefined,
});


export default function SaleForm({ sale: existingSale, onSave }: SaleFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [fetchedLedgerAccounts, setFetchedLedgerAccounts] = useState<LedgerAccount[]>([]);
  const [fetchedProducts, setFetchedProducts] = useState<Product[]>([]);
  const [isLoadingLedgers, setIsLoadingLedgers] = useState(true);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(existingSale?.customer.id);
  const [selectedCustomer, setSelectedCustomer] = useState<LedgerAccount | null>(null);

  const [saleDate, setSaleDate] = useState<Date | undefined>(existingSale ? new Date(existingSale.saleDate) : new Date());
  const [items, setItems] = useState<Array<Partial<SaleItem> & { productId: string; appliedPriceLevel?: string }>>(
    existingSale?.items.map(item => ({
      ...item, 
      productId: item.productId, 
      unitOfMeasure: item.unitOfMeasure as UnitOfMeasure | undefined,
      appliedPriceLevel: 'Standard Price' // Placeholder, will be updated
    })) || [newEmptyItem()]
  );

  const [paymentMethod, setPaymentMethod] = useState<Sale['paymentMethod']>(existingSale?.paymentMethod || 'Cash');
  const [notes, setNotes] = useState(existingSale?.notes || '');
  const [discountAmount, setDiscountAmount] = useState(existingSale?.discountAmount || 0);
  const TAX_RATE = 0.075;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("customer-products");

  // Helper function to determine price and applied level
  const determinePriceDetails = (product: Product, customer: LedgerAccount | null): { price: number; appliedPriceLevel: string } => {
    if (!customer || !customer.priceLevel) {
        // Fallback if no customer or customer has no priceLevel defined
        return { price: product.price, appliedPriceLevel: 'Standard Price' };
    }
    const priceLevelToUse = customer.priceLevel; // Directly use the customer's priceLevel
    
    const productPriceTiers = Array.isArray(product.priceTiers) ? product.priceTiers : [];
    const tieredPriceEntry = productPriceTiers.find(tier => tier.priceLevel === priceLevelToUse);
    
    if (tieredPriceEntry) {
        return { price: tieredPriceEntry.price, appliedPriceLevel: priceLevelToUse };
    } else {
        // Fallback to standard product price if no matching tier
        return { price: product.price, appliedPriceLevel: 'Standard Price (Fallback)' };
    }
  };


  useEffect(() => {
    // Fetch Ledger Accounts
    setIsLoadingLedgers(true);
    fetch('https://sajfoods.net/busa-api/database/getLedgerAccounts.php')
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP error fetching ledger accounts! status: ${res.status}`);
        }
        return res.json();
      })
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          setFetchedLedgerAccounts(data.data);
        } else {
          console.error("Failed to fetch ledger accounts:", data.message || "Unknown error");
          toast({ title: "Error", description: "Could not fetch ledger accounts.", variant: "destructive" });
        }
      })
      .catch(error => {
        console.error("Error fetching ledger accounts:", error);
        toast({ title: "Fetch Error", description: `Failed to fetch ledger accounts: ${error.message}`, variant: "destructive" });
      })
      .finally(() => setIsLoadingLedgers(false));

    // Fetch Products
    setIsLoadingProducts(true);
    fetch('https://sajfoods.net/busa-api/database/get_products.php')
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP error fetching products! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data: Product[]) => {
        const parsedProducts = data.map(p => {
            let priceTiers: PriceTier[] = [];
            if (typeof p.priceTiers === 'string') {
                try {
                    priceTiers = JSON.parse(p.priceTiers);
                    if (!Array.isArray(priceTiers)) priceTiers = [];
                } catch (e) {
                    console.warn(`Failed to parse priceTiers for product ${p.id}:`, p.priceTiers, e);
                    priceTiers = [];
                }
            } else if (Array.isArray(p.priceTiers)) {
                priceTiers = p.priceTiers;
            }
            return { ...p, priceTiers: priceTiers };
        });
        setFetchedProducts(parsedProducts);
      })
      .catch(error => {
        console.error("Error fetching products:", error);
        toast({ title: "Fetch Error", description: `Failed to fetch products: ${error.message}`, variant: "destructive" });
      })
      .finally(() => setIsLoadingProducts(false));
  }, [toast]);


  useEffect(() => {
    if (selectedCustomerId) {
      const customer = fetchedLedgerAccounts.find(c => c.id === selectedCustomerId);
      setSelectedCustomer(customer || null);
    } else {
      setSelectedCustomer(null);
    }
  }, [selectedCustomerId, fetchedLedgerAccounts]);

  useEffect(() => {
    // This effect recalculates item prices and appliedPriceLevel when the customer or product list changes.
    if (fetchedProducts.length > 0) { // Ensure products are loaded
      setItems(prevItems => prevItems.map(item => {
        if (item.productId) {
          const product = fetchedProducts.find(p => p.id === item.productId);
          if (product) {
            const priceDetails = determinePriceDetails(product, selectedCustomer); // selectedCustomer can be null
            return {
              ...item,
              unitPrice: priceDetails.price,
              totalPrice: priceDetails.price * (item.quantity || 1),
              unitOfMeasure: product.unitOfMeasure,
              appliedPriceLevel: priceDetails.appliedPriceLevel
            };
          }
        }
        return item; // Return item as is if no productId or product not found
      }));
    }
  }, [selectedCustomer, fetchedProducts]);


  const handleCustomerChange = (customerId: string) => {
    setSelectedCustomerId(customerId);
  };

  const handleItemChange = (index: number, field: keyof SaleItem | 'productId' | 'appliedPriceLevel', value: string | number) => {
    const updatedItems = [...items];
    const currentItem = { ...updatedItems[index] } as Partial<SaleItem> & { productId: string; appliedPriceLevel?: string };

    if (field === 'productId') {
      currentItem.productId = value as string;
      const product = fetchedProducts.find(p => p.id === currentItem.productId);
      if (product) {
          currentItem.productName = product.name;
          currentItem.unitOfMeasure = product.unitOfMeasure;
          const priceDetails = determinePriceDetails(product, selectedCustomer);
          currentItem.unitPrice = priceDetails.price;
          currentItem.appliedPriceLevel = priceDetails.appliedPriceLevel;
      } else {
           currentItem.productName = '';
           currentItem.unitPrice = 0;
           currentItem.unitOfMeasure = undefined;
           currentItem.appliedPriceLevel = undefined;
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

    if (!selectedCustomer || !saleDate || items.some(item => !item.productId || item.quantity === undefined || item.quantity <= 0)) {
      toast({
        title: "Missing Information",
        description: "Please select a customer, set sale date, and ensure all items have a product and quantity.",
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }

    const finalSaleItems: SaleItem[] = [];
    let stockUpdateError = false;

    // Create a mutable copy of fetchedProducts for stock checking/deduction simulation for this transaction
    let currentProductStockLevels = fetchedProducts.map(p => ({ ...p }));

    for (const item of items) {
      const productIndex = currentProductStockLevels.findIndex(p => p.id === item.productId);

      if (productIndex === -1) {
        toast({ title: "Error", description: `Product with ID ${item.productId} not found.`, variant: "destructive" });
        stockUpdateError = true;
        break;
      }
      const product = currentProductStockLevels[productIndex];

      if (product.stock < (item.quantity || 0) && !existingSale) { // Only check stock for new sales
        toast({
          title: "Insufficient Stock",
          description: `Not enough stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}.`,
          variant: "destructive",
        });
        stockUpdateError = true;
        break;
      }
      
      const priceDetails = determinePriceDetails(product, selectedCustomer);
      finalSaleItems.push({
        productId: item.productId!,
        productName: product.name,
        quantity: item.quantity!,
        unitPrice: priceDetails.price,
        totalPrice: priceDetails.price * item.quantity!,
        unitOfMeasure: product.unitOfMeasure,
      });

      // Simulate stock deduction for this transaction if it's a new sale
      if (!existingSale) { 
        currentProductStockLevels[productIndex].stock -= (item.quantity || 0);
      }
    }

    if (stockUpdateError) {
      setIsSubmitting(false);
      return;
    }

    const saleId = existingSale?.id || `sale_${Date.now()}`;
    const invoiceId = existingSale?.invoiceId || `inv_${Date.now()}_${Math.random().toString(36).substring(2,7)}`;

    const newSale: Sale = {
      id: saleId,
      invoiceId: invoiceId,
      saleDate,
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        priceLevel: selectedCustomer.priceLevel, // Storing the priceLevel code used for this sale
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

    const newInvoice: Invoice = {
      id: invoiceId,
      saleId: newSale.id,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(mockInvoices.length + 1).padStart(4, '0')}`, // This should be more robust
      issueDate: saleDate,
      dueDate: new Date(saleDate.getTime() + (selectedCustomer.creditPeriod || 15) * 24 * 60 * 60 * 1000), 
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        email: selectedCustomer.phone, // Assuming phone can be used as email placeholder
        address: selectedCustomer.address,
        priceLevel: selectedCustomer.priceLevel,
      },
      items: finalSaleItems,
      subTotal,
      discountAmount: discountAmount || 0,
      taxAmount,
      totalAmount,
      status: paymentMethod === 'Cash' || paymentMethod === 'Card' ? 'Paid' : 'Sent', // Or 'Draft' if on credit
      notes: `Sale ID: ${newSale.id}. ${notes || ''}`,
      companyDetails: defaultCompanyDetails,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    // Update mock data (client-side only for demo)
    const existingSaleIndex = mockSales.findIndex(s => s.id === newSale.id);
    if (existingSaleIndex > -1) {
      mockSales[existingSaleIndex] = newSale;
    } else {
      mockSales.push(newSale);
    }

    const existingInvoiceIndex = mockInvoices.findIndex(inv => inv.id === newInvoice.id);
    if (existingInvoiceIndex > -1) {
      mockInvoices[existingInvoiceIndex] = newInvoice;
    } else {
      mockInvoices.push(newInvoice);
    }

    // Update the global mockProducts for consistency in other parts of the app for the demo
    // This is a simplification. In a real app, stock updates would be via API.
    if (!existingSale) {
        finalSaleItems.forEach(soldItem => {
            const productInGlobalList = fetchedProducts.find(p => p.id === soldItem.productId);
            if (productInGlobalList) {
                productInGlobalList.stock -= soldItem.quantity;
                // Ideally, also update product.updatedAt
            }
        });
        // To reflect stock changes immediately in the UI for this demo, update the fetchedProducts state
        setFetchedProducts(prev => prev.map(p => {
            const updatedStockProduct = currentProductStockLevels.find(usp => usp.id === p.id);
            return updatedStockProduct || p;
        }));
    }


    onSave(newSale, newInvoice.id);

    toast({
      title: existingSale ? "Sale Updated" : "Sale Recorded & Invoice Created",
      description: `Sale ID "${newSale.id}" and Invoice "${newInvoice.invoiceNumber}" have been successfully processed.`,
    });
    router.push(`/invoices/${newInvoice.id}`); // Redirect to the newly created/updated invoice

    setIsSubmitting(false);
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
                  disabled={isLoadingLedgers}
                >
                  <SelectTrigger id="customer">
                    <SelectValue placeholder={isLoadingLedgers ? "Loading customers..." : "Select customer account"} />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingLedgers ? (
                      <SelectItem value="loading" disabled>Loading...</SelectItem>
                    ) : (
                      fetchedLedgerAccounts?.filter(acc =>
                        acc.accountType === 'Customer' ||
                        acc.accountType === 'Sales Rep' ||
                        acc.accountType === 'Premium Product' || // Including these as per original filter
                        acc.accountType === 'Standard Product'
                      ).map(acc => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name} ({acc.accountCode}) - Price Level: {acc.priceLevel}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {selectedCustomerId && selectedCustomer && (
                  <div className="mt-2 text-sm text-muted-foreground p-2 border rounded-md bg-muted/50">
                     <div className="font-medium">Selected: {selectedCustomer.name}</div>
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
                      <TableHead className="w-[30%]">Product</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Applied Price Level</TableHead>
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
                            disabled={!selectedCustomer || isLoadingProducts}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder={isLoadingProducts ? "Loading products..." : "Select product"} />
                            </SelectTrigger>
                            <SelectContent>
                              {isLoadingProducts ? (
                                <SelectItem value="loading_prod" disabled>Loading...</SelectItem>
                              ) : (
                                fetchedProducts?.map(p => (
                                    <SelectItem key={p.id} value={p.id}>
                                      {p.name} ({p.unitOfMeasure}{p.unitOfMeasure === 'Litres' && p.litres ? ` - ${p.litres}L` : ''}) - Stock: {p.stock}
                                    </SelectItem>
                                  ))
                                )
                              }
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
                        <TableCell>
                            <Badge variant={item.appliedPriceLevel === 'Standard Price' || item.appliedPriceLevel === 'Standard Price (Fallback)' ? 'outline' : 'default'}>
                                {item.appliedPriceLevel || 'N/A'}
                            </Badge>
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
                <Button type="button" variant="outline" size="sm" onClick={addItem} className="mt-4" disabled={!selectedCustomer || isLoadingProducts}>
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
                          <SelectItem value="Credit">Credit</SelectItem> {/* Added Credit */}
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
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting || isLoadingLedgers || isLoadingProducts}>
            Cancel
          </Button>
          <Button form="sale-form" type="submit" disabled={isSubmitting || isLoadingLedgers || isLoadingProducts || !selectedCustomer || items.some(item => !item.productId || !item.quantity || item.quantity <= 0) }>
            {isSubmitting ? (existingSale ? 'Updating Sale...' : 'Recording Sale...') : (existingSale ? 'Save Changes' : 'Record Sale & Create Invoice')}
          </Button>
        </CardFooter>
      </Card>
      {/* This form tag is used to trigger onSubmit from the button outside the direct form structure due to Tabs */}
      <form id="sale-form" onSubmit={handleSubmit} className="hidden"></form>
    </Tabs>
  );
}

