
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, RefreshCw, BarChart3, CalendarDays } from 'lucide-react';
import type { Product, Sale, CreditNote, SaleItem as CreditNoteSaleItem, ProductCategory, UnitOfMeasure, PriceTier } from '@/types';
import { unitsOfMeasure } from '@/types'; // Import for validation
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

  const parseApiDateString = useCallback((dateString: string | undefined | null | Date, fieldNameForLog: string = "date"): Date | null => {
    if (!dateString) return null;
    if (dateString instanceof Date) {
      return isValid(dateString) ? dateString : null;
    }
    
    const normalizedDateString = String(dateString).replace(" ", "T");
    let parsed = parseISO(normalizedDateString);

    if (isValid(parsed)) return parsed;
    
    if (String(dateString).trim() === "0000-00-00 00:00:00" || String(dateString).trim() === "0000-00-00") {
        console.warn(`[NetSales Rpt DateParse] Invalid zero-date for ${fieldNameForLog}: "${dateString}". Returning epoch.`);
        return new Date(0); // Treat as epoch to avoid "Invalid Date" issues later if needed for sorting
    }

    const parts = String(dateString).split('-');
    if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1; 
        const dayPart = parts[2];
        const day = parseInt(dayPart.substring(0,2), 10);
        if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
            const directDate = new Date(Date.UTC(year, month, day));
            if (isValid(directDate)) return directDate;
        }
    }
    console.warn(`[NetSales Rpt DateParse] Failed to parse ${fieldNameForLog} string: ${dateString}. Returning null.`);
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
        fetch("https://sajfoods.net/busa-api/database/get_products.php"), // Assuming this is the correct formatted endpoint
        fetch("https://sajfoods.net/busa-api/database/get_sales.php"),
        fetch("https://sajfoods.net/busa-api/database/get_credit_notes.php")
      ]);

      // Process Products
      if (!productsRes.ok) throw new Error(`Products fetch failed: ${productsRes.status}`);
      const productsResponseData = await productsRes.json();
      console.log("[NetSales Rpt Fetch] Raw Products API Response:", productsResponseData);
      
      let rawProductArray: any[] = [];
      if (Array.isArray(productsResponseData)) {
        rawProductArray = productsResponseData;
      } else if (productsResponseData && productsResponseData.success === true && Array.isArray(productsResponseData.data)) {
        rawProductArray = productsResponseData.data;
      } else {
          const errMsg = productsResponseData?.message || "Could not load products: Unexpected product data format.";
          console.error("[NetSales Rpt Fetch] Product data error:", errMsg, productsResponseData);
          toast({ title: "Error Loading Products", description: errMsg, variant: "destructive" });
      }

      const processedProducts: Product[] = [];
      rawProductArray.forEach((p_raw: any, index: number) => {
        try {
            const p = p_raw as any;
            let finalPriceTiers: PriceTier[] = [];
            if (typeof p.priceTiers === 'string') {
                if (p.priceTiers.trim().startsWith('[')) { // Looks like a JSON array string
                    try {
                        const parsed = JSON.parse(p.priceTiers);
                        if (Array.isArray(parsed) && parsed.every((tier: any) => typeof tier === 'object' && tier !== null && 'priceLevel' in tier && 'price' in tier)) {
                            finalPriceTiers = parsed.map((tier: any) => ({...tier, price: Number(tier.price)}));
                        } else {
                            console.warn(`[NetSales Rpt Map] Product ID ${p.id}: Parsed priceTiers string is not a valid PriceTier[]:`, parsed);
                        }
                    } catch (e: any) {
                        console.warn(`[NetSales Rpt Map] Product ID ${p.id}: Failed to parse priceTiers string '${p.priceTiers}':`, e.message);
                    }
                } else if (p.priceTiers.trim() === '' || p.priceTiers.trim() === '0' || p.priceTiers.toLowerCase() === 'null') {
                    // Defaults to empty array, no warning needed as this is expected
                } else {
                     console.warn(`[NetSales Rpt Map] Product ID ${p.id}: priceTiers is non-JSON string '${p.priceTiers}'. Treating as no tiers.`);
                }
            } else if (Array.isArray(p.priceTiers)) {
                 if (p.priceTiers.every((tier: any) => typeof tier === 'object' && tier !== null && 'priceLevel' in tier && 'price' in tier)) {
                    finalPriceTiers = p.priceTiers.map((tier: any) => ({...tier, price: Number(tier.price)}));
                 } else {
                     console.warn(`[NetSales Rpt Map] Product ID ${p.id}: priceTiers array contains invalid PriceTier objects.`);
                 }
            } // else finalPriceTiers remains []

            const mappedProduct: Product = {
              id: String(p.id || `fallback_prod_${index}`),
              name: String(p.name || 'Unnamed Product'),
              description: String(p.description || ''),
              price: Number(p.price || 0),
              costPrice: Number(p.costPrice || 0),
              priceTiers: finalPriceTiers,
              productCategory: String(p.productCategory || 'Other Finished Good') as ProductCategory,
              alternateUnits: String(p.alternateUnits || ''),
              pcsPerUnit: Number(p.pcsPerUnit || 0),
              unitOfMeasure: (p.unitOfMeasure && p.unitOfMeasure !== "0" && unitsOfMeasure.includes(p.unitOfMeasure as UnitOfMeasure)) ? p.unitOfMeasure as UnitOfMeasure : 'PCS',
              litres: Number(p.litres || 0),
              sku: String(p.sku || ''),
              stock: Number(p.stock || 0),
              lowStockThreshold: Number(p.lowStockThreshold || 0),
              imageUrl: String(p.imageUrl || ''),
              createdAt: parseApiDateString(p.createdAt, `product ${p.id} createdAt`) || new Date(0),
              updatedAt: parseApiDateString(p.updatedAt, `product ${p.id} updatedAt`) || new Date(0),
            };
            processedProducts.push(mappedProduct);
        } catch (mapError: any) {
            console.error(`[NetSales Rpt Fetch] Error mapping product at index ${index} (ID: ${p_raw?.id}, Name: ${p_raw?.name}):`, mapError.message, p_raw);
        }
      });
      console.log("[NetSales Rpt Fetch] Count of PROCESSED products before setProducts:", processedProducts.length);
      if (processedProducts.length === 0 && rawProductArray.length > 0) {
          console.warn("[NetSales Rpt Fetch] WARNING: Product mapping resulted in zero products, but raw data had items. Check mapping logic and raw product objects in console.");
      }
      setProducts(processedProducts);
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
        toast({ title: "Error Loading Sales", description: salesResult?.message || "Could not load sales data.", variant: "destructive" });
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
        toast({ title: "Error Loading Credit Notes", description: creditNotesResult?.message || "Could not load credit notes.", variant: "destructive" });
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

  const productsWithNetSalesData: ProductNetSalesData[] = useMemo(() => {
    if (isLoadingProducts || products.length === 0) {
        console.log(`[NetSales Rpt Calc] Guarded: Skipping calculation. isLoadingProducts: ${isLoadingProducts}, products.length: ${products.length}`);
        return [];
    }

    const currentProducts = products.filter(product =>
      product.name && product.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    console.log(`[NetSales Rpt Calc] Recalculating net sales. Base products for calc: ${products.length}. Search term: "${searchTerm}". Products after search: ${currentProducts.length}`);

    if (isLoadingSales || isLoadingCreditNotes) {
        console.log(`[NetSales Rpt Calc] Sales/CreditNotes still loading. Returning products with 0 net sales for now.`);
        return currentProducts.map(p => ({...p, netQuantitySoldInPeriod: 0, totalSalesValueInPeriod: 0 }));
    }
    
    return currentProducts.map(product => {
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
      return { ...product, netQuantitySoldInPeriod: netSold, totalSalesValueInPeriod: netSalesValue };
    });
  }, [products, sales, creditNotes, fromDate, toDate, searchTerm, isLoadingProducts, isLoadingSales, isLoadingCreditNotes]);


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


  if (isLoadingProducts && products.length === 0 && !isRefreshing) {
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
              placeholder="Search products by name..."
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
                <TableHead>Product Name</TableHead>
                <TableHead className="text-right">Net Qty Sold</TableHead>
                <TableHead className="text-right">Net Sales Value (NGN)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(!isLoadingProducts && !isLoadingSales && !isLoadingCreditNotes && productsWithNetSalesData.length === 0 && products.length > 0) ? (
                 <TableRow><TableCell colSpan={3} className="h-24 text-center">No products match current search/filters, or no sales data for this period.</TableCell></TableRow>
              ) : (isLoadingProducts || isLoadingSales || isLoadingCreditNotes) && productsWithNetSalesData.length === 0 ? (
                 <TableRow><TableCell colSpan={3} className="h-24 text-center"><RefreshCw className="h-6 w-6 animate-spin inline mr-2"/>Loading sales and credit note data...</TableCell></TableRow>
              ) : productsWithNetSalesData.length > 0 ? productsWithNetSalesData.map((product) => {
                return (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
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
                    <TableCell colSpan={3} className="h-24 text-center">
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
            Showing <strong>{productsWithNetSalesData.length}</strong> products matching search. Total products in catalog: <strong>{products.length}</strong>.
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

    
