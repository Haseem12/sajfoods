
'use server';

import type { Invoice, Receipt, LedgerAccount, CreditNote } from '@/types';
import { mockInvoices, mockReceipts, mockLedgerAccounts, mockCreditNotes } from './mockData';

// Renamed to reflect primary purpose - can be expanded or new functions added for more details
export async function getLedgerAccountOutstandingBalance(ledgerAccountId: string): Promise<{ balance: number; accountName: string | undefined; creditLimit: number | undefined; totalInvoiced: number; totalReceived: number; totalCredited: number; }> {
  const account = mockLedgerAccounts.find(acc => acc.id === ledgerAccountId);

  // Consider only invoices that contribute to debt (not cancelled)
  const totalInvoiced = mockInvoices
    .filter(invoice => invoice.customer.id === ledgerAccountId && invoice.status !== 'Cancelled')
    .reduce((sum, invoice) => sum + invoice.totalAmount, 0);

  const totalReceived = mockReceipts
    .filter(receipt => receipt.ledgerAccountId === ledgerAccountId)
    .reduce((sum, receipt) => sum + receipt.amountReceived, 0);
  
  const totalCredited = mockCreditNotes
    .filter(cn => cn.ledgerAccountId === ledgerAccountId)
    .reduce((sum, cn) => sum + cn.amount, 0);

  // Outstanding Balance = Total Amount Invoiced - Total Amount Received - Total Amount Credited
  // A credit note reduces the amount the customer owes.
  const balance = totalInvoiced - totalReceived - totalCredited;

  return { 
    balance, 
    accountName: account?.name, 
    creditLimit: account?.creditLimit,
    totalInvoiced,
    totalReceived,
    totalCredited,
  };
}

export async function getLedgerAccountDetails(ledgerAccountId: string): Promise<LedgerAccount | undefined> {
  return mockLedgerAccounts.find(acc => acc.id === ledgerAccountId);
}
