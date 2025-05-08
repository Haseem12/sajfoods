
'use server';

import type { Invoice, Receipt, LedgerAccount } from '@/types';
import { mockInvoices, mockReceipts, mockLedgerAccounts } from './mockData';

export function getLedgerAccountOutstandingBalance(ledgerAccountId: string): { balance: number; accountName: string | undefined; creditLimit: number | undefined } {
  const account = mockLedgerAccounts.find(acc => acc.id === ledgerAccountId);

  const totalInvoiced = mockInvoices
    .filter(invoice => invoice.customer.id === ledgerAccountId && (invoice.status === 'Sent' || invoice.status === 'Overdue' || invoice.status === 'Draft' || invoice.status === 'Paid')) // Consider all non-cancelled as debt potential
    .reduce((sum, invoice) => sum + invoice.totalAmount, 0);

  const totalReceived = mockReceipts
    .filter(receipt => receipt.ledgerAccountId === ledgerAccountId)
    .reduce((sum, receipt) => sum + receipt.amountReceived, 0);

  const balance = totalInvoiced - totalReceived;
  return { balance, accountName: account?.name, creditLimit: account?.creditLimit };
}

export function getLedgerAccountDetails(ledgerAccountId: string): LedgerAccount | undefined {
  return mockLedgerAccounts.find(acc => acc.id === ledgerAccountId);
}
