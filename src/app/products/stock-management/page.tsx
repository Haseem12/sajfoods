
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, PackagePlus, Layers, Edit, AlertTriangle, CheckCircle2, PlusCircle, CalendarDays, RefreshCw } from 'lucide-react';
import type { Product, Sale, CreditNote, SaleItem as CreditNoteSaleItem } from '@/types'; // Assuming SaleItem can be used for credit note items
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
    // Try to parse ISO string, potentially with space instead of T
    const parsed = parseISO(String(dateString).replace(" ", "T"));
    return isValid(parsed) ? parsed : null;
  }, []);

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);
      setIsLoadingSales(true);
      setIsLoadingCreditNotes(true);
      try {
        const productsRes = await fetch("https://sajfoods.net/busa-api/database/get_products.php");
        if (!productsRes.ok) throw new Error(`Products fetch failed: ${productsRes.status}`);
        const productsData = await productsRes.json();
        if (productsData.success && Array.isArray(productsData.data)) {
          setProducts(productsData.data.map((p: any) => ({
            ...p,
            priceTiers: typeof p.priceTiers === 'string' ? JSON.parse(p.priceTiers || '[]') : (p.priceTiers || []),
            createdAt: parseApiDateString(p.createdAt) || new Date(),
            updatedAt: parseApiDateString(p.updatedAt) || new Date(),
            stock: Number(p.stock || 0),
          })));
        } else {
          toast({ title: "Error", description: productsData.message || "Could not load products.", variant: "destructive" });
          setProducts([]);
        }

        const salesRes = await fetch("https://sajfoods.net/busa-api/database/get_sales.php");
        if (!salesRes.ok) throw new Error(`Sales fetch failed: ${salesRes.status}`);
        const salesData = await salesRes.json();
        if (salesData.success && Array.isArray(salesData.data)) {
          setSales(salesData.data.map((s:any) => ({
            ...s,
            saleDate: parseApiDateString(s.saleDate) || new Date(0), // Use a very old date if invalid to avoid issues
            items: Array.isArray(s.items) ? s.items.map((si:any) => ({...si, quantity: Number(si.quantity || 0)})) : []
          })));
        } else {
          toast({ title: "Error", description: salesData.message || "Could not load sales data.", variant: "destructive" });
          setSales([]);
        }
        setIsLoadingSales(false);

        const creditNotesRes = await fetch("https://sajfoods.net/busa-api/database/get_credit_notes.php");
        if (!creditNotesRes.ok) throw new Error(`Credit Notes fetch failed: ${creditNotesRes.status}`);
        const creditNotesData = await creditNotesRes.json();
        if (creditNotesData.success && Array.isArray(creditNotesData.data)) {
          setCreditNotes(creditNotesData.data.map((cn:any) => ({
            ...cn,
            creditNoteDate: parseApiDateString(cn.creditNoteDate) || new Date(0),
            items: Array.isArray(cn.items) ? cn.items.map((cni:any) => ({...cni, quantity: Number(cni.quantity || 0)})) : (cn.items ? JSON.parse(cn.items) : [])
          })));
        } else {
          toast({ title: "Error", description: creditNotesData.message || "Could not load credit notes.", variant: "destructive" });
          setCreditNotes([]);
        }
        setIsLoadingCreditNotes(false);

      } catch (error: any) {
        console.error("Failed to fetch initial data:", error);
        toast({ title: 'Error Fetching Data', description: error.message || 'Could not load data from the server.', variant: 'destructive' });
        setProducts([]);
        setSales([]);
        setCreditNotes([]);
      } finally {
        setIsLoading(false);
        setIsLoadingSales(false);
        setIsLoadingCreditNotes(false);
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
    if (isLoadingSales || isLoadingCreditNotes) return filteredProducts.map(p => ({...p, netQuantitySoldInPeriod: 0}));

    return filteredProducts.map(product => {
      let totalSoldInPeriod = 0;
      let totalReturnedInPeriod = 0;

      sales.forEach(sale => {
        const saleDate = sale.saleDate; // Already a Date object or an epoch placeholder
        if (!saleDate || !isValid(saleDate) || saleDate.getTime() === 0) return; // Skip invalid/placeholder dates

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
        if (cn.reason === 'Returned Goods' && cn.items) {
          const cnDate = cn.creditNoteDate; // Already a Date object or an epoch placeholder
          if (!cnDate || !isValid(cnDate) || cnDate.getTime() === 0) return;

          const isAfterFromDate = !fromDate || cnDate >= startOfDay(fromDate);
          const isBeforeToDate = !toDate || cnDate <= endOfDay(toDate);

          if (isAfterFromDate && isBeforeToDate) {
            (cn.items || []).forEach((item: CreditNoteSaleItem) => { // Assuming CreditNoteSaleItem is similar to SaleItem
              if (item.productId === product.id) {
                totalReturnedInPeriod += Number(item.quantity || 0);
              }
            });
          }
        }
      });
      const netSold = totalSoldInPeriod - totalReturnedInPeriod;
      return { ...product, netQuantitySoldInPeriod: netSold };
    });
  }, [filteredProducts, sales, creditNotes, fromDate, toDate, isLoadingSales, isLoadingCreditNotes]);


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
              {(isLoadingSales || isLoadingCreditNotes) && productsWithNetSalesData.length === 0 ? (
                 <TableRow><TableCell colSpan={7} className="h-24 text-center"><RefreshCw className="h-6 w-6 animate-spin inline mr-2"/>Loading sales data...</TableCell></TableRow>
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
                      No products found.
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
