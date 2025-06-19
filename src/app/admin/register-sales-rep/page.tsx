
"use client";

// This page is DEPRECATED as Sales Rep registration is now handled by Marketing Managers
// via /marketing-dashboard/register-sales-rep
// It can be safely deleted or kept for Admin-only super-user specific registration if needed in future.

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Copy, Construction } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminRegisterSalesRepPage() {
  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/dashboard" passHref> {/* Or back to Admin dashboard if one exists */}
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Admin: Sales Representative Registration (Moved)
        </h1>
      </header>
      
      <Card className="max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="text-center text-2xl text-primary flex items-center justify-center gap-2">
            <Construction className="h-6 w-6" /> Function Moved
          </CardTitle>
          <CardDescription className="text-center">
            Sales Representative registration is now handled by Marketing Managers.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p>
            Please navigate to the Marketing Dashboard to register new Sales Representatives.
          </p>
          <Link href="/marketing-dashboard/register-sales-rep" passHref>
            <Button className="w-full">Go to Marketing Rep Registration</Button>
          </Link>
           <p className="text-xs text-muted-foreground mt-2">
            This admin page for registration is now deprecated.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
