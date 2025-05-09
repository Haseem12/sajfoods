
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, PlusCircle, Search, FileDown, Eye, Edit, Send, Printer, Trash2 } from 'lucide-react';
import type { Invoice } from '@/types';
import { mockInvoices, mockLedgerAccounts } from '@/lib/mockData'; // Use mockInvoices
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true); // Added loading state

  useEffect(() => {
    // Populate ledgerAccountName for invoices if missing (for mock data consistency)
    const populatedInvoices = mockInvoices.map(inv => {
      if (!inv.customer.name && inv.customer.id) {
        const customerAccount = mockLedgerAccounts.find(acc => acc.id === inv.customer.id);
        return {
          ...inv,
          customer: {
            ...inv.customer,
            name: customerAccount?.name || 'Unknown Customer'
          }
        };
      }
      return inv;
    });
    setInvoices(populatedInvoices);
    setIsLoading(false); // Set loading to false after data is processed
  }, []); // Run once on mount

  const filteredInvoices = useMemo(() =>
    invoices.filter(invoice =>
      invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (invoice.customer.name && invoice.customer.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      invoice.status.toLowerCase().includes(searchTerm.toLowerCase())
    ), [invoices, searchTerm]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const getStatusBadgeVariant = (status: Invoice['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Paid': return 'default'; 
      case 'Sent': return 'secondary'; 
      case 'Draft': return 'outline';
      case 'Overdue': return 'destructive';
      case 'Cancelled': return 'destructive';
      default: return 'outline';
    }
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    const invoiceToDelete = invoices.find(inv => inv.id === invoiceId);
    // For mock data, filter out the invoice from the local state and the global mockInvoices array
    const updatedMockInvoices = mockInvoices.filter(inv => inv.id !== invoiceId);
    // This direct mutation of mockInvoices is for demo purposes. 
    // In a real app, this array would be managed by a state management solution or fetched fresh.
    mockInvoices.length = 0; // Clear the array
    mockInvoices.push(...updatedMockInvoices); // Repopulate with the filtered list

    setInvoices(prevInvoices => prevInvoices.filter(inv => inv.id !== invoiceId));
    
    toast({
      title: "Invoice Deleted (Mock)",
      description: `Invoice "${invoiceToDelete?.invoiceNumber}" has been removed from the list.`,
    });
  };


  if (isLoading) { // Changed from 'loading' to 'isLoading'
    return <div className="flex items-center justify-center h-full"><p>Loading invoices...</p></div>;
  }

  // Removed Firebase error handling as we are using mock data

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between pb-4 mb-4 border-b">
        <h1 className="text-2xl font-semibold">Invoices</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline">
            <FileDown className="mr-2 h-4 w-4" />
            Export Invoices
          </Button>
          <Link href="/invoices/new">
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Invoice
            </Button>
          </Link>
        </div>
      </header>

      <Card className="flex-grow">
        <CardHeader>
          <CardTitle>Invoice Management</CardTitle>
          <CardDescription>Track and manage all customer invoices.</CardDescription>
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search invoices by number, customer, or status..."
              className="pl-8 w-full md:w-1/3"
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Issue Date</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                  <TableCell>{invoice.customer.name}</TableCell>
                  <TableCell>{format(new Date(invoice.issueDate), 'PP')}</TableCell>
                  <TableCell>{format(new Date(invoice.dueDate), 'PP')}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(invoice.status)}>{invoice.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(invoice.totalAmount)}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button aria-haspopup="true" size="icon" variant="ghost">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <Link href={`/invoices/${invoice.id}`} passHref>
                           <DropdownMenuItem><Eye className="mr-2 h-4 w-4" /> View Invoice</DropdownMenuItem>
                        </Link>
                        <Link href={`/invoices/${invoice.id}/edit`} passHref>
                           <DropdownMenuItem><Edit className="mr-2 h-4 w-4" />Edit Invoice</DropdownMenuItem>
                        </Link>
                        <DropdownMenuItem><Send className="mr-2 h-4 w-4" /> Send Invoice</DropdownMenuItem>
                        <DropdownMenuItem><Printer className="mr-2 h-4 w-4" /> Print Invoice</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          className="text-destructive"
                          onClick={() => handleDeleteInvoice(invoice.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Delete Invoice
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground">
            Showing <strong>{filteredInvoices.length}</strong> of <strong>{invoices.length}</strong> invoices
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
