
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, ListChecks, PlusCircle, Milk as MilkIcon, Truck } from "lucide-react";
import Link from "next/link";

export default function MilkCollectionDashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight flex items-center">
        <MilkIcon className="mr-3 h-7 w-7" />
        Milk Collection Dashboard
      </h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Record New Milk Delivery</CardTitle>
            <PlusCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Log a new delivery of milk from a supplier or collection point.</p>
            <Link href="#" passHref className="mt-2 block">
                <Button variant="outline" size="sm" className="w-full" disabled>Record Delivery (Coming Soon)</Button>
            </Link>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">View Delivery History</CardTitle>
            <ListChecks className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Review past milk deliveries, quantities, and quality checks.</p>
             <Link href="#" passHref className="mt-2 block">
                <Button variant="outline" size="sm" disabled className="w-full">View History (Coming Soon)</Button>
            </Link>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transfer to Production</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Log the transfer of collected milk to the production department's inventory.</p>
            <Link href="#" passHref className="mt-2 block">
                <Button variant="outline" size="sm" disabled className="w-full">Log Transfer (Coming Soon)</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Milk Collection Workflow</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-muted-foreground">
            <li><strong>Record Delivery:</strong> When milk arrives from a collection point or supplier, use the 'Record New Milk Delivery' form. This logs the quantity and source.</li>
            <li><strong>Quality Check:</strong> Perform necessary quality checks on the delivered milk (managed externally or in a future feature).</li>
            <li><strong>Transfer to Production:</strong> Once approved, use the 'Transfer to Production' function. This action will officially add the milk quantity to the <Link href="/store" className="text-primary hover:underline">Store Inventory</Link> under the appropriate "Fresh Cow Milk" item, making it available for production usage.</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
