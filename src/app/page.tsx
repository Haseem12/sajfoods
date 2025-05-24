
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { DollarSign, ShoppingCart, FileText, Package, Users, TrendingUp, Activity, BookUser, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";
import type { Sale, Invoice, Product as ProductType } from '@/types';
import { format, parseISO, isValid } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface DashboardActivity {
  id: string;
  date: Date;
  type: 'Sale' | 'Invoice'; // Removed 'Product Added' for now
  title: string;
  subtitle: string;
  amount?: number;
  icon: React.ElementType;
  iconColorClass: string;
  link?: string;
}

export default function DashboardPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [products, setProducts] = useState<ProductType[]>([]);
  const [recentActivities, setRecentActivities] = useState<DashboardActivity[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [salesRes, invoicesRes, productsRes] = await Promise.all([
          fetch('https://sajfoods.net/busa-api/database/get_sales.php'),
          fetch('https://sajfoods.net/busa-api/database/get_invoices.php'),
          fetch('https://sajfoods.net/busa-api/database/get_products.php')
        ]);

        if (!salesRes.ok) throw new Error(`Sales fetch failed: ${salesRes.statusText}`);
        if (!invoicesRes.ok) throw new Error(`Invoices fetch failed: ${invoicesRes.statusText}`);
        if (!productsRes.ok) throw new Error(`Products fetch failed: ${productsRes.statusText}`);

        const salesData = await salesRes.json();
        const invoicesData = await invoicesRes.json();
        const productsData = await productsRes.json();

        if (salesData.success && Array.isArray(salesData.data)) {
          setSales(salesData.data.map((s: any) => ({
            ...s,
            saleDate: s.saleDate ? (isValid(parseISO(s.saleDate.replace(" ", "T"))) ? parseISO(s.saleDate.replace(" ", "T")) : new Date()) : new Date(),
            createdAt: s.createdAt ? (isValid(parseISO(s.createdAt.replace(" ", "T"))) ? parseISO(s.createdAt.replace(" ", "T")) : new Date()) : new Date(),
          })));
        } else {
          console.warn("Failed to fetch sales or data format incorrect:", salesData.message);
          setSales([]);
        }

        if (invoicesData.success && Array.isArray(invoicesData.data)) {
          setInvoices(invoicesData.data.map((i: any) => ({
            ...i,
            issueDate: i.issueDate ? (isValid(parseISO(i.issueDate.replace(" ", "T"))) ? parseISO(i.issueDate.replace(" ", "T")) : new Date()) : new Date(),
            createdAt: i.createdAt ? (isValid(parseISO(i.createdAt.replace(" ", "T"))) ? parseISO(i.createdAt.replace(" ", "T")) : new Date()) : new Date(),
          })));
        } else {
          console.warn("Failed to fetch invoices or data format incorrect:", invoicesData.message);
          setInvoices([]);
        }
        
        // Products endpoint might return a direct array or an object with a data property
        if (Array.isArray(productsData)) {
            setProducts(productsData.map((p: any) => ({
                ...p,
                createdAt: p.createdAt ? (isValid(parseISO(p.createdAt.replace(" ", "T"))) ? parseISO(p.createdAt.replace(" ", "T")) : new Date()) : new Date(),
                 priceTiers: typeof p.priceTiers === 'string' ? JSON.parse(p.priceTiers || '[]') : (p.priceTiers || [])
            })));
        } else if (productsData.success && Array.isArray(productsData.data)) {
            setProducts(productsData.data.map((p: any) => ({
                ...p,
                createdAt: p.createdAt ? (isValid(parseISO(p.createdAt.replace(" ", "T"))) ? parseISO(p.createdAt.replace(" ", "T")) : new Date()) : new Date(),
                priceTiers: typeof p.priceTiers === 'string' ? JSON.parse(p.priceTiers || '[]') : (p.priceTiers || [])
            })));
        } else {
          console.warn("Failed to fetch products or data format incorrect:", productsData.message);
          setProducts([]);
        }

      } catch (err: any) {
        setError(err.message || "Failed to fetch dashboard data.");
        toast({ title: "Error", description: err.message || "Could not load dashboard data.", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [toast]);

  const summaryStats = useMemo(() => {
    const totalRevenue = sales
      .filter(s => s.status === 'Completed')
      .reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0);
    
    const totalSalesCount = sales.length;

    const pendingInvoicesCount = invoices.filter(
      i => i.status === 'Draft' || i.status === 'Sent' || i.status === 'Overdue'
    ).length;

    const lowStockItemsCount = products.filter(
      p => (Number(p.stock) || 0) <= (Number(p.lowStockThreshold) || 0)
    ).length;

    return {
      totalRevenue,
      totalSales: totalSalesCount,
      pendingInvoices: pendingInvoicesCount,
      lowStockItems: lowStockItemsCount,
    };
  }, [sales, invoices, products]);
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  useEffect(() => {
    if (isLoading || error) return; // Don't process activities if loading or error

    const salesActivities: DashboardActivity[] = sales.map(s => ({
      id: `sale-${s.id}`,
      date: new Date(s.createdAt || s.saleDate), 
      type: 'Sale',
      title: `Sale #${s.id.split('_')[1] || s.id}`,
      subtitle: `Customer: ${s.customer?.name || 'N/A'}`,
      amount: Number(s.totalAmount) || 0,
      icon: ShoppingCart,
      iconColorClass: 'text-green-500',
      link: `/sales/${s.id}`
    }));

    const invoiceActivities: DashboardActivity[] = invoices.map(i => ({
      id: `invoice-${i.id}`,
      date: new Date(i.createdAt || i.issueDate),
      type: 'Invoice',
      title: `Invoice ${i.invoiceNumber}`,
      subtitle: `Status: ${i.status}`,
      amount: Number(i.totalAmount) || 0,
      icon: FileText,
      iconColorClass: 'text-blue-500',
      link: `/invoices/${i.id}`
    }));

    // "Product Added" activities are removed as they relied on mockProducts.
    // To add them back dynamically, you'd need an endpoint for recent product additions.

    const combined = [...salesActivities, ...invoiceActivities]
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, 5); 

    setRecentActivities(combined);
  }, [sales, invoices, isLoading, error]);


  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <RefreshCw className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading dashboard data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <AlertCircle className="h-10 w-10 text-destructive mb-4" />
        <p className="text-lg font-semibold text-destructive">Failed to load dashboard data</p>
        <p className="text-muted-foreground mb-4">{error}</p>
        <Button onClick={() => { setIsLoading(true); useEffect(() => { /* Re-trigger fetch */ }, [isLoading]); }}>
          <RefreshCw className="mr-2 h-4 w-4" /> Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue (Completed Sales)</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summaryStats.totalRevenue)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales Recorded</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{summaryStats.totalSales}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summaryStats.pendingInvoices}</div>
            <p className="text-xs text-muted-foreground">Requiring attention</p>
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
              <Button className="w-full col-span-2 sm:col-span-1">
                <BookUser className="mr-2 h-4 w-4" /> Manage Accounts
              </Button>
            </Link>
             <Link href="/activities" passHref>
              <Button className="w-full col-span-2 sm:col-span-1">
                <Activity className="mr-2 h-4 w-4" /> View All Activities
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
            {recentActivities.length > 0 ? (
              <ul className="space-y-3">
                {recentActivities.map((activity) => (
                  <li key={activity.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <activity.icon className={cn("h-5 w-5", activity.iconColorClass)} />
                      <div>
                        <p className="font-medium">
                          {activity.link ? <Link href={activity.link} className="hover:underline">{activity.title}</Link> : activity.title}
                        </p>
                        <p className="text-sm text-muted-foreground">{activity.subtitle}</p>
                      </div>
                    </div>
                    <div className="text-right">
                        {activity.amount !== undefined && (
                            <span className="text-sm font-semibold">{formatCurrency(activity.amount)}</span>
                        )}
                        <p className="text-xs text-muted-foreground">{format(activity.date, 'PP')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No recent sales or invoice activities found.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
