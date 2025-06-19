// src/app/sales-rep-dashboard/page.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShoppingCart, UserCircle, Layers, FileText, PackagePlus, BarChartHorizontalBig } from "lucide-react";
import Link from "next/link";

export default function SalesRepDashboardPage() {
  // In a real app, fetch data specific to this sales rep:
  // - Their assigned stock, recent sales, pending distributions, etc.
  const assignedStock = 0; // Placeholder
  const canDistribute = assignedStock > 0;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Sales Representative Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Record New Sale</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Link href="/sales/new" passHref> {/* Assuming reps use the general new sale page */}
              <Button className="w-full mt-2">Record Sale</Button>
            </Link>
             <p className="text-xs text-muted-foreground mt-1">Create a new sales transaction.</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Assigned Stock</CardTitle>
            <Layers className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{assignedStock} units</div> {/* Placeholder */}
            <p className="text-xs text-muted-foreground">Stock assigned to you for distribution.</p>
             <Link href="#" passHref className="mt-2">
                <Button variant="outline" size="sm" disabled>View Stock Details (Coming Soon)</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Distribute Goods</CardTitle>
            <PackagePlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             <Link href="#" passHref className="mt-2">
                <Button className="w-full" disabled={!canDistribute}>Initiate Distribution (Coming Soon)</Button>
            </Link>
            {!canDistribute && <p className="text-xs text-destructive mt-1">No stock assigned for distribution.</p>}
            {canDistribute && <p className="text-xs text-muted-foreground mt-1">Distribute your assigned stock for orders.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Sales & Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             <Link href="#" passHref className="mt-2">
                <Button variant="outline" size="sm" disabled>View My Sales (Coming Soon)</Button>
            </Link>
             <p className="text-xs text-muted-foreground mt-1">Track your sales records and generated invoices.</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Distribution Reports</CardTitle>
            <BarChartHorizontalBig className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             <Link href="#" passHref className="mt-2">
                <Button variant="outline" size="sm" disabled>View Reports (Coming Soon)</Button>
            </Link>
             <p className="text-xs text-muted-foreground mt-1">See reports on goods you have distributed.</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Profile</CardTitle>
            <UserCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             <Link href="#" passHref className="mt-2">
                <Button variant="outline" size="sm" disabled>View Profile (Coming Soon)</Button>
            </Link>
             <p className="text-xs text-muted-foreground mt-1">View and manage your profile information.</p>
          </CardContent>
        </Card>
      </div>
      {/* More sections for Sales Rep specific tasks */}
    </div>
  );
}
