"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DatePickerComponent } from '@/components/ui/date-picker';
import { ArrowLeft, RefreshCw, PackageCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Product } from '@/types';
import { format } from 'date-fns';

export default function SubmitProductPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [submissionNumber, setSubmissionNumber] = useState(`SUB-${Date.now().toString().slice(-6)}`);
  const [submissionDate, setSubmissionDate] = useState<Date | undefined>(new Date());
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState<number>(0);
  const [notes, setNotes] = useState('');
  
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Fetch available products
  useEffect(() => {
    setIsLoadingProducts(true);
    fetch('https://sajfoods.net/busa-api/database/get_products.php')
      .then(res => res.ok ? res.json() : Promise.reject('Failed to fetch products'))
      .then(data => {
        let productsToSet: Product[] = [];
        if (data.success && Array.isArray(data.data)) {
          productsToSet = data.data;
        } else if (Array.isArray(data)) {
          productsToSet = data;
        }
        setAvailableProducts(productsToSet);
      })
      .catch(() => 
        toast({ 
          title: "Fetch Error", 
          description: "Could not load finished products.", 
          variant: "destructive" 
        })
      )
      .finally(() => setIsLoadingProducts(false));
  }, [toast]);

  // Handle product selection
  const handleProductSelect = (id: string) => {
    const product = availableProducts.find(p => p.id === id) || null;
    setSelectedProduct(product);

    if (product) {
      console.log("Selected Product ID:", product.id);
      console.log("Selected Product Name:", product.name);
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    if (!submissionDate || !selectedProduct || quantity <= 0) {
        toast({
            title: "Validation Error",
            description: "Please fill all required fields: Date, Product, and a positive Quantity.",
            variant: "destructive"
        });
        setIsLoading(false);
        return;
    }

    const payload = {
        items: [{
            logNumber: submissionNumber,
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            quantityAdjusted: Number(quantity),
            adjustmentType: 'PENDING_APPROVAL', 
            adjustmentDate: format(submissionDate, "yyyy-MM-dd HH:mm:ss"),
            notes: `Submitted from Packaging. ${notes || ''}`.trim(),
            previousStock: Number(selectedProduct.stock),
            newStock: Number(selectedProduct.stock), 
        }]
    };
    
    try {
        const response = await fetch('https://sajfoods.net/busa-api/database/save_product_stock_log_batch.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server error: ${response.status} - ${errorText}`);
        }

        const result = await response.json();
        if (result.success) {
            toast({
                title: "Product Submitted",
                description: `${quantity} units of ${selectedProduct.name} have been submitted to inventory for approval.`,
            });
            router.push('/packaging-dashboard'); 
        } else {
            throw new Error(result.message || "Failed to submit stock. Please try again.");
        }
    } catch (error: any) {
        toast({ title: "Submission Failed", description: error.message, variant: "destructive" });
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/packaging-dashboard" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Packaging Dashboard</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Submit Finished Goods to Inventory
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Submission Details</CardTitle>
            <CardDescription>
              Log a batch of finished products ready to be moved into main inventory. 
              This will await acceptance from the Inventory department.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="submissionNumber">Submission ID</Label>
                <Input id="submissionNumber" value={submissionNumber} onChange={e => setSubmissionNumber(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="submissionDate">Submission Date <span className="text-destructive">*</span></Label>
                <DatePickerComponent date={submissionDate} setDate={setSubmissionDate} />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
               <div>
                  <Label htmlFor="productId">Product <span className="text-destructive">*</span></Label>
                  <Select 
                    value={selectedProduct?.id} 
                    onValueChange={handleProductSelect} 
                    required 
                    disabled={isLoadingProducts}
                  >
                    <SelectTrigger>
                        <SelectValue placeholder={isLoadingProducts ? "Loading products..." : "Select a product..."}/>
                    </SelectTrigger>
                    <SelectContent>
                        {availableProducts.map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} ({p.sku})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
               </div>
                <div>
                    <Label htmlFor="quantity">Quantity (PCS) <span className="text-destructive">*</span></Label>
                    <Input 
                      id="quantity" 
                      type="number" 
                      min="1" 
                      step="1" 
                      value={quantity} 
                      onChange={e => setQuantity(parseInt(e.target.value) || 0)} 
                      required 
                    />
                </div>
            </div>
            
            <div>
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea 
                id="notes" 
                value={notes} 
                onChange={(e) => setNotes(e.target.value)} 
                placeholder="e.g., Batch number, production details..."
              />
            </div>

          </CardContent>
          <CardFooter className="flex justify-end">
             <Button type="submit" disabled={isLoading || isLoadingProducts}>
                {isLoading 
                  ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin"/> Submitting...</> 
                  : <><PackageCheck className="mr-2 h-4 w-4"/>Submit for Approval</>}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
