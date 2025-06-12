
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, RefreshCw, BarChart3, CalendarDays } from 'lucide-react';
import type { Product, Sale, CreditNote, SaleItem as CreditNoteSaleItem } from '@/types';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { DatePickerComponent } from '@/components/ui/date-picker';
import { format, startOfDay, endOfDay, isValid, parseISO } from 'date-fns';

interface ProductNetSalesData extends Product {
  netQuantitySoldInPeriod: number;
  totalSalesValueInPeriod: number; // Net sales value after returns
}

export default function NetSalesReportPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isLoadingSales, setIsLoadingSales] = useState(true);
  const [isLoadingCreditNotes, setIsLoadingCreditNotes] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);
  const { toast } = useToast();

  const parseApiDateString = useCallback((dateString: string | undefined | null | Date, fieldName: string = "date"): Date | null => {
    if (!dateString) {
      // console.warn(`[NetSales Rpt DateParse] Missing ${fieldName} string:`, dateString);
      return null;
    }
    if (dateString instanceof Date) {
      return isValid(dateString) ? dateString : null;
    }
    
    const normalizedDateString = String(dateString).replace(" ", "T"); // Handle "YYYY-MM-DD HH:MM:SS"
    let parsed = parseISO(normalizedDateString);

    if (isValid(parsed)) {
      return parsed;
    }
    
    // Fallback for "YYYY-MM-DD"
    const parts = String(dateString).split('-');
    if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1; 
        const dayPart = parts[2];
        const day = parseInt(dayPart.substring(0,2), 10);
        if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
            const directDate = new Date(Date.UTC(year, month, day)); // Use UTC to avoid timezone issues if times are not present
            if (isValid(directDate)) return directDate;
        }
    }
    console.warn(`[NetSales Rpt DateParse] Failed to parse ${fieldName} string: ${dateString}`);
    return null;
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoadingProducts(true);
    setIsLoadingSales(true);
    setIsLoadingCreditNotes(true);
    setIsRefreshing(true);
    console.log("[NetSales Rpt Fetch] Starting data fetch...");

    try {
      const [productsRes, salesRes, creditNotesRes] = await Promise.all([
        fetch("https://sajfoods.net/busa-api/database/get_products.php"),
        fetch("https://sajfoods.net/busa-api/database/get_sales.php"),
        fetch("https://sajfoods.net/busa-api/database/get_credit_notes.php")
      ]);

      // Process Products
      if (!productsRes.ok) throw new Error(`Products fetch failed: ${productsRes.status}`);
      const productsResult = await productsRes.json();
      console.log("[NetSales Rpt Fetch] Raw Products API Response:", productsResult);
      if (productsResult.success && Array.isArray(productsResult.data)) {
        setProducts(productsResult.data.map((p: any) => ({
          ...p,
          stock: Number(p.stock || 0),
          price: Number(p.price || 0),
          costPrice: Number(p.costPrice || 0),
          lowStockThreshold: Number(p.lowStockThreshold || 0),
          priceTiers: typeof p.priceTiers === 'string' ? JSON.parse(p.priceTiers || '[]') : (Array.isArray(p.priceTiers) ? p.priceTiers : []),
          createdAt: parseApiDateString(p.createdAt, 'product.createdAt') || new Date(0),
          updatedAt: parseApiDateString(p.updatedAt, 'product.updatedAt') || new Date(0),
        } as Product)));
      } else {
        toast({ title: "Error Loading Products", description: productsResult?.message || "Could not load products. Ensure API returns {success:true, data:[...]}", variant: "destructive" });
        setProducts([]);
      }
      setIsLoadingProducts(false);

      // Process Sales
      if (!salesRes.ok) throw new Error(`Sales fetch failed: ${salesRes.status}`);
      const salesResult = await salesRes.json();
      console.log("[NetSales Rpt Fetch] Raw Sales API Response:", salesResult);
      if (salesResult.success && Array.isArray(salesResult.data)) {
        setSales(salesResult.data.map((s:any) => ({
          ...s,
          saleDate: parseApiDateString(s.saleDate, `sale.saleDate (ID: ${s.id})`) || new Date(0),
          items: Array.isArray(s.items) ? s.items.map((si:any) => ({...si, quantity: Number(si.quantity || 0), unitPrice: Number(si.unitPrice || 0), totalPrice: Number(si.totalPrice || 0)})) : []
        })));
      } else {
        toast({ title: "Error Loading Sales", description: salesResult?.message || "Could not load sales data. Ensure API returns {success:true, data:[...]}", variant: "destructive" });
        setSales([]);
      }
      setIsLoadingSales(false);

      // Process Credit Notes
      if (!creditNotesRes.ok) throw new Error(`Credit Notes fetch failed: ${creditNotesRes.status}`);
      const creditNotesResult = await creditNotesRes.json();
      console.log("[NetSales Rpt Fetch] Raw Credit Notes API Response:", creditNotesResult);
      if (creditNotesResult.success && Array.isArray(creditNotesResult.data)) {
        setCreditNotes(creditNotesResult.data.map((cn:any) => ({
          ...cn,
          creditNoteDate: parseApiDateString(cn.creditNoteDate, `cn.creditNoteDate (ID: ${cn.id})`) || new Date(0),
          amount: Number(cn.amount || 0),
          items: Array.isArray(cn.items) ? cn.items.map((cni:any) => ({...cni, quantity: Number(cni.quantity || 0), unitPrice: Number(cni.unitPrice || 0), totalPrice: Number(cni.totalPrice || 0)})) : (typeof cn.items === 'string' && cn.items.trim() !== '' ? JSON.parse(cn.items) : [])
        })));
      } else {
        toast({ title: "Error Loading Credit Notes", description: creditNotesResult?.message || "Could not load credit notes. Ensure API returns {success:true, data:[...]}", variant: "destructive" });
        setCreditNotes([]);
      }
      setIsLoadingCreditNotes(false);

    } catch (error: any) {
      console.error("[NetSales Rpt Fetch] Overall fetch error:", error);
      toast({ title: 'Error Fetching Report Data', description: error.message, variant: 'destructive' });
      setProducts([]); setSales([]); setCreditNotes([]);
       setIsLoadingProducts(false); setIsLoadingSales(false); setIsLoadingCreditNotes(false);
    } finally {
      setIsRefreshing(false);
      console.log("[NetSales Rpt Fetch] Data fetch attempt completed.");
    }
  }, [toast, parseApiDateString]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = () => {
    fetchData();
    toast({title: "Refreshed", description: "Net sales report data updated."});
  };

  const filteredProducts = useMemo(() =>
    products.filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.sku && product.sku.toLowerCase().includes(searchTerm.toLowerCase()))
    ), [products, searchTerm]);

  const productsWithNetSalesData: ProductNetSalesData[] = useMemo(() => {
    console.log("[NetSales Rpt Calc] Recalculating net sales data. Filtered products:", filteredProducts.length, "Sales:", sales.length, "Credit Notes:", creditNotes.length);
    if (isLoadingSales || isLoadingCreditNotes || products.length === 0) {
        return filteredProducts.map(p => ({...p, netQuantitySoldInPeriod: 0, totalSalesValueInPeriod: 0 }));
    }

    return filteredProducts.map(product => {
      let totalQuantitySoldInPeriod = 0;
      let grossSalesValueInPeriod = 0;
      let totalQuantityReturnedInPeriod = 0;
      let totalReturnValueInPeriod = 0;

      sales.forEach(sale => {
        const saleDate = sale.saleDate; 
        if (!saleDate || !isValid(saleDate) || saleDate.getTime() === 0) return; 

        const isAfterFromDate = !fromDate || saleDate >= startOfDay(fromDate);
        const isBeforeToDate = !toDate || saleDate <= endOfDay(toDate);

        if (isAfterFromDate && isBeforeToDate) {
          (sale.items || []).forEach(item => {
            if (item.productId === product.id) {
              const quantity = Number(item.quantity || 0);
              totalQuantitySoldInPeriod += quantity;
              grossSalesValueInPeriod += Number(item.totalPrice || ((item.unitPrice || 0) * quantity));
            }
          });
        }
      });

      creditNotes.forEach(cn => {
        if (cn.reason === 'Returned Goods' && Array.isArray(cn.items)) {
          const cnDate = cn.creditNoteDate;
          if (!cnDate || !isValid(cnDate) || cnDate.getTime() === 0) return;

          const isAfterFromDateCN = !fromDate || cnDate >= startOfDay(fromDate);
          const isBeforeToDateCN = !toDate || cnDate <= endOfDay(toDate);

          if (isAfterFromDateCN && isBeforeToDateCN) {
            cn.items.forEach((item: CreditNoteSaleItem) => { 
              if (item.productId === product.id) {
                const returnedQuantity = Number(item.quantity || 0);
                totalQuantityReturnedInPeriod += returnedQuantity;
                totalReturnValueInPeriod += Number(item.totalPrice || ((item.unitPrice || 0) * returnedQuantity));
              }
            });
          }
        }
      });
      const netSold = totalQuantitySoldInPeriod - totalQuantityReturnedInPeriod;
      const netSalesValue = grossSalesValueInPeriod - totalReturnValueInPeriod;
      // console.log(`[NetSales Rpt Calc] Product: ${product.name} (ID: ${product.id}) - Sold Qty: ${totalQuantitySoldInPeriod}, Returned Qty: ${totalQuantityReturnedInPeriod}, Net Qty: ${netSold}. Gross Value: ${grossSalesValueInPeriod}, Return Value: ${totalReturnValueInPeriod}, Net Value: ${netSalesValue}`);
      return { ...product, netQuantitySoldInPeriod: netSold, totalSalesValueInPeriod: netSalesValue };
    });
  }, [filteredProducts, sales, creditNotes, fromDate, toDate, isLoadingSales, isLoadingCreditNotes, products.length]);


  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };
  
  const formatCurrency = (amount: number | undefined) => {
    if (amount === undefined || isNaN(amount)) return 'N/A';
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const overallTotalNetQuantitySold = useMemo(() => 
    productsWithNetSalesData.reduce((sum, p) => sum + p.netQuantitySoldInPeriod, 0),
  [productsWithNetSalesData]);

  const overallTotalSalesValue = useMemo(() =>
    productsWithNetSalesData.reduce((sum, p) => sum + p.totalSalesValueInPeriod, 0),
  [productsWithNetSalesData]);


  if (isLoadingProducts && !isRefreshing) { // Only show initial full page loader for products
    return <div className="flex items-center justify-center h-full"><RefreshCw className="h-8 w-8 animate-spin mr-2"/>Loading report data...</div>;
  }

  return (
    <div className="flex flex-col h-full space-y-6">
      <header className="flex items-center justify-between pb-4 border-b">
        <h1 className="text-2xl font-semibold flex items-center">
          <BarChart3 className="mr-3 h-6 w-6" /> Net Sales Report
        </h1>
        <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh Data
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-muted-foreground"/> Date Range Filter</CardTitle>
          <CardDescription>Select a date range to view net sales within that period.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="fromDate" className="text-sm font-medium block mb-1">From Date</label>
            <DatePickerComponent date={fromDate} setDate={setFromDate} placeholder="Start date" />
          </div>
          <div>
            <label htmlFor="toDate" className="text-sm font-medium block mb-1">To Date</label>
            <DatePickerComponent date={toDate} setDate={setToDate} placeholder="End date" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
            <CardTitle>Summary for Selected Period</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">Total Net Quantity Sold</p>
                <p className="text-2xl font-bold">{overallTotalNetQuantitySold.toLocaleString()}</p>
            </div>
            <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">Total Net Sales Value</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(overallTotalSalesValue)}</p>
            </div>
        </CardContent>
      </Card>

      <Card className="flex-grow">
        <CardHeader>
          <CardTitle>Product Sales Performance</CardTitle>
          <CardDescription>
            Net quantity sold (Sales - Returns) and net sales value for each product in the selected period.
          </CardDescription>
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products by name or SKU..."
              className="pl-8 w-full md:w-1/2 lg:w-1/3"
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="hidden w-[60px] sm:table-cell">Image</TableHead>
                <TableHead>Product Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Net Qty Sold</TableHead>
                <TableHead className="text-right">Net Sales Value (NGN)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(isLoadingSales || isLoadingCreditNotes) && productsWithNetSalesData.length === 0 && products.length > 0 ? (
                 <TableRow><TableCell colSpan={5} className="h-24 text-center"><RefreshCw className="h-6 w-6 animate-spin inline mr-2"/>Loading sales and credit note data...</TableCell></TableRow>
              ) : productsWithNetSalesData.length > 0 ? productsWithNetSalesData.map((product) => {
                return (
                  <TableRow key={product.id}>
                    <TableCell className="hidden sm:table-cell">
                      {product.imageUrl ? (
                         <Image
                          alt={product.name}
                          className="aspect-square rounded-md object-cover"
                          data-ai-hint="product image"
                          height="40"
                          src={product.imageUrl}
                          width="40"
                        />
                      ) : (
                        <div className="aspect-square rounded-md bg-muted flex items-center justify-center text-xs text-muted-foreground h-10 w-10">
                          N/A
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell className="text-right font-semibold">
                        {product.netQuantitySoldInPeriod.toLocaleString()}
                    </TableCell>
                     <TableCell className="text-right font-semibold text-green-700">
                        {formatCurrency(product.totalSalesValueInPeriod)}
                    </TableCell>
                  </TableRow>
                );
              }) : (
                 <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No product sales data found for the selected period or filters.
                      {(isLoadingProducts || isLoadingSales || isLoadingCreditNotes) ? ' Still loading supporting data...' : ''}
                    </TableCell>
                  </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground">
            Showing <strong>{productsWithNetSalesData.length}</strong> of <strong>{products.length}</strong> products matching search.
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

    
