
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash2, Phone, MapPin, CalendarDays, Banknote, Clock, FileText, Map, Tag, Eye, ListFilter } from 'lucide-react';
import type { LedgerAccount, Invoice, Receipt } from '@/types';
import { mockLedgerAccounts, mockInvoices, mockReceipts } from '@/lib/mockData';
import { format } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface AccountActivity {
  id: string;
  date: Date;
  type: 'Invoice' | 'Receipt';
  documentNumber: string;
  description: string;
  amount: number;
  status?: string; // For invoice status
  detailsLink: string;
}


export default function LedgerAccountDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [account, setAccount] = useState<LedgerAccount | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activities, setActivities] = useState<AccountActivity[]>([]);

  const accountId = params.id as string;

  useEffect(() => {
    if (accountId) {
      const foundAccount = mockLedgerAccounts.find(acc => acc.id === accountId);
      if (foundAccount) {
        setAccount(foundAccount);

        // Fetch and process activities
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
        
        const combinedActivities = [...relatedInvoices, ...relatedReceipts];
        combinedActivities.sort((a, b) => b.date.getTime() - a.date.getTime()); // Sort by date descending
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
      case 'Received': // For POs or similar
        return 'default';
      case 'Sent':
      case 'Ordered': // For POs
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
    // In a real app, this would be an API call.
    // For mock data, we filter out the account and update the global state (if implemented) or redirect.
    const index = mockLedgerAccounts.findIndex(acc => acc.id === accountId);
    if (index !== -1) {
      mockLedgerAccounts.splice(index, 1); // This modifies the mock array directly
    }
    toast({
      title: "Ledger Account Deleted",
      description: `Account "${account?.name}" has been removed.`,
    });
    router.push('/ledger-accounts');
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
    <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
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
                  &quot;{account.name}&quot;.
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
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-primary">Contact Information</h3>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 mt-1 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="font-medium">Address</p>
                  <p className="text-muted-foreground">{account.address || 'Not provided'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 mt-1 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="font-medium">Phone</p>
                  <p className="text-muted-foreground">{account.phone || 'Not provided'}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-primary">Financial Details</h3>
               <div className="flex items-start gap-3">
                <Banknote className="h-5 w-5 mt-1 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="font-medium">Credit Limit</p>
                  <p className="text-muted-foreground">{formatCurrency(account.creditLimit)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays className="h-5 w-5 mt-1 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="font-medium">Credit Period</p>
                  <p className="text-muted-foreground">{account.creditPeriod} days</p>
                </div>
              </div>
               <div className="flex items-start gap-3">
                <FileText className="h-5 w-5 mt-1 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="font-medium">Bank Details</p>
                  <p className="text-muted-foreground">{account.bankDetails || 'Not specified'}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6 pt-4 border-t">
             <div className="space-y-3">
              <h3 className="text-lg font-semibold text-primary">Pricing & Zone</h3>
              <div className="flex items-start gap-3">
                <Tag className="h-5 w-5 mt-1 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="font-medium">Price Level</p>
                  <p className="text-muted-foreground">{account.priceLevel}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Map className="h-5 w-5 mt-1 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="font-medium">Zone</p>
                  <p className="text-muted-foreground">{account.zone}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="bg-muted/50 p-6 text-center text-xs text-muted-foreground">
          <p>This information is crucial for sales and invoicing processes.</p>
        </CardFooter>
      </Card>

      <Card className="w-full shadow-lg">
        <CardHeader>
          <CardTitle>Account Activity</CardTitle>
          <CardDescription>Recent invoices and payments for this account.</CardDescription>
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
                  <TableRow key={activity.id}>
                    <TableCell>{format(activity.date, 'PP')}</TableCell>
                    <TableCell>
                      <Badge variant={activity.type === 'Invoice' ? 'secondary' : 'default'}>
                        {activity.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{activity.documentNumber}</TableCell>
                    <TableCell>{activity.description}</TableCell>
                    <TableCell className="text-right">{formatCurrency(activity.amount)}</TableCell>
                    <TableCell>
                      {activity.status ? (
                        <Badge variant={getStatusBadgeVariant(activity.status)}>{activity.status}</Badge>
                      ) : (
                        '-'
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
