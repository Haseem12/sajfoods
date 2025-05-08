'use server';

import type { Invoice, Receipt, LedgerAccount } from '@/types';
import { mockInvoices, mockReceipts, mockLedgerAccounts } from './mockData';

// Renamed to reflect primary purpose - can be expanded or new functions added for more details
export async function getLedgerAccountOutstandingBalance(ledgerAccountId: string): Promise<{ balance: number; accountName: string | undefined; creditLimit: number | undefined }> {
  const account = mockLedgerAccounts.find(acc => acc.id === ledgerAccountId);

  // Consider only invoices that contribute to debt (not cancelled or fully paid if status indicates no longer outstanding)
  const totalInvoiced = mockInvoices
    .filter(invoice => invoice.customer.id === ledgerAccountId && 
                       (invoice.status === 'Sent' || invoice.status === 'Overdue' || invoice.status === 'Draft' || invoice.status === 'Paid')) // Paid invoices still count towards total invoiced before receipts are applied
    .reduce((sum, invoice) => sum + invoice.totalAmount, 0);

  const totalReceived = mockReceipts
    .filter(receipt => receipt.ledgerAccountId === ledgerAccountId)
    .reduce((sum, receipt) => sum + receipt.amountReceived, 0);

  const balance = totalInvoiced - totalReceived;
  return { 
    balance, 
    accountName: account?.name, 
    creditLimit: account?.creditLimit 
  };
}

export async function getLedgerAccountDetails(ledgerAccountId: string): Promise<LedgerAccount | undefined> {
  return mockLedgerAccounts.find(acc => acc.id === ledgerAccountId);
}

