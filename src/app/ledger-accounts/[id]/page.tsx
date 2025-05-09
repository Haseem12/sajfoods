
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash2, Phone, MapPin, CalendarDays, Banknote, Clock, FileText, Map, Tag, Eye, ListFilter, AlertCircle, TrendingUp, TrendingDown, NotebookPen } from 'lucide-react';
import type { LedgerAccount, Invoice, Receipt, CreditNote } from '@/types';
import { mockLedgerAccounts, mockInvoices, mockReceipts, mockCreditNotes } from '@/lib/mockData';
import { format } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { getLedgerAccountOutstandingBalance } from '@/lib/ledgerUtils';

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


export default function LedgerAccountDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activities, setActivities] = useState<AccountActivity[]>([]);
  const [outstandingBalance, setOutstandingBalance] = useState<number>(0);
  const [totalInvoiced, setTotalInvoiced] = useState<number>(0);
  const [totalReceived, setTotalReceived] = useState<number>(0);
  const [totalCredited, setTotalCredited] = useState<number>(0);


  const accountId = params.id as string;

  useEffect(() => {
    if (accountId) {
      const foundAccount = mockLedgerAccounts.find(acc => acc.id === accountId);
      if (foundAccount) {
        setAccount(foundAccount);

        const relatedInvoices = mockInvoices
          .filter(inv => inv.customer.id === accountId)
          .map(inv => ({
            id: inv.id,
            date: new Date(inv.issueDate),
            type: 'Invoice' as 'Invoice',
            documentNumber: inv.invoiceNumber,
            description: `Invoice to ${inv.customer.name}`,
            amount: inv.totalAmount,
            status: inv.status,
            detailsLink: `/invoices/${inv.id}`,
          }));

        const relatedReceipts = mockReceipts
          .filter(rec => rec.ledgerAccountId === accountId)
          .map(rec => ({
            id: rec.id,
            date: new Date(rec.receiptDate),
            type: 'Receipt' as 'Receipt',
            documentNumber: rec.receiptNumber,
            description: `Payment via ${rec.paymentMethod}`,
            amount: rec.amountReceived,
            detailsLink: `/receipts/${rec.id}`,
          }));
        
        const relatedCreditNotes = mockCreditNotes
          .filter(cn => cn.ledgerAccountId === accountId)
          .map(cn => ({
            id: cn.id,
            date: new Date(cn.creditNoteDate),
            type: 'Credit Note' as 'Credit Note',
            documentNumber: cn.creditNoteNumber,
            description: `${cn.reason}: ${cn.description || ''}`,
            amount: cn.amount, // Amount credited (reduces debt)
            detailsLink: `/credit-notes/${cn.id}`,
          }));
        
        const fetchData = async () => {
          const balanceDetails = await getLedgerAccountOutstandingBalance(accountId);
          setTotalInvoiced(balanceDetails.totalInvoiced);
          setTotalReceived(balanceDetails.totalReceived);
          setTotalCredited(balanceDetails.totalCredited);
          setOutstandingBalance(balanceDetails.balance);
        };
        fetchData();

        const combinedActivities = [...relatedInvoices, ...relatedReceipts, ...relatedCreditNotes];
        combinedActivities.sort((a, b) => b.date.getTime() - a.date.getTime()); 
        setActivities(combinedActivities);

      } else {
        console.error("Ledger Account not found");
      }
      setIsLoading(false);
    }
  }, [accountId]);
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const getAccountTypeBadgeVariant = (accountType: LedgerAccount['accountType']): "default" | "secondary" | "outline" => {
    switch (accountType) {
      case 'Sales Rep': return 'default';
      case 'Premium Product': return 'secondary';
      case 'Standard Product': return 'outline';
      default: return 'outline';
    }
  };
  
  const getStatusBadgeVariant = (status?: string): "default" | "secondary" | "destructive" | "outline" => {
    if (!status) return 'outline';
    switch (status) {
      case 'Paid':
      case 'Received': 
      case 'Credited': // Assuming you might add a status for credit notes if needed
        return 'default';
      case 'Sent':
      case 'Ordered': 
        return 'secondary';
      case 'Draft':
        return 'outline';
      case 'Overdue':
      case 'Cancelled':
        return 'destructive';
      default: return 'outline';
    }
  };


  const handleDelete = () => {
    const index = mockLedgerAccounts.findIndex(acc => acc.id === accountId);
    if (index !== -1) {
      mockLedgerAccounts.splice(index, 1); 
    }
    // Also remove related items from mock data for full cleanup in mock environment
    // This part is specific to mock data and wouldn't exist in a real DB scenario with cascading deletes or proper relations.
    const invoicesToRemove = mockInvoices.filter(inv => inv.customer.id === accountId).map(inv => inv.id);
    invoicesToRemove.forEach(id => {
        const idx = mockInvoices.findIndex(inv => inv.id === id);
        if (idx !== -1) mockInvoices.splice(idx, 1);
    });
    const receiptsToRemove = mockReceipts.filter(rec => rec.ledgerAccountId === accountId).map(rec => rec.id);
     receiptsToRemove.forEach(id => {
        const idx = mockReceipts.findIndex(rec => rec.id === id);
        if (idx !== -1) mockReceipts.splice(idx, 1);
    });
    const creditNotesToRemove = mockCreditNotes.filter(cn => cn.ledgerAccountId === accountId).map(cn => cn.id);
    creditNotesToRemove.forEach(id => {
        const idx = mockCreditNotes.findIndex(cn => cn.id === id);
        if (idx !== -1) mockCreditNotes.splice(idx, 1);
    });

    toast({
      title: "Ledger Account Deleted",
      description: `Account "${account?.name}" and related activities have been removed (mock).`,
    });
    router.push('/ledger-accounts');
  };

  const creditStatus = useMemo(() => {
    if (!account || account.creditLimit === undefined || account.creditLimit === 0) return { color: 'text-foreground', message: '' };
    const usagePercentage = (outstandingBalance / account.creditLimit) * 100;
    if (outstandingBalance >= account.creditLimit) {
      return { color: 'text-destructive', message: 'Credit limit reached/exceeded!' };
    } else if (usagePercentage >= 80) {
      return { color: 'text-orange-500', message: 'Nearing credit limit.' };
    }
    return { color: outstandingBalance > 0 ? 'text-amber-600' : 'text-green-600', message: '' };
  }, [account, outstandingBalance]);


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
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/ledger-accounts" passHref>
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Ledger Accounts</span>
          </Button>
        </Link>
        <div className="flex gap-2">
          <Link href={`/ledger-accounts/${account.id}/edit`} passHref>
            <Button variant="outline"><Edit className="mr-2 h-4 w-4" /> Edit</Button>
          </Link>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive"><Trash2 className="mr-2 h-4 w-4" /> Delete</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete the ledger account
                  &quot;{account.name}&quot; and related mock activities.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <Card className="w-full shadow-lg">
        <CardHeader className="bg-muted/50 p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <CardTitle className="text-2xl font-bold mb-1">{account.name}</CardTitle>
              <Badge variant={getAccountTypeBadgeVariant(account.accountType)} className="text-sm">{account.accountType}</Badge>
            </div>
            <div className="text-sm text-muted-foreground sm:text-right">
              <p>Account Code: <span className="font-semibold text-foreground">{account.accountCode}</span></p>
              <p>Created: {format(new Date(account.createdAt), 'PPP')}</p>
              <p>Last Updated: {format(new Date(account.updatedAt), 'PPP')}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 grid gap-6">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-primary">Contact Information</h3>
              <InfoItem icon={MapPin} label="Address" value={account.address || 'Not provided'} />
              <InfoItem icon={Phone} label="Phone" value={account.phone || 'Not provided'} />
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-primary">Financial Details</h3>
              <InfoItem icon={Banknote} label="Credit Limit" value={formatCurrency(account.creditLimit)} />
              <InfoItem icon={CalendarDays} label="Credit Period" value={`${account.creditPeriod} days`} />
              <InfoItem icon={FileText} label="Bank Details" value={account.bankDetails || 'Not specified'} />
            </div>
            
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-primary">Pricing & Zone</h3>
              <InfoItem icon={Tag} label="Price Level" value={account.priceLevel} />
              <InfoItem icon={Map} label="Zone" value={account.zone} />
            </div>
          </div>
          
          <Card className="mt-4">
            <CardHeader>
                <CardTitle className="text-xl">Account Summary</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <SummaryItem icon={TrendingUp} label="Total Invoiced" value={formatCurrency(totalInvoiced)} valueClassName="text-blue-600" />
                <SummaryItem icon={TrendingDown} label="Total Received" value={formatCurrency(totalReceived)} valueClassName="text-green-600" />
                <SummaryItem icon={NotebookPen} label="Total Credited" value={formatCurrency(totalCredited)} valueClassName="text-purple-600" />
                <div>
                    <div className="flex items-center gap-2">
                        <Banknote className="h-5 w-5 text-muted-foreground" />
                        <p className="font-medium">Outstanding Balance</p>
                    </div>
                    <p className={cn("text-xl font-bold mt-1", creditStatus.color)}>{formatCurrency(outstandingBalance)}</p>
                    {creditStatus.message && (
                        <p className={cn("text-xs mt-1 flex items-center", creditStatus.color)}>
                            <AlertCircle className="h-3.5 w-3.5 mr-1" />
                            {creditStatus.message}
                        </p>
                    )}
                </div>
            </CardContent>
          </Card>
        </CardContent>
        <CardFooter className="bg-muted/50 p-6 text-center text-xs text-muted-foreground">
          <p>This information is crucial for sales and invoicing processes.</p>
        </CardFooter>
      </Card>

      <Card className="w-full shadow-lg">
        <CardHeader>
          <CardTitle>Account Activity</CardTitle>
          <CardDescription>Recent invoices, payments, and credit notes for this account.</CardDescription>
        </CardHeader>
        <CardContent>
          {activities.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Document #</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount (NGN)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead><span className="sr-only">View</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.map((activity) => (
                  <TableRow key={`${activity.type}-${activity.id}`}>
                    <TableCell>{format(activity.date, 'PP p')}</TableCell>
                    <TableCell>
                      <Badge variant={
                        activity.type === 'Invoice' ? 'secondary' : 
                        activity.type === 'Receipt' ? 'default' :
                        'outline' /* Credit Note */
                      }>
                        {activity.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{activity.documentNumber}</TableCell>
                    <TableCell className="max-w-xs truncate" title={activity.description}>{activity.description}</TableCell>
                    <TableCell className={cn("text-right font-medium", 
                      activity.type === 'Invoice' ? 'text-red-600' : 
                      (activity.type === 'Receipt' || activity.type === 'Credit Note') ? 'text-green-600' : ''
                    )}>
                      {activity.type === 'Invoice' ? '-' : '+'}
                      {formatCurrency(activity.amount)}
                    </TableCell>
                    <TableCell>
                      {activity.status ? (
                        <Badge variant={getStatusBadgeVariant(activity.status)}>{activity.status}</Badge>
                      ) : (
                        activity.type === 'Credit Note' ? <Badge variant="default">Applied</Badge> : '-'
                      )}
                    </TableCell>
                    <TableCell>
                       <Link href={activity.detailsLink} passHref>
                        <Button variant="outline" size="icon" className="h-7 w-7">
                          <Eye className="h-4 w-4" />
                          <span className="sr-only">View Details</span>
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground">No activity found for this account.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

interface InfoItemProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  className?: string;
  valueClassName?: string;
}

const InfoItem: React.FC<InfoItemProps> = ({ icon: Icon, label, value, className, valueClassName }) => (
  <div className={cn("flex items-start gap-3", className)}>
    <Icon className="h-5 w-5 mt-1 text-muted-foreground flex-shrink-0" />
    <div>
      <p className="font-medium text-sm">{label}</p>
      <p className={cn("text-muted-foreground text-sm", valueClassName)}>{value}</p>
    </div>
  </div>
);

interface SummaryItemProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  valueClassName?: string;
}
const SummaryItem: React.FC<SummaryItemProps> = ({ icon: Icon, label, value, valueClassName }) => (
  <div>
    <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-muted-foreground" />
        <p className="font-medium text-sm">{label}</p>
    </div>
    <p className={cn("text-xl font-bold mt-1", valueClassName)}>{value}</p>
  </div>
);
