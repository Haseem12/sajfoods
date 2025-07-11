
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, ListChecks, PlusCircle, Factory, Milk as MilkIcon } from "lucide-react";
import Link from "next/link";

export default function ProductionDashboardPage() {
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
            <p className="text-xs text-muted-foreground mb-2">Start a new production run, consuming raw materials to create finished goods.</p>
            <Link href="/production/new-batch" passHref className="mt-2 block">
                <Button variant="outline" size="sm" className="w-full">Start New Production Batch</Button>
            </Link>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">View Production History</CardTitle>
            <ListChecks className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Review past production batches, yields, and material consumption.</p>
             <Link href="#" passHref className="mt-2 block">
                <Button variant="outline" size="sm" disabled className="w-full">View Batch History (Coming Soon)</Button>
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
          <CardTitle>Production Workflow</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
            <li><strong>Receive Raw Materials:</strong> Items are received from suppliers via Purchase Orders and added to the <Link href="/store" className="text-primary hover:underline">Store</Link>.</li>
            <li><strong>Record Material Usage:</strong> Raw materials needed for production are logged as 'used' via the <Link href="/store/usage" className="text-primary hover:underline">Material Usage</Link> form, deducting them from store inventory.</li>
            <li><strong>Start Production Batch:</strong> Use the 'Record New Batch' form to document which finished goods were produced from the consumed materials.</li>
            <li><strong>Stock Update:</strong> Upon completing the batch form, the stock levels of the finished goods are automatically increased in the <Link href="/products/stock-management" className="text-primary hover:underline">Product Inventory</Link>.</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
