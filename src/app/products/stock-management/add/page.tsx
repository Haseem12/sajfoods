
"use client";

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import AddStockLogForm from '@/components/products/AddStockLogForm'; // Renamed form component
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function AddStockPageContent() {
  const searchParams = useSearchParams();
  const productId = searchParams.get('productId');
  const productName = searchParams.get('productName');
  const currentStock = searchParams.get('currentStock');
  const unitOfMeasure = searchParams.get('unit');

  if (!productId || !productName || currentStock === null || unitOfMeasure === null) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-lg font-semibold text-destructive">Missing Product Information</p>
        <p className="text-muted-foreground mb-4">
          Product details (ID, Name, Stock, Unit) are required to add stock. Please go back and try again.
        </p>
        <Link href="/products/stock-management" passHref>
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Stock Management
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/products/stock-management" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Stock Management</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Add Stock for: {decodeURIComponent(productName)}
        </h1>
      </header>
      <Card>
        <CardHeader>
            <CardTitle>Record Stock Addition</CardTitle>
            <CardDescription>
                Log new stock received for <strong>{decodeURIComponent(productName)}</strong> (ID: {productId}).
                Current stock: {currentStock} {decodeURIComponent(unitOfMeasure)}.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <AddStockLogForm 
                productId={productId} 
                productName={decodeURIComponent(productName)} 
                currentStock={Number(currentStock)}
                unitOfMeasure={decodeURIComponent(unitOfMeasure)}
            />
        </CardContent>
      </Card>
    </div>
  );
}

export default function AddStockPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-full"><RefreshCw className="h-8 w-8 animate-spin mr-2"/>Loading...</div>}>
      <AddStockPageContent />
    </Suspense>
  );
}
