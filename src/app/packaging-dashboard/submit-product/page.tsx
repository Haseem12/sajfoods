
"use client";

import React, { Suspense } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import ProductStockLogForm from '@/components/products/ProductStockLogForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

function SubmitProductPageContent() {
  const router = useRouter();
  const { toast } = useToast();
  
  const handleSaveSuccess = () => {
    toast({
      title: "Production Yield Submitted",
      description: "The finished goods have been successfully added to the main inventory stock.",
    });
    router.push('/packaging-dashboard');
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
      
      <Card>
        <CardHeader>
          <CardTitle>Record Production Yield</CardTitle>
          <CardDescription>
            Log one or more batches of finished products. This will add the quantities to the main product inventory. The adjustment type will be automatically set to 'PRODUCTION_YIELD'.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <ProductStockLogForm 
              isEditMode={false} 
              onSaveSuccess={handleSaveSuccess}
              defaultAdjustmentType="PRODUCTION_YIELD"
              allowedAdjustmentTypes={['PRODUCTION_YIELD']}
            />
        </CardContent>
      </Card>
    </div>
  );
}

export default function SubmitProductFromPackagingPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-full"><RefreshCw className="h-8 w-8 animate-spin mr-2"/>Loading...</div>}>
      <SubmitProductPageContent />
    </Suspense>
  );
}
