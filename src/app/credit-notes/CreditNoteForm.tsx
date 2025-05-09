
"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { CreditNote, LedgerAccount, CreditNoteReason } from '@/types';
import { creditNoteReasons } from '@/types';
import { mockLedgerAccounts, mockCreditNotes } from '@/lib/mockData';
import { DatePickerComponent } from "@/components/ui/date-picker";
import { getLedgerAccountOutstandingBalance } from '@/lib/ledgerUtils';
import { format } from 'date-fns';

interface CreditNoteFormProps {
  creditNote?: CreditNote;
  onSave: (creditNote: CreditNote) => void;
}

export default function CreditNoteForm({ creditNote: existingCreditNote, onSave }: CreditNoteFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [creditNoteNumber, setCreditNoteNumber] = useState(
    existingCreditNote?.creditNoteNumber || `CN-${new Date().getFullYear()}-${String(mockCreditNotes.length + 1).padStart(4, '0')}`
  );
  const [selectedLedgerAccountId, setSelectedLedgerAccountId] = useState<string | undefined>(existingCreditNote?.ledgerAccountId);
  const [creditNoteDate, setCreditNoteDate] = useState<Date | undefined>(
    existingCreditNote ? new Date(existingCreditNote.creditNoteDate) : new Date()
  );
  const [amount, setAmount] = useState<number>(existingCreditNote?.amount || 0);
  const [reason, setReason] = useState<CreditNoteReason | undefined>(
    existingCreditNote?.reason || creditNoteReasons[0]
  );
  const [description, setDescription] = useState(existingCreditNote?.description || '');
  const [relatedInvoiceId, setRelatedInvoiceId] = useState(existingCreditNote?.relatedInvoiceId || '');
  const [isLoading, setIsLoading] = useState(false);
  
  const [outstandingBalance, setOutstandingBalance] = useState<number | null>(null);
  const [selectedAccountName, setSelectedAccountName] = useState<string | null>(null);

  useEffect(() => {
    if (selectedLedgerAccountId) {
      const fetchBalance = async () => {
        const { balance, accountName } = await getLedgerAccountOutstandingBalance(selectedLedgerAccountId);
        setOutstandingBalance(balance);
        setSelectedAccountName(accountName || null);
      };
      fetchBalance();
    } else {
      setOutstandingBalance(null);
      setSelectedAccountName(null);
    }
  }, [selectedLedgerAccountId]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(value);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const selectedAccount = mockLedgerAccounts.find(acc => acc.id === selectedLedgerAccountId);

    if (!selectedLedgerAccountId || !selectedAccount) {
      toast({ title: "Error", description: "Please select a valid ledger account.", variant: "destructive" });
      setIsLoading(false);
      return;
    }
    if (!creditNoteDate) {
      toast({ title: "Error", description: "Please select a credit note date.", variant: "destructive" });
      setIsLoading(false);
      return;
    }
    if (amount <= 0) {
      toast({ title: "Error", description: "Amount must be greater than zero.", variant: "destructive" });
      setIsLoading(false);
      return;
    }
    if (!reason) {
      toast({ title: "Error", description: "Please select a reason for the credit note.", variant: "destructive" });
      setIsLoading(false);
      return;
    }

    const newOrUpdatedCreditNote: CreditNote = {
      id: existingCreditNote?.id || `cn_${Date.now()}`,
      creditNoteNumber,
      creditNoteDate,
      ledgerAccountId: selectedLedgerAccountId,
      ledgerAccountName: selectedAccount.name,
      amount,
      reason,
      description,
      relatedInvoiceId: relatedInvoiceId || undefined,
      createdAt: existingCreditNote?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    onSave(newOrUpdatedCreditNote);

    toast({
      title: existingCreditNote ? "Credit Note Updated" : "Credit Note Created",
      description: `Credit Note "${newOrUpdatedCreditNote.creditNoteNumber}" for ${newOrUpdatedCreditNote.ledgerAccountName} has been successfully ${existingCreditNote ? 'updated' : 'created'}.`,
    });
    router.push('/credit-notes');
    setIsLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{existingCreditNote ? 'Edit Credit Note' : 'Create New Credit Note'}</CardTitle>
          <CardDescription>
            {existingCreditNote ? `Editing credit note ${existingCreditNote.creditNoteNumber}` : 'Issue a new credit note to a ledger account.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ledgerAccount">Ledger Account <span className="text-destructive">*</span></Label>
              <Select onValueChange={setSelectedLedgerAccountId} value={selectedLedgerAccountId} required>
                <SelectTrigger id="ledgerAccount">
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {mockLedgerAccounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name} ({acc.accountCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedAccountName && outstandingBalance !== null && (
                <div className="mt-2 text-sm text-muted-foreground">
                  <p>Account: <span className="font-medium text-foreground">{selectedAccountName}</span></p>
                  <p>Current Outstanding: <span className={`font-medium ${outstandingBalance > 0 ? 'text-destructive' : 'text-green-600'}`}>{formatCurrency(outstandingBalance)}</span></p>
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="creditNoteNumber">Credit Note Number</Label>
              <Input id="creditNoteNumber" value={creditNoteNumber} onChange={e => setCreditNoteNumber(e.target.value)} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="creditNoteDate">Credit Note Date <span className="text-destructive">*</span></Label>
              <DatePickerComponent date={creditNoteDate} setDate={setCreditNoteDate} />
            </div>
            <div>
              <Label htmlFor="amount">Amount (NGN) <span className="text-destructive">*</span></Label>
              <Input
                id="amount"
                type="number"
                value={amount}
                onChange={e => setAmount(parseFloat(e.target.value) || 0)}
                min="0.01"
                step="0.01"
                required
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="reason">Reason <span className="text-destructive">*</span></Label>
              <Select onValueChange={(value: CreditNoteReason) => setReason(value)} value={reason} required>
                <SelectTrigger id="reason">
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  {creditNoteReasons.map(r => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="relatedInvoiceId">Related Invoice ID (Optional)</Label>
              <Input
                id="relatedInvoiceId"
                value={relatedInvoiceId}
                onChange={e => setRelatedInvoiceId(e.target.value)}
                placeholder="e.g., INV-2024-001"
              />
            </div>
          </div>
          
          <div>
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Detailed reason or notes for the credit note..."
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2 mt-6">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || !selectedLedgerAccountId || !creditNoteDate || amount <= 0 || !reason}>
          {isLoading ? (existingCreditNote ? 'Updating...' : 'Saving...') : (existingCreditNote ? 'Save Changes' : 'Save Credit Note')}
        </Button>
      </div>
    </form>
  );
}
