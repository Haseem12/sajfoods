
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Copy } from 'lucide-react';
import LedgerAccountForm from '@/app/ledger-accounts/LedgerAccountForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function RegisterSalesRepPageForMarketing() {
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
        description: `Name: ${text}`,
      });
    }).catch(err => {
      console.error('Failed to copy: ', err);
      toast({
        title: "Copy Failed",
        description: "Could not copy the name.",
        variant: "destructive",
      });
    });
  };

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
              They can now log in using their full name:
            </p>
            <div className="flex items-center justify-center gap-2 p-3 border rounded-md bg-muted text-center">
              <strong className="text-xl font-mono">{newlyCreatedRepName}</strong>
              <Button variant="ghost" size="icon" onClick={() => copyToClipboard(newlyCreatedRepName!)} title="Copy Name">
                <Copy className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Please communicate this to the new Sales Representative. They should enter their full name exactly as shown above to sign in.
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
