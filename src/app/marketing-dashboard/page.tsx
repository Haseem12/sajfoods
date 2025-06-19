// src/app/marketing-dashboard/page.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, CheckSquare, Users, UserPlus, PackagePlus } from "lucide-react"; // Changed PackageUp to PackagePlus
import Link from "next/link";

export default function MarketingDashboardPage() {
  // In a real app, you would fetch data relevant to the marketing manager
  // e.g., sales awaiting validation, team performance metrics, etc.

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Marketing Manager Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sales for Validation</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div> {/* Placeholder */}
            <p className="text-xs text-muted-foreground">Sales awaiting your approval</p>
            <Link href="/marketing-dashboard/validate-sales" passHref className="mt-2 block">
              <Button variant="outline" size="sm" className="w-full">Validate Sales</Button>
            </Link>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Register New Sales Rep</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Onboard new sales representatives to the system.</p>
            <Link href="/marketing-dashboard/register-sales-rep" passHref className="mt-2 block">
                <Button variant="outline" size="sm" className="w-full">Register Rep</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assign Goods to Reps</CardTitle>
            <PackagePlus className="h-4 w-4 text-muted-foreground" /> {/* Changed PackageUp to PackagePlus */}
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-2">Allocate product stock to sales representatives for distribution.</p>
            <Link href="/marketing-dashboard/assign-goods" passHref className="mt-2 block">
                <Button variant="outline" size="sm" className="w-full">Assign Goods</Button>
            </Link>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sales Rep Performance</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">N/A</div> {/* Placeholder */}
            <p className="text-xs text-muted-foreground">Overview of sales team metrics</p>
             <Link href="#" passHref className="mt-2 block">
                <Button variant="outline" size="sm" disabled className="w-full">View Reports (Coming Soon)</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Market Trends</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">N/A</div> {/* Placeholder */}
            <p className="text-xs text-muted-foreground">Insights from sales data</p>
            <Link href="#" passHref className="mt-2 block">
                <Button variant="outline" size="sm" disabled className="w-full">Analyze Data (Coming Soon)</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Key Responsibilities</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
            <li>Validate sales recorded by Sales Representatives.</li>
            <li>Register and manage Sales Representatives.</li>
            <li>Assign product stock to Sales Representatives.</li>
            <li>Monitor sales performance and market trends.</li>
            <li>Oversee sales team activities and provide guidance.</li>
          </ul>
        </CardContent>
      </Card>
      {/* More sections for sales validation, reports, etc., will be added here */}
    </div>
  );
}
