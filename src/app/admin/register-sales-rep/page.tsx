
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Copy } from 'lucide-react';
import LedgerAccountForm from '@/app/ledger-accounts/LedgerAccountForm'; // Corrected path
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function RegisterSalesRepPage() {
  const [newlyCreatedRepId, setNewlyCreatedRepId] = useState<string | null>(null);
  const [newlyCreatedRepName, setNewlyCreatedRepName] = useState<string | null>(null);
  const { toast } = useToast();

  const handleRepRegistrationSuccess = (accountId: string, accountName: string) => {
    setNewlyCreatedRepId(accountId);
    setNewlyCreatedRepName(accountName);
    // Toast for success is already handled by LedgerAccountForm, but we can add a specific one here too if desired.
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Copied to Clipboard!",
        description: `User ID: ${text}`,
      });
    }).catch(err => {
      console.error('Failed to copy: ', err);
      toast({
        title: "Copy Failed",
        description: "Could not copy User ID.",
        variant: "destructive",
      });
    });
  };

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
          Register New Sales Representative
        </h1>
      </header>
      
      {!newlyCreatedRepId ? (
        <LedgerAccountForm
          onSaveSuccess={handleRepRegistrationSuccess}
          registrationMode="salesRep" 
        />
      ) : (
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="text-center text-2xl text-green-600">Sales Rep Registered!</CardTitle>
            <CardDescription className="text-center">
              Sales Representative "{newlyCreatedRepName}" has been created.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-lg text-center">
              Their User ID for login is:
            </p>
            <div className="flex items-center justify-center gap-2 p-3 border rounded-md bg-muted text-center">
              <strong className="text-xl font-mono">{newlyCreatedRepId}</strong>
              <Button variant="ghost" size="icon" onClick={() => copyToClipboard(newlyCreatedRepId!)} title="Copy User ID">
                <Copy className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Please communicate this User ID to the new Sales Representative.
            </p>
            <p className="text-xs text-destructive text-center mt-2 p-2 border border-destructive/50 rounded-md">
              <strong>Important:</strong> For this user to log in with the current system, their details 
              (ID: "{newlyCreatedRepId}", Name: "{newlyCreatedRepName}", Role: 'SalesRep') 
              must be manually added to the `mockUsers` array in the `src/lib/users.ts` file by a developer.
            </p>
            <Button onClick={() => { setNewlyCreatedRepId(null); setNewlyCreatedRepName(null); }} className="w-full mt-4">
              Register Another Sales Rep
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
