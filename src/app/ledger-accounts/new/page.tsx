
"use client";

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import LedgerAccountForm from '../LedgerAccountForm';
import type { LedgerAccount } from '@/types';
import { mockLedgerAccounts } from '@/lib/mockData'; // Import for saving

export default function NewLedgerAccountPage() {
  
  const handleSaveNewAccount = (account: LedgerAccount) => {
    // This is where you'd typically make an API call.
    // For mock data, we'll add to the array.
    // Note: This change is not persistent across page reloads for mock data.
    mockLedgerAccounts.push(account);
    console.log("New ledger account added (mock):", account);
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/ledger-accounts" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Ledger Accounts</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Create New Ledger Account
        </h1>
      </header>
      
      <LedgerAccountForm onSave={handleSaveNewAccount} />
    </div>
  );
}
