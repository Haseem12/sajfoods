
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import LedgerAccountForm from '../../LedgerAccountForm';
import type { LedgerAccount } from '@/types';
import { mockLedgerAccounts } from '@/lib/mockData'; // Import for finding and saving

export default function EditLedgerAccountPage() {
  const params = useParams();
  const accountId = params.id as string;
  const [account, setAccount] = useState<LedgerAccount | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (accountId) {
      // Simulate fetching account data
      const foundAccount = mockLedgerAccounts.find(acc => acc.id === accountId);
      setAccount(foundAccount);
      setIsLoading(false);
    }
  }, [accountId]);

  const handleSaveChanges = (updatedAccount: LedgerAccount) => {
    // This is where you'd typically make an API call.
    // For mock data, we'll update the item in the array.
    // Note: This change is not persistent across page reloads for mock data.
    const index = mockLedgerAccounts.findIndex(acc => acc.id === updatedAccount.id);
    if (index !== -1) {
      mockLedgerAccounts[index] = updatedAccount;
    }
    console.log("Ledger account updated (mock):", updatedAccount);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><p>Loading account details...</p></div>;
  }

  if (!account) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="mb-4">Ledger Account not found.</p>
        <Link href="/ledger-accounts" passHref>
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back to Accounts
          </Button>
        </Link>
      </div>
    );
  }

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
          Edit Ledger Account: {account.name}
        </h1>
      </header>
      
      <LedgerAccountForm account={account} onSave={handleSaveChanges} />
    </div>
  );
}
