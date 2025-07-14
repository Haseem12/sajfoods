
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UserPlus, Construction } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// This page is now deprecated because user management is handled client-side in src/lib/users.ts
// The functionality to create users via API is removed.

export default function RegisterSalesRepPage() {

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
          Register New Sales Representative
        </h1>
      </header>
      
      <div className="max-w-md mx-auto w-full">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 justify-center text-primary">
                <Construction className="h-6 w-6"/>
                Functionality Changed
              </CardTitle>
              <CardDescription className="text-center">
                User management is now handled directly within the application code.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-2">
              <p>
                To add a new Sales Representative, please ask the system administrator to update the user list in the file:
              </p>
               <pre className="p-2 bg-muted rounded-md text-sm font-mono">
                src/lib/users.ts
              </pre>
               <p className="text-xs text-muted-foreground mt-2">
                This page is now for informational purposes only.
              </p>
            </CardContent>
          </Card>
      </div>
    </div>
  );
}
