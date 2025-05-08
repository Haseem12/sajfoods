
"use client";

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import InvoiceForm from '../InvoiceForm'; // Import the new InvoiceForm
import type { Invoice } from '@/types';
import { mockInvoices } from '@/lib/mockData'; // Import for potentially saving

export default function NewInvoicePage() {
  
  const handleSaveNewInvoice = (invoice: Invoice) => {
    // This is where you'd typically make an API call.
    // For mock data, we'll add to the array.
    // Note: This change is not persistent across page reloads for mock data.
    mockInvoices.push(invoice);
    console.log("New invoice added (mock):", invoice);
    // The InvoiceForm will handle toast and redirection.
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/invoices" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Invoices</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Create New Invoice
        </h1>
      </header>
      
      <InvoiceForm onSave={handleSaveNewInvoice} />
    </div>
  );
}
