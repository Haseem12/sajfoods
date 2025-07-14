
// src/app/marketing-dashboard/validate-sales/page.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckSquare, Construction } from "lucide-react";
import Link from "next/link";

export default function ValidateSalesPage() {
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
          Validate Sales Transactions
        </h1>
      </header>
      
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-primary" />
            Sales Validation (Feature Under Development)
          </CardTitle>
          <CardDescription>
            This section will allow Marketing Managers to review sales recorded by Sales Representatives and validate or reject them.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-10">
            <Construction className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-semibold text-muted-foreground">
              Functionality Coming Soon
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              The interface to list sales, view details, and approve/reject transactions is currently under development. This will involve backend integration to update sale statuses.
            </p>
        </CardContent>
      </Card>
    </div>
  );
}
