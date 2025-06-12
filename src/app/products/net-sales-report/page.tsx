
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, RefreshCw, BarChart3, CalendarDays } from 'lucide-react';
import type { Sale, CreditNote, SaleItem as CreditNoteSaleItem } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { DatePickerComponent } from '@/components/ui/date-picker';
import { format, startOfDay, endOfDay, isValid, parseISO } from 'date-fns';

interface AggregatedProductSaleData {
  productName: string;
  netQuantitySold: number;
}

export default function NetSalesReportPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  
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
        return new Date(0); 
    }

    const parts = String(dateString).split('-');
    if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1; 
        const dayPart = parts[2];
        const day = parseInt(dayPart.substring(0,2), 10);
        if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
            const directDate = new Date(Date.UTC(year, month, day)); // Use UTC to avoid timezone issues with date-only strings
            if (isValid(directDate)) return directDate;
        }
    }
    console.warn(`[NetSales Rpt DateParse] Failed to parse ${fieldNameForLog} string: ${dateString}. Returning null.`);
    return null;
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoadingSales(true);
    setIsLoadingCreditNotes(true);
    setIsRefreshing(true);
    console.log("[NetSales Rpt Fetch] Starting data fetch (Sales & Credit Notes)...");

    try {
      const [salesRes, creditNotesRes] = await Promise.all([
        fetch("https://sajfoods.net/busa-api/database/get_sales.php"),
        fetch("https://sajfoods.net/busa-api/database/get_credit_notes.php")
      ]);
      
      // Process Sales
      if (!salesRes.ok) throw new Error(`Sales fetch failed: ${salesRes.status}`);
      const salesResult = await salesRes.json();
      console.log("[NetSales Rpt Fetch] Raw Sales API Response:", salesResult);
      if (salesResult.success && Array.isArray(salesResult.data)) {
        setSales(salesResult.data.map((s_raw:any) => {
          const s = s_raw as any;
          const saleDate = parseApiDateString(s.saleDate, `sale.saleDate (ID: ${s.id})`);
          return {
            ...s,
            saleDate: saleDate || new Date(0),
            items: Array.isArray(s.items) ? s.items.map((si:any) => ({...si, quantity: Number(si.quantity || 0), unitPrice: Number(si.unitPrice || 0), totalPrice: Number(si.totalPrice || 0)})) : []
          };
        }));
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
        setCreditNotes(creditNotesResult.data.map((cn_raw:any) => {
          const cn = cn_raw as any;
          const creditNoteDate = parseApiDateString(cn.creditNoteDate, `cn.creditNoteDate (ID: ${cn.id})`);
          let items = [];
          if (Array.isArray(cn.items)) {
            items = cn.items.map((cni:any) => ({...cni, quantity: Number(cni.quantity || 0), unitPrice: Number(cni.unitPrice || 0), totalPrice: Number(cni.totalPrice || 0)}));
          } else if (typeof cn.items === 'string' && cn.items.trim() !== '') {
            try {
              const parsedItems = JSON.parse(cn.items);
              if (Array.isArray(parsedItems)) {
                items = parsedItems.map((cni:any) => ({...cni, quantity: Number(cni.quantity || 0), unitPrice: Number(cni.unitPrice || 0), totalPrice: Number(cni.totalPrice || 0)}));
              }
            } catch (e) {
              console.warn(`Failed to parse items string for CN ${cn.id}:`, e);
            }
          }
          return {
            ...cn,
            creditNoteDate: creditNoteDate || new Date(0),
            amount: Number(cn.amount || 0),
            items: items
          };
        }));
      } else {
        toast({ title: "Error Loading Credit Notes", description: creditNotesResult?.message || "Could not load credit notes.", variant: "destructive" });
        setCreditNotes([]);
      }
      setIsLoadingCreditNotes(false);

    } catch (error: any) {
      console.error("[NetSales Rpt Fetch] Overall fetch error:", error);
      toast({ title: 'Error Fetching Report Data', description: error.message, variant: 'destructive' });
      setSales([]); setCreditNotes([]);
      setIsLoadingSales(false); setIsLoadingCreditNotes(false);
    } finally {
      setIsRefreshing(false);
      console.log("[NetSales Rpt Fetch] Data fetch attempt completed.");
    }
  }, [toast, parseApiDateString]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const isOverallLoading = isLoadingSales || isLoadingCreditNotes;

  const aggregatedReportData: AggregatedProductSaleData[] = useMemo(() => {
    if (sales.length === 0 && creditNotes.length === 0 && !isOverallLoading) {
        console.log(`[NetSales Rpt Agg] No sales or credit notes data to process.`);
        return [];
    }
    console.log(`[NetSales Rpt Agg] Aggregating. Sales: ${sales.length}, CN: ${creditNotes.length}. From: ${fromDate}, To: ${toDate}, Search: "${searchTerm}"`);

    const productQuantities = new Map<string, number>();

    sales.forEach(sale => {
      const saleDate = sale.saleDate; 
      if (!saleDate || !isValid(saleDate) || saleDate.getTime() === 0) return; 

      const isAfterFromDate = !fromDate || saleDate >= startOfDay(fromDate);
      const isBeforeToDate = !toDate || saleDate <= endOfDay(toDate);

      if (isAfterFromDate && isBeforeToDate) {
        (sale.items || []).forEach(item => {
          if (item.productName && typeof item.productName === 'string') {
            const currentQty = productQuantities.get(item.productName) || 0;
            productQuantities.set(item.productName, currentQty + (Number(item.quantity) || 0));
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
            if (item.productName && typeof item.productName === 'string') {
              const currentQty = productQuantities.get(item.productName) || 0;
              productQuantities.set(item.productName, currentQty - (Number(item.quantity) || 0));
            }
          });
        }
      }
    });
    
    let aggregatedArray = Array.from(productQuantities, ([productName, netQuantitySold]) => ({
      productName,
      netQuantitySold
    }));

    if (searchTerm) {
        aggregatedArray = aggregatedArray.filter(p => 
            p.productName.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    
    aggregatedArray.sort((a, b) => a.productName.localeCompare(b.productName));

    console.log(`[NetSales Rpt Agg] Aggregated data points: ${aggregatedArray.length}`);
    return aggregatedArray;

  }, [sales, creditNotes, fromDate, toDate, searchTerm, isOverallLoading]);


  const handleRefresh = () => {
    fetchData(); 
    toast({title: "Refreshed", description: "Net sales report data updated."});
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };
  
  const overallTotalNetQuantitySold = useMemo(() => 
    aggregatedReportData.reduce((sum, p) => sum + p.netQuantitySold, 0),
  [aggregatedReportData]);


  if (isOverallLoading && !isRefreshing && sales.length === 0 && creditNotes.length === 0) {
    return <div className="flex items-center justify-center h-full"><RefreshCw className="h-8 w-8 animate-spin mr-2"/>Loading report data...</div>;
  }

  return (
    <div className="flex flex-col h-full space-y-6">
      <header className="flex items-center justify-between pb-4 border-b">
        <h1 className="text-2xl font-semibold flex items-center">
          <BarChart3 className="mr-3 h-6 w-6" /> Net Sales Quantity Report (by Product Name)
        </h1>
        <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing || isOverallLoading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh Data
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-muted-foreground"/> Date Range Filter</CardTitle>
          <CardDescription>Select a date range to view net sales quantity within that period.</CardDescription>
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
                <p className="text-sm text-muted-foreground">Total Net Quantity Sold (All Products)</p>
                <p className="text-2xl font-bold">{isOverallLoading ? <RefreshCw className="h-5 w-5 animate-spin inline" /> : overallTotalNetQuantitySold.toLocaleString()}</p>
            </div>
             <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">Unique Products Sold</p>
                <p className="text-2xl font-bold">{isOverallLoading ? <RefreshCw className="h-5 w-5 animate-spin inline" /> : aggregatedReportData.length.toLocaleString()}</p>
            </div>
        </CardContent>
      </Card>

      <Card className="flex-grow">
        <CardHeader>
          <CardTitle>Product Sales Performance (Quantity)</CardTitle>
          <CardDescription>
            Net quantity sold (Sales - Returns) for each product name in the selected period.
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {isOverallLoading && aggregatedReportData.length === 0 ? (
                 <TableRow><TableCell colSpan={2} className="h-24 text-center"><RefreshCw className="h-6 w-6 animate-spin inline mr-2"/>Loading and processing data...</TableCell></TableRow>
              ) : !isOverallLoading && aggregatedReportData.length === 0 && (sales.length > 0 || creditNotes.length > 0) && searchTerm ? (
                 <TableRow><TableCell colSpan={2} className="h-24 text-center">No products match your search term &quot;{searchTerm}&quot; for the selected period.</TableCell></TableRow>
              ) : !isOverallLoading && aggregatedReportData.length === 0 && (sales.length > 0 || creditNotes.length > 0) ? (
                 <TableRow><TableCell colSpan={2} className="h-24 text-center">No sales data found for any products in the selected period or matching filters.</TableCell></TableRow>
              ) : !isOverallLoading && sales.length === 0 && creditNotes.length === 0 ? (
                 <TableRow><TableCell colSpan={2} className="h-24 text-center">No sales or credit note data loaded. Check connection.</TableCell></TableRow>
              ) : aggregatedReportData.map((productData) => {
                return (
                  <TableRow key={productData.productName}>
                    <TableCell className="font-medium">{productData.productName}</TableCell>
                    <TableCell className="text-right font-semibold">
                        {productData.netQuantitySold.toLocaleString()}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground">
            Showing <strong>{aggregatedReportData.length}</strong> unique product names based on current filters.
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}

    
