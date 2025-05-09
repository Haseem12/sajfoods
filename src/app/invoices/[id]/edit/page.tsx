
"use client";

// Removed Firebase imports, using mock data
// import { useDocumentData } from 'react-firebase-hooks/firestore';
// import { doc, setDoc } from 'firebase/firestore';
// import { db } from '@/lib/firebase';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import InvoiceForm from '../../InvoiceForm';
import type { Invoice } from '@/types';
import { mockInvoices, mockLedgerAccounts } from '@/lib/mockData'; // Use mockInvoices

export default function EditInvoicePage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;
  const [invoice, setInvoice] = useState<Invoice | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (invoiceId) {
      // Simulate fetching from mock data
      const foundInvoice = mockInvoices.find(inv => inv.id === invoiceId);
      if (foundInvoice) {
        // Ensure customer name is populated if only ID exists (for mock data consistency)
        if (!foundInvoice.customer.name && foundInvoice.customer.id) {
          const customerAccount = mockLedgerAccounts.find(acc => acc.id === foundInvoice.customer.id);
          setInvoice({
            ...foundInvoice,
            customer: {
              ...foundInvoice.customer,
              name: customerAccount?.name || 'Unknown Customer'
            }
          });
        } else {
          setInvoice(foundInvoice);
        }
      }
      setIsLoading(false);
    }
  }, [invoiceId]);

  const handleSaveChanges = (updatedInvoice: Invoice) => {
    // For mock data, update the item in the mockInvoices array
    const index = mockInvoices.findIndex(inv => inv.id === updatedInvoice.id);
    if (index !== -1) {
      mockInvoices[index] = updatedInvoice;
    } else {
      // If for some reason it wasn't found, add it (edge case for mock data)
      mockInvoices.push(updatedInvoice);
    }
    console.log("Invoice updated (mock):", updatedInvoice);
    // The InvoiceForm will handle toast and redirection.
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><p>Loading invoice details...</p></div>;
  }

  if (!invoice) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="mb-4">Invoice not found.</p>
        <Link href="/invoices" passHref>
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back to Invoices
          </Button>
        </Link>
      </div>
    );
  }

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
          Edit Invoice: {invoice.invoiceNumber}
        </h1>
      </header>
      
      <InvoiceForm invoice={invoice} onSave={handleSaveChanges} />
    </div>
  );
}
