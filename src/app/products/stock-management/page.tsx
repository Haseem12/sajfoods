
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, PackagePlus, Layers, Edit, AlertTriangle, CheckCircle2, PlusCircle, CalendarDays, RefreshCw } from 'lucide-react';
import type { Product, Sale, CreditNote, SaleItem as CreditNoteSaleItem, ProductCategory, UnitOfMeasure, PriceTier } from '@/types';
import Image from 'next/image';
import AddStockDialog from './AddStockDialog';
import { useToast } from '@/hooks/use-toast';
import { DatePickerComponent } from '@/components/ui/date-picker';
import { format, startOfDay, endOfDay, isValid, parseISO } from 'date-fns';

export default function ProductStockManagementPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSales, setIsLoadingSales] = useState(true);
  const [isLoadingCreditNotes, setIsLoadingCreditNotes] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddStockDialogOpen, setIsAddStockDialogOpen] = useState(false);
  const [selectedProductForStock, setSelectedProductForStock] = useState<Product | null>(null);
  const { toast } = useToast();

  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);

  const parseApiDateString = useCallback((dateString: string | undefined | null | Date): Date | null => {
    if (!dateString) return null;
    if (dateString instanceof Date) {
        return isValid(dateString) ? dateString : null;
    }
    
    const normalizedDateString = String(dateString).replace(" ", "T"); // Handle "YYYY-MM-DD HH:MM:SS"
    let parsed = parseISO(normalizedDateString);

    if (isValid(parsed)) {
        return parsed;
    } else {
        // Attempt to parse "YYYY-MM-DD" directly if ISO parsing failed
        const parts = String(dateString).split('-');
        if (parts.length === 3) {
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed
            const day = parseInt(parts[2].substring(0,2), 10); // Handle potential time part like "DD HH:MM:SS"
            if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
                const directDate = new Date(year, month, day);
                if (isValid(directDate)) return directDate;
            }
        }
        console.warn(`[DateParse StockMngmt] Failed to parse date string: ${dateString}, normalized: ${normalizedDateString}`);
        return null;
    }
  }, []);


  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      setIsLoadingSales(true);
      setIsLoadingCreditNotes(true);
      console.log("[StockMngmt Fetch] Starting initial data fetch...");
      try {
        // Product fetch
        const productsRes = await fetch("https://sajfoods.net/busa-api/database/get_products.php");
        if (!productsRes.ok) {
          const errorText = await productsRes.text().catch(() => `Products fetch failed: ${productsRes.statusText}`);
          console.error("[StockMngmt Fetch Error] Products API non-OK response:", productsRes.status, errorText.substring(0, 500));
          throw new Error(`Products fetch failed: ${productsRes.status} - ${errorText.substring(0,100)}`);
        }
        
        let productsData;
        try {
          productsData = await productsRes.json();
        } catch (jsonError: any) {
           let responseTextForError = "Could not read response body for JSON parse error.";
           try {
             // Re-fetch or clone response if possible to get text, but fetch() response body can be consumed once
             // This is a simplified attempt; in production, server should send proper JSON errors
             // For now, we log the error and that reading response text failed.
             console.error("[StockMngmt Fetch Error] Attempting to read response text after JSON parse failure for products...");
             // const textResponse = await productsRes.text(); // This line will error if body already consumed or not text
             // responseTextForError = textResponse.substring(0, 500);
           } catch (textReadError) {
             console.error("[StockMngmt Fetch Error] Could not read response text after JSON parse failure:", textReadError);
           }
          console.error("[StockMngmt Fetch Error] Products API JSON parse error:", jsonError.message, "Potentially problematic response start:", responseTextForError);
          throw new Error(`Failed to parse product data as JSON: ${jsonError.message}. Check server response format. Response text (partial): ${responseTextForError}`);
        }

        console.log("[StockMngmt Fetch] Raw Products API Response:", productsData);

        if (productsData && productsData.success === true && Array.isArray(productsData.data)) {
          setProducts(productsData.data.map((p: any) => ({
            id: String(p.id || `fallback_prod_${Math.random().toString(36).substring(2, 9)}`),
            name: String(p.name || 'Unnamed Product'),
            description: String(p.description || ''),
            price: Number(p.price || 0),
            costPrice: Number(p.costPrice || 0),
            priceTiers: typeof p.priceTiers === 'string' ? JSON.parse(p.priceTiers || '[]') : (Array.isArray(p.priceTiers) ? p.priceTiers : []),
            productCategory: String(p.productCategory || 'Other Finished Good') as ProductCategory,
            alternateUnits: String(p.alternateUnits || ''),
            pcsPerUnit: Number(p.pcsPerUnit || 0),
            unitOfMeasure: String(p.unitOfMeasure || 'PCS') as UnitOfMeasure,
            litres: Number(p.litres || 0),
            sku: String(p.sku || `SKU_fallback_${Math.random().toString(36).substring(2, 7)}`),
            stock: Number(p.stock || 0),
            lowStockThreshold: Number(p.lowStockThreshold || 0),
            imageUrl: String(p.imageUrl || ''),
            createdAt: parseApiDateString(p.createdAt) || new Date(0), // Fallback to epoch if parsing fails
            updatedAt: parseApiDateString(p.updatedAt) || new Date(0), // Fallback to epoch
          } as Product)));
          console.log("[StockMngmt Fetch] Products successfully processed.");
        } else if (Array.isArray(productsData)) { 
          console.warn("[StockMngmt Fetch] Products API returned a direct array (no 'success' wrapper). Processing items directly.");
          setProducts(productsData.map((p: any) => ({
            id: String(p.id || `fallback_prod_arr_${Math.random().toString(36).substring(2, 9)}`),
            name: String(p.name || 'Unnamed Product (Array)'),
            description: String(p.description || ''),
            price: Number(p.price || 0),
            costPrice: Number(p.costPrice || 0),
            priceTiers: typeof p.priceTiers === 'string' ? JSON.parse(p.priceTiers || '[]') : (Array.isArray(p.priceTiers) ? p.priceTiers : []),
            productCategory: String(p.productCategory || 'Other Finished Good') as ProductCategory,
            alternateUnits: String(p.alternateUnits || ''),
            pcsPerUnit: Number(p.pcsPerUnit || 0),
            unitOfMeasure: String(p.unitOfMeasure || 'PCS') as UnitOfMeasure,
            litres: Number(p.litres || 0),
            sku: String(p.sku || `SKU_fallback_arr_${Math.random().toString(36).substring(2, 7)}`),
            stock: Number(p.stock || 0),
            lowStockThreshold: Number(p.lowStockThreshold || 0),
            imageUrl: String(p.imageUrl || ''),
            createdAt: parseApiDateString(p.createdAt) || new Date(0),
            updatedAt: parseApiDateString(p.updatedAt) || new Date(0),
          } as Product)));
        }
        else {
          console.error("[StockMngmt Fetch Error] Products API response format incorrect or success flag false. Full Response:", productsData);
          toast({ title: "Error Loading Products", description: productsData?.message || "Could not load products: Unexpected data format from server. Check console for details.", variant: "destructive" });
          setProducts([]);
        }

        // Sales fetch
        const salesRes = await fetch("https://sajfoods.net/busa-api/database/get_sales.php");
        if (!salesRes.ok) throw new Error(`Sales fetch failed: ${salesRes.status}`);
        const salesData = await salesRes.json();
        console.log("[StockMngmt Fetch] Raw Sales API Response:", salesData);
        if (salesData.success && Array.isArray(salesData.data)) {
          setSales(salesData.data.map((s:any) => ({
            ...s,
            saleDate: parseApiDateString(s.saleDate) || new Date(0),
            items: Array.isArray(s.items) ? s.items.map((si:any) => ({...si, quantity: Number(si.quantity || 0)})) : []
          })));
        } else {
          console.error("[StockMngmt Fetch Error] Sales API response format incorrect. Response:", salesData);
          toast({ title: "Error Loading Sales", description: salesData.message || "Could not load sales data.", variant: "destructive" });
          setSales([]);
        }
        setIsLoadingSales(false);

        // Credit Notes fetch
        const creditNotesRes = await fetch("https://sajfoods.net/busa-api/database/get_credit_notes.php");
        if (!creditNotesRes.ok) throw new Error(`Credit Notes fetch failed: ${creditNotesRes.status}`);
        const creditNotesData = await creditNotesRes.json();
        console.log("[StockMngmt Fetch] Raw Credit Notes API Response:", creditNotesData);
        if (creditNotesData.success && Array.isArray(creditNotesData.data)) {
          setCreditNotes(creditNotesData.data.map((cn:any) => ({
            ...cn,
            creditNoteDate: parseApiDateString(cn.creditNoteDate) || new Date(0),
            items: Array.isArray(cn.items) ? cn.items.map((cni:any) => ({...cni, quantity: Number(cni.quantity || 0)})) : (typeof cn.items === 'string' && cn.items.trim() !== '' ? JSON.parse(cn.items) : [])
          })));
        } else {
          console.error("[StockMngmt Fetch Error] Credit Notes API response format incorrect. Response:", creditNotesData);
          toast({ title: "Error Loading Credit Notes", description: creditNotesData.message || "Could not load credit notes.", variant: "destructive" });
          setCreditNotes([]);
        }
        setIsLoadingCreditNotes(false);

      } catch (error: any) {
        console.error("[StockMngmt Fetch] Overall fetch error:", error);
        let description = error.message || 'Could not load data from the server.';
        if (error.message && (error.message.toLowerCase().includes("failed to fetch") || error.message.toLowerCase().includes("networkerror"))) {
            description = "Network Error: Could not connect to the server or the server is unresponsive. Please check your internet connection and ensure the server at sajfoods.net is accessible.";
        }
        toast({ title: 'Error Fetching Data', description, variant: 'destructive' });
        setProducts([]);
        setSales([]);
        setCreditNotes([]);
      } finally {
        setIsLoading(false);
        setIsLoadingSales(false); 
        setIsLoadingCreditNotes(false);
        console.log("[StockMngmt Fetch] Initial data fetch attempt completed.");
      }
    };
    fetchInitialData();
  }, [toast, parseApiDateString]);

  const filteredProducts = useMemo(() =>
    products.filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.sku && product.sku.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (product.productCategory && product.productCategory.toLowerCase().includes(searchTerm.toLowerCase()))
    ), [products, searchTerm]);

  const productsWithNetSalesData = useMemo(() => {
    if (isLoadingSales || isLoadingCreditNotes || products.length === 0) {
        console.log("[StockMngmt Calc] Skipping net sales calculation due to loading state or no products.");
        return filteredProducts.map(p => ({...p, netQuantitySoldInPeriod: 0}));
    }
    console.log("[StockMngmt Calc] Recalculating net sales data. Filtered products count:", filteredProducts.length);

    return filteredProducts.map(product => {
      let totalSoldInPeriod = 0;
      let totalReturnedInPeriod = 0;

      sales.forEach(sale => {
        const saleDate = sale.saleDate; 
        if (!saleDate || !isValid(saleDate) || saleDate.getTime() === 0) return; 

        const isAfterFromDate = !fromDate || saleDate >= startOfDay(fromDate);
        const isBeforeToDate = !toDate || saleDate <= endOfDay(toDate);

        if (isAfterFromDate && isBeforeToDate) {
          (sale.items || []).forEach(item => {
            if (item.productId === product.id) {
              totalSoldInPeriod += Number(item.quantity || 0);
            }
          });
        }
      });

      creditNotes.forEach(cn => {
        if (cn.reason === 'Returned Goods' && Array.isArray(cn.items)) {
          const cnDate = cn.creditNoteDate;
          if (!cnDate || !isValid(cnDate) || cnDate.getTime() === 0) return;

          const isAfterFromDate = !fromDate || cnDate >= startOfDay(fromDate);
          const isBeforeToDate = !toDate || cnDate <= endOfDay(toDate);

          if (isAfterFromDate && isBeforeToDate) {
            cn.items.forEach((item: CreditNoteSaleItem) => { 
              if (item.productId === product.id) {
                totalReturnedInPeriod += Number(item.quantity || 0);
              }
            });
          }
        }
      });
      const netSold = totalSoldInPeriod - totalReturnedInPeriod;
      // console.log(`[StockMngmt Calc] Product ${product.name} (ID: ${product.id}): Sold ${totalSoldInPeriod}, Returned ${totalReturnedInPeriod}, Net ${netSold}`);
      return { ...product, netQuantitySoldInPeriod: netSold };
    });
  }, [filteredProducts, sales, creditNotes, fromDate, toDate, isLoadingSales, isLoadingCreditNotes, products.length]);


  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };

  const handleAddStockClick = (product: Product) => {
    setSelectedProductForStock(product);
    setIsAddStockDialogOpen(true);
  };

  const handleConfirmAddStock = async (productId: string, quantityToAdd: number) => {
    const productToUpdate = products.find(p => p.id === productId);
    if (!productToUpdate) return;

    try {
      const response = await fetch('https://sajfoods.net/busa-api/database/update_product_stock.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantityToAdd }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: `HTTP error! status: ${response.status}` }));
        throw new Error(errorData.message || 'Failed to update stock on server.');
      }
      const result = await response.json();

      if (result.success) {
        setProducts(prevProducts =>
          prevProducts.map(p =>
            p.id === productId ? { ...p, stock: result.newStock !== undefined ? result.newStock : p.stock + quantityToAdd, updatedAt: new Date() } : p
          )
        );
        toast({
          title: 'Stock Added',
          description: `${quantityToAdd} units added to "${productToUpdate.name}". New stock: ${result.newStock !== undefined ? result.newStock : productToUpdate.stock + quantityToAdd}.`,
        });
      } else {
        throw new Error(result.message || "Server responded with an error during stock update.");
      }
    } catch (error: any) {
      toast({ title: 'Stock Update Failed', description: error.message || 'Could not update stock.', variant: 'destructive' });
    }
  };
  
  const getStockStatus = (product: Product): { text: string; variant: "default" | "destructive" | "secondary" | "outline"; icon: React.ElementType } => {
    const threshold = product.lowStockThreshold || 10; 
    if (product.stock <= 0) {
      return { text: 'Out of Stock', variant: 'destructive', icon: AlertTriangle };
    }
    if (product.stock <= threshold) {
      return { text: 'Low Stock', variant: 'destructive', icon: AlertTriangle };
    }
    return { text: 'In Stock', variant: 'default', icon: CheckCircle2 };
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><RefreshCw className="h-8 w-8 animate-spin mr-2"/>Loading product stock levels...</div>;
  }

  return (
    <div className="flex flex-col h-full space-y-6">
      <header className="flex items-center justify-between pb-4 border-b">
        <h1 className="text-2xl font-semibold flex items-center">
          <Layers className="mr-2 h-6 w-6" /> Product Stock Management
        </h1>
        <div className="flex items-center gap-2">
           <Link href="/products/new">
            <Button> <PackagePlus className="mr-2 h-4 w-4" /> Add New Product </Button>
          </Link>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Date Filters for Sales Data</CardTitle>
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

      <Card className="flex-grow">
        <CardHeader>
          <CardTitle>Finished Product Stock Levels</CardTitle>
          <CardDescription>View and manage current stock for your finished products. "Net Sold" reflects sales minus returns in the selected period.</CardDescription>
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products by name, SKU, or category..."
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
                <TableHead className="hidden w-[80px] sm:table-cell">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Current Stock</TableHead>
                <TableHead className="text-right">Net Sold (Period)</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(isLoadingSales || isLoadingCreditNotes) && productsWithNetSalesData.length === 0 && products.length > 0 ? (
                 <TableRow><TableCell colSpan={7} className="h-24 text-center"><RefreshCw className="h-6 w-6 animate-spin inline mr-2"/>Loading sales and returns data...</TableCell></TableRow>
              ) : productsWithNetSalesData.length > 0 ? productsWithNetSalesData.map((product) => {
                const stockStatus = getStockStatus(product);
                return (
                  <TableRow key={product.id}>
                    <TableCell className="hidden sm:table-cell">
                      {product.imageUrl ? (
                         <Image
                          alt={product.name}
                          className="aspect-square rounded-md object-cover"
                          data-ai-hint="product image"
                          height="48"
                          src={product.imageUrl}
                          width="48"
                        />
                      ) : (
                        <div className="aspect-square rounded-md bg-muted flex items-center justify-center text-xs text-muted-foreground h-12 w-12">
                          No Img
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell className="text-right font-semibold">{product.stock}</TableCell>
                    <TableCell className="text-right">
                        {product.netQuantitySoldInPeriod ?? (isLoadingSales || isLoadingCreditNotes ? <span className="text-xs italic">Calculating...</span> : 'N/A')}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={stockStatus.variant} className="flex items-center justify-center gap-1">
                        <stockStatus.icon className="h-3.5 w-3.5" />
                        {stockStatus.text}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center space-x-1">
                      <Button size="sm" variant="outline" onClick={() => handleAddStockClick(product)}>
                        <PlusCircle className="mr-1 h-3.5 w-3.5" /> Add
                      </Button>
                      <Link href={`/products/${product.id}/edit`} passHref>
                        <Button size="sm" variant="ghost"><Edit className="mr-1 h-3.5 w-3.5"/>Edit</Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              }) : (
                 <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No products found matching your criteria.
                    </TableCell>
                  </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground">
            Showing <strong>{productsWithNetSalesData.length}</strong> of <strong>{products.length}</strong> products.
          </div>
        </CardFooter>
      </Card>
      <AddStockDialog
        isOpen={isAddStockDialogOpen}
        onOpenChange={setIsAddStockDialogOpen}
        product={selectedProductForStock}
        onAddStock={handleConfirmAddStock}
      />
    </div>
  );
}
 
// Reminder for backend changes in save_credit_note.php:
// When a credit note with reason 'Returned Goods' is saved,
// the PHP script should iterate through its items and
// for each item, *increase* the stock of the corresponding
// product ID in the 'products' table by the returned quantity.
// This should be done transactionally. Example:
//
// if ($data->reason === 'Returned Goods' && isset($data->items) && is_array($data->items)) {
//   $conn->begin_transaction();
//   try {
//     $stmtUpdateStock = $conn->prepare("UPDATE products SET stock = stock + ?, updatedAt = NOW() WHERE id = ?");
//     foreach ($data->items as $item) {
//       $returnedQuantity = (float)$item->quantity;
//       $productIdToUpdate = $item->productId;
//       $stmtUpdateStock->bind_param("ds", $returnedQuantity, $productIdToUpdate);
//       if (!$stmtUpdateStock->execute()) {
//         throw new Exception("Stock update failed for product " . $productIdToUpdate);
//       }
//     }
//     $stmtUpdateStock->close();
//     $conn->commit();
//   } catch (Exception $e) {
//     $conn->rollback();
//     // Log error and potentially inform client of partial success (CN saved, stock not updated)
//   }
// }
