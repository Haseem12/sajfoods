"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash2, Phone, MapPin, CalendarDays, Banknote, Clock, FileText, Map, Tag, Eye, AlertCircle, TrendingUp, TrendingDown, NotebookPen } from 'lucide-react';
import { format } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface AccountActivity {
  id: string;
  date: Date;
  type: 'Invoice' | 'Receipt' | 'Credit Note';
  documentNumber: string;
  description: string;
  amount: number;
  status?: string;
  detailsLink: string;
}

interface LedgerAccount {
  id: number;
  name: string;
  accountCode: string;
  priceLevel: string;
  zone: string;
  creditPeriod: number;
  creditLimit: number;
  address: string;
  phone: string;
  accountType: string;
  bankDetails: string;
}

export default function LedgerAccountDetailPage() {
  const { id: accountId } = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [activities, setActivities] = useState<AccountActivity[]>([]);
  const [outstanding, setOutstanding] = useState(0);
  const [totalInvoiced, setTotalInvoiced] = useState(0);
  const [totalReceived, setTotalReceived] = useState(0);
  const [totalCredited, setTotalCredited] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`https://sajfoods.net/busa-api/database/get_ledger_account_detail.php?id=${accountId}`);
        const json = await res.json();
        if (res.ok && !json.error) {
          setAccount(json.account);
          setTotalInvoiced(json.totalInvoiced);
          setTotalReceived(json.totalReceived);
          setTotalCredited(json.totalCredited);
          setOutstanding(json.outstandingBalance);

          const inv = json.invoices.map((inv: any) => ({
            id: inv.id,
            date: new Date(inv.date),
            type: 'Invoice' as const,
            documentNumber: inv.invoiceNumber,
            description: `Invoice to ${inv.customerName}`,
            amount: inv.totalAmount,
            status: inv.status,
            detailsLink: `/invoices/${inv.id}`
          }));
          const rec = json.receipts.map((r: any) => ({
            id: r.id,
            date: new Date(r.date),
            type: 'Receipt' as const,
            documentNumber: r.receiptNumber,
            description: `Payment via ${r.paymentMethod}`,
            amount: r.amountReceived,
            detailsLink: `/receipts/${r.id}`
          }));
          const cn = json.creditNotes.map((c: any) => ({
            id: c.id,
            date: new Date(c.date),
            type: 'Credit Note' as const,
            documentNumber: c.creditNoteNumber,
            description: `${c.reason}: ${c.description || ''}`,
            amount: c.amount,
            detailsLink: `/credit-notes/${c.id}`
          }));
          setActivities([...inv, ...rec, ...cn].sort((a,b) => b.date.getTime() - a.date.getTime()));
        } else {
          throw new Error(json.error || 'Failed to load');
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [accountId]);

  const formatCurrency = (amt: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amt);

  const creditStatus = useMemo(() => {
    if (!account || account.creditLimit === 0) return { color: '', msg: '' };
    const pct = (outstanding / account.creditLimit) * 100;
    if (outstanding >= account.creditLimit) return { color: 'text-destructive', msg: 'Limit reached!' };
    if (pct >= 80)                     return { color: 'text-orange-500', msg: 'Nearing limit.' };
    return { color: outstanding > 0 ? 'text-amber-600' : 'text-green-600', msg: '' };
  }, [account, outstanding]);

  if (loading) return <p>Loading…</p>;
  if (error)   return <p className="text-red-600">Error: {error}</p>;
  if (!account) return <p>No account found.</p>;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      {/* ── Header, Edit/Delete etc. ──────────────────────────────── */}
      <div className="flex justify-between">
        <Link href="/ledger-accounts"><Button variant="outline"><ArrowLeft />Back</Button></Link>
        <div className="flex gap-2">
          <Link href={`/ledger-accounts/${account.id}/edit`}><Button><Edit />Edit</Button></Link>
          {/* … keep your AlertDialog Delete here … */}
        </div>
      </div>
      {/* ── Account Card ─────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <div className="flex justify-between">
            <div>
              <CardTitle>{account.name}</CardTitle>
              <Badge>{account.accountType}</Badge>
            </div>
            <div>
              <p>Code: {account.accountCode}</p>
              {/* … */}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* … your InfoItem grid … */}
          <SummaryItem icon={TrendingUp} label="Total Invoiced" value={formatCurrency(totalInvoiced)} />
          <SummaryItem icon={TrendingDown} label="Total Received" value={formatCurrency(totalReceived)} />
          <SummaryItem icon={NotebookPen} label="Total Credited" value={formatCurrency(totalCredited)} />
          <div>
            <p>Outstanding</p>
            <p className={creditStatus.color}>{formatCurrency(outstanding)}</p>
            {creditStatus.msg && <p>{creditStatus.msg}</p>}
          </div>
        </CardContent>
      </Card>
      {/* ── Activity Table ────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {activities.length 
            ? (
              <Table>
                {/* … your existing table markup … */}
              </Table>
            ) : <p>No activity</p>
          }
        </CardContent>
      </Card>
    </div>
  );
}
