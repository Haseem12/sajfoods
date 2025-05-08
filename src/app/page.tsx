
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { DollarSign, ShoppingCart, FileText, Package, Users, TrendingUp, Activity, BookUser } from "lucide-react";

export default function DashboardPage() {
  // These would typically come from data fetching
  const summaryStats = {
    totalRevenue: 12530075.50, // Adjusted for Naira scale
    totalSales: 152,
    pendingInvoices: 12,
    lowStockItems: 3,
  };
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            {/* Using DollarSign icon as a generic currency symbol, as Lucide might not have a specific Naira icon */}
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summaryStats.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">+20.1% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{summaryStats.totalSales}</div>
            <p className="text-xs text-muted-foreground">+180.1% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summaryStats.pendingInvoices}</div>
            <p className="text-xs text-muted-foreground">Due soon</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summaryStats.lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Needs reordering</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Get started with common tasks.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Link href="/sales/new" passHref>
              <Button className="w-full">
                <ShoppingCart className="mr-2 h-4 w-4" /> New Sale
              </Button>
            </Link>
            <Link href="/invoices/new" passHref>
              <Button className="w-full">
                <FileText className="mr-2 h-4 w-4" /> New Invoice
              </Button>
            </Link>
            <Link href="/products/new" passHref>
              <Button className="w-full">
                <Package className="mr-2 h-4 w-4" /> Add Product
              </Button>
            </Link>
            <Link href="/ledger-accounts/new" passHref>
               <Button className="w-full">
                <Users className="mr-2 h-4 w-4" /> Add Ledger Account
              </Button>
            </Link>
            <Link href="/ledger-accounts" passHref>
              <Button className="w-full col-span-2 sm:col-span-1"> {/* Adjust col-span for responsiveness */}
                <BookUser className="mr-2 h-4 w-4" /> Manage Accounts
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Overview of recent transactions.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium">Sale #S00234</p>
                    <p className="text-sm text-muted-foreground">Customer: John Doe</p>
                  </div>
                </div>
                <span className="text-sm font-semibold">{formatCurrency(45990.00)}</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="font-medium">Invoice #INV-0123</p>
                    <p className="text-sm text-muted-foreground">Status: Sent</p>
                  </div>
                </div>
                <span className="text-sm font-semibold">{formatCurrency(102500.00)}</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-orange-500" />
                   <div>
                    <p className="font-medium">Product Added</p>
                    <p className="text-sm text-muted-foreground">Berry Blast Yogurt</p>
                  </div>
                </div>
                <span className="text-sm text-muted-foreground">2 hours ago</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
