
"use client";

// Removed Firebase imports as we are using mock data for this page.
// import { doc, setDoc, addDoc, collection } from 'firebase/firestore';
// import { db } from '@/lib/firebase';
// import { useRouter } from 'next/navigation'; // useRouter is available from SaleForm
import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import InvoiceForm from '../InvoiceForm'; 
import type { Invoice } from '@/types';
import { mockInvoices } from '@/lib/mockData'; // Import mockInvoices for saving

export default function NewInvoicePage() {
  
  const handleSaveNewInvoice = (invoice: Invoice) => {
    // For mock data, we'll add to the array.
    // This change is not persistent across page reloads for mock data.
    const existingInvoiceIndex = mockInvoices.findIndex(inv => inv.id === invoice.id);
    if (existingInvoiceIndex > -1) {
      mockInvoices[existingInvoiceIndex] = invoice; // Update if ID somehow already exists
    } else {
      mockInvoices.push(invoice);
    }
    console.log("New invoice added/updated (mock):", invoice);
    // The InvoiceForm will handle toast and redirection via its onSave prop.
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
