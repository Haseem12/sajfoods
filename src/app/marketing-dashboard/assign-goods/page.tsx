
// src/app/marketing-dashboard/assign-goods/page.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, PackagePlus, Construction } from "lucide-react"; // Ensured PackagePlus is imported
import Link from "next/link";

export default function AssignGoodsPage() {
  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/marketing-dashboard" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Marketing Dashboard</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Assign Goods to Sales Representatives
        </h1>
      </header>
      
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackagePlus className="h-6 w-6 text-primary" /> {/* Ensured PackagePlus is used */}
            Assign Stock (Feature Under Development)
          </CardTitle>
          <CardDescription>
            This section will allow Marketing Managers to assign specific product quantities from the main inventory to individual Sales Representatives for distribution.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-10">
            <Construction className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-semibold text-muted-foreground">
              Functionality Coming Soon
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              The ability to select representatives, choose products, set quantities, and manage assigned stock is currently under development.
            </p>
        </CardContent>
      </Card>
    </div>
  );
}
