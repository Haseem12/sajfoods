
// src/app/packaging-dashboard/page.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Warehouse, ClipboardSignature, Package, ListChecks, PackageCheck, History } from "lucide-react";
import Link from "next/link";

export default function PackagingDashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Packaging Dashboard</h1>
      <p className="text-muted-foreground">
        Manage packaging materials, record their usage, and submit finished goods to inventory.
      </p>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <ActionCard
          href="/store"
          icon={Warehouse}
          title="View Store Inventory"
          description="View all raw materials and packaging supplies."
        />
        <ActionCard
          href="/store/usage/new"
          icon={ClipboardSignature}
          title="Record Material Usage"
          description="Log the consumption of packaging materials."
        />
         <ActionCard
          href="/packaging-dashboard/submit-product"
          icon={PackageCheck}
          title="Submit Finished Product"
          description="Submit packaged goods to the main inventory for stocking."
        />
        <ActionCard
          href="/store/usage"
          icon={ListChecks}
          title="View Usage Log"
          description="Review the history of all material usage records."
        />
        <ActionCard
          href="/inventory-dashboard/submission-history"
          icon={History}
          title="Submission History"
          description="View and print the history of all submitted products."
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
