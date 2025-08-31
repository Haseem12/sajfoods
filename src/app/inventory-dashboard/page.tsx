
// src/app/inventory-dashboard/page.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Layers, Package, BarChart3, PlusCircle, ListChecks, PackageCheck, History } from "lucide-react";
import Link from "next/link";

export default function InventoryDashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Inventory Dashboard</h1>
      <p className="text-muted-foreground">
        Manage finished goods, approve incoming stock, view levels, and analyze sales performance.
      </p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <ActionCard
          href="/inventory-dashboard/pending-approvals"
          icon={PackageCheck}
          title="Approve Stock"
          description="Accept finished goods submitted from the Packaging department."
        />
         <ActionCard
          href="/products/stock-management/add"
          icon={PlusCircle}
          title="Add/Adjust Stock Manually"
          description="Record new stock additions or manual adjustments for finished goods."
        />
        <ActionCard
          href="/products"
          icon={Package}
          title="Products Catalog"
          description="View and edit all finished goods details and pricing."
        />
        <ActionCard
          href="/products/stock-management"
          icon={Layers}
          title="Product Stock Levels"
          description="Monitor and view current stock levels for finished products."
        />
        <ActionCard
          href="/products/stock-management/log"
          icon={ListChecks}
          title="View Stock Log"
          description="See the history of all stock adjustments for products."
        />
        <ActionCard
          href="/inventory-dashboard/submission-history"
          icon={History}
          title="Submission History"
          description="View and print the history of all submitted products."
        />
        <ActionCard
          href="/products/net-sales-report"
          icon={BarChart3}
          title="Net Sales Report"
          description="Analyze the net quantity of products sold."
        />
      </div>
    </div>
  );
}

interface ActionCardProps {
  href: string;
  icon: React.ElementType;
  title: string;
  description: string;
}

const ActionCard: React.FC<ActionCardProps> = ({ href, icon: Icon, title, description }) => (
  <Card className="hover:shadow-lg transition-shadow">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-lg font-semibold">{title}</CardTitle>
      <Icon className="h-6 w-6 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <p className="text-sm text-muted-foreground mb-4">{description}</p>
      <Link href={href} passHref>
        <Button className="w-full">Go to {title}</Button>
      </Link>
    </CardContent>
  </Card>
);
