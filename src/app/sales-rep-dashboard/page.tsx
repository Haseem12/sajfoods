
// src/app/sales-rep-dashboard/page.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Layers, FileText, PackagePlus, BarChartHorizontalBig, UserCircle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// In a real app, fetch data specific to this sales rep:
// e.g., their assigned stock count.
const assignedStockCount = 0; // Placeholder for assigned stock quantity
const canDistribute = assignedStockCount > 0;

interface DashboardActionItemProps {
  href: string;
  icon: React.ElementType;
  label: string;
  disabled?: boolean;
  badgeText?: string;
  badgeVariant?: "default" | "destructive" | "secondary" | "outline";
}

const ActionItem: React.FC<DashboardActionItemProps> = ({ href, icon: Icon, label, disabled, badgeText, badgeVariant }) => (
  <Link href={disabled ? "#" : href} passHref legacyBehavior>
    <a
      className={cn(
        "flex flex-col items-center justify-center p-6 space-y-2 rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow",
        "aspect-square focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        disabled ? "opacity-50 cursor-not-allowed bg-muted/50 hover:shadow-sm" : "hover:bg-accent hover:text-accent-foreground"
      )}
      aria-disabled={disabled}
      onClick={(e) => { if (disabled) e.preventDefault(); }}
    >
      <Icon className="h-12 w-12 text-primary" />
      <span className="text-sm font-medium text-center">{label}</span>
      {badgeText && (
        <div className={cn(
          "absolute top-2 right-2 px-2 py-0.5 text-xs font-semibold rounded-full",
          badgeVariant === "destructive" ? "bg-destructive text-destructive-foreground" :
          badgeVariant === "secondary" ? "bg-secondary text-secondary-foreground" :
          "bg-primary text-primary-foreground"
        )}>
          {badgeText}
        </div>
      )}
    </a>
  </Link>
);

export default function SalesRepDashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Sales Representative Dashboard</h1>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        <ActionItem
          href="/sales-rep-dashboard/distribute"
          icon={PackagePlus}
          label="Distribute Goods"
          disabled={!canDistribute}
          badgeText={!canDistribute ? "No Stock" : undefined}
          badgeVariant={!canDistribute ? "destructive" : undefined}
        />
        <ActionItem
          href="/sales-rep-dashboard/my-stock"
          icon={Layers}
          label="My Assigned Stock"
          badgeText={`${assignedStockCount} units`}
        />
        <ActionItem
          href="/invoices" // SalesReps can view invoices
          icon={FileText}
          label="My Invoices"
        />
        <ActionItem
          href="/sales-rep-dashboard/reports"
          icon={BarChartHorizontalBig}
          label="Distribution Reports"
          disabled // Coming soon
        />
        <ActionItem
          href="/sales-rep-dashboard/profile"
          icon={UserCircle}
          label="My Profile"
          disabled // Coming soon
        />
      </div>

      {!canDistribute && (
         <div className="mt-6 p-4 bg-yellow-50 border-l-4 border-yellow-400 text-yellow-700 rounded-md shadow-sm">
            <h3 className="font-medium">No Stock for Distribution</h3>
            <p className="text-sm">You currently have no stock assigned for distribution. The "Distribute Goods" feature is disabled.</p>
         </div>
      )}
      
      {/* You can add more sections or informational components here if needed */}
    </div>
  );
}
