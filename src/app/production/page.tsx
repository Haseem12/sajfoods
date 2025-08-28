
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, ListChecks, PlusCircle, Factory, CheckSquare, TestTube2, AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format, parseISO, isValid } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import type { RawMaterialUsageLog } from '@/types';

export default function ProductionDashboardPage() {
  const [batches, setBatches] = useState<RawMaterialUsageLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchBatches = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('https://sajfoods.net/busa-api/database/get_production_batches.php');
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch production batches: ${errorText}`);
      }
      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        setBatches(data.data.map((b: any) => ({
            ...b,
            usageDate: parseISO(b.usageDate),
        })));
      } else {
        setBatches([]);
        toast({
          title: "Info",
          description: data.message || "No production batches found.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const formatDateSafe = (dateInput: Date | string) => {
    const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    return isValid(date) ? format(date, 'PP') : 'Invalid Date';
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight flex items-center">
        <Factory className="mr-3 h-7 w-7" />
        Production Dashboard
      </h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Record New Batch</CardTitle>
            <PlusCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Start a new production run, consuming raw materials from the store.</p>
            <Link href="/production/new-batch" passHref className="mt-2 block">
                <Button variant="outline" size="sm" className="w-full">Start New Production Batch</Button>
            </Link>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quality Assurance</CardTitle>
            <TestTube2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Review and validate incoming milk deliveries from collection points.</p>
             <Link href="/production/quality-assurance" passHref className="mt-2 block">
                <Button variant="outline" size="sm" className="w-full">Go to QA Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Production Reports</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Analyze production efficiency, yields, and variance reports.</p>
            <Link href="#" passHref className="mt-2 block">
                <Button variant="outline" size="sm" disabled className="w-full">View Reports (Coming Soon)</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>Recent Production Material Consumptions</CardTitle>
          <CardDescription>Overview of recent production runs showing consumed materials.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
             <div className="flex items-center justify-center h-24">
                <RefreshCw className="h-6 w-6 animate-spin text-primary" />
                <span className="ml-2">Loading batches...</span>
            </div>
          ) : (
            <Table>
              <TableHeader><TableRow>
                  <TableHead>Batch ID</TableHead>
                  <TableHead>Production Date</TableHead>
                  <TableHead>Material Consumed</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Notes</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {batches.length > 0 ? batches.map((batch, index) => (
                  <TableRow key={batch.id}>
                    <TableCell className="font-medium">{(batch as any).batchId}</TableCell>
                    <TableCell>{formatDateSafe(batch.usageDate)}</TableCell>
                    <TableCell>{batch.rawMaterialName}</TableCell>
                    <TableCell className="text-right">{batch.quantityUsed} {batch.unitOfMeasure}</TableCell>
                    <TableCell className="max-w-md truncate" title={batch.notes}>{batch.notes || '-'}</TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                      No production batches found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <CardTitle>Production Workflow</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
            <li><strong>Receive Materials:</strong> Raw materials are received into the <Link href="/store" className="text-primary hover:underline">Store</Link>. Milk is logged via <Link href="/milk-collection" className="text-primary hover:underline">Milk Collection</Link>.</li>
            <li><strong>Start Production Batch:</strong> Use the 'Record New Batch' form to log which raw materials are being consumed for a production run. This deducts them from store inventory.</li>
            <li><strong>Package Finished Goods:</strong> Once production is complete, go to the <Link href="/packaging-dashboard" className="text-primary hover:underline">Packaging Dashboard</Link> to log the final produced quantity (yield).</li>
            <li><strong>Stock Update:</strong> Submitting the packaged goods adds the final quantity to the main <Link href="/products/stock-management" className="text-primary hover:underline">Finished Goods Inventory</Link>.</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
