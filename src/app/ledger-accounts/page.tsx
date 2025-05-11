
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, PlusCircle, Search, FileDown, Eye, Edit, Trash2 } from 'lucide-react';
import type { LedgerAccount } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { useCollectionData } from 'react-firebase-hooks/firestore';
import { collection, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

export default function LedgerAccountsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();
  const [ledgerAccountsData, loading, error] = useCollectionData<LedgerAccount>(collection(db, "ledgerAccounts") as collection<LedgerAccount>);
  const [ledgerAccounts, setLedgerAccounts] = useState<LedgerAccount[]>([]);

  useEffect(() => {
    if (ledgerAccountsData) {
      setLedgerAccounts(ledgerAccountsData);
    }
  }, [ledgerAccountsData]);

  const filteredLedgerAccounts = useMemo(() => 
    ledgerAccounts.filter(account =>
      account.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      account.accountCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      account.accountType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      account.priceLevel.toLowerCase().includes(searchTerm.toLowerCase()) ||
      account.zone.toLowerCase().includes(searchTerm.toLowerCase())
    ), [ledgerAccounts, searchTerm]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const handleDelete = async (accountId: string, accountName?: string) => {
    try {
      await deleteDoc(doc(db, "ledgerAccounts", accountId));
      toast({
        title: "Ledger Account Deleted",
        description: `Account "${accountName || `ID ${accountId}`}" has been removed.`,
      });
      // The local state will update automatically due to react-firebase-hooks
    } catch (err) {
      console.error("Error deleting account:", err);
      toast({
        title: "Deletion Failed",
        description: "Could not delete the account. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const getAccountTypeBadgeVariant = (accountType: LedgerAccount['accountType']): "default" | "secondary" | "outline" => {
    switch (accountType) {
      case 'Sales Rep': return 'default';
      case 'Premium Product': return 'secondary';
      case 'Standard Product': return 'outline';
      case 'Customer': return 'default'; // Example, adjust as needed
      case 'Supplier': return 'outline'; // Example
      default: return 'outline';
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><p>Loading accounts...</p></div>;
  }

  if (error) {
    return <div className="flex items-center justify-center h-full"><p className="text-destructive">Error loading accounts: {error.message}</p></div>;
  }

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between pb-4 mb-4 border-b">
        <h1 className="text-2xl font-semibold">Ledger Accounts</h1>
        <div className="flex items-center gap-2">
          {/* <Button variant="outline">
            <FileDown className="mr-2 h-4 w-4" />
            Export Accounts
          </Button> */}
          <Link href="/ledger-accounts/new">
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Account
            </Button>
          </Link>
        </div>
      </header>

      <Card className="flex-grow">
        <CardHeader>
          <CardTitle>Account Management</CardTitle>
          <CardDescription>Manage all ledger accounts.</CardDescription>
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search accounts by name, code, type, price level, or zone..."
              className="pl-8 w-full md:w-2/3 lg:w-1/2"
              value={searchTerm}
              onChange={handleSearchChange}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Account Code</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Price Level</TableHead>
                <TableHead>Zone</TableHead>
                <TableHead className="text-right">Credit Limit</TableHead>
                <TableHead className="text-center">Credit Period</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLedgerAccounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className="font-medium">{account.name}</TableCell>
                  <TableCell>{account.accountCode}</TableCell>
                  <TableCell>
                    <Badge variant={getAccountTypeBadgeVariant(account.accountType)}>{account.accountType}</Badge>
                  </TableCell>
                  <TableCell>{account.priceLevel}</TableCell>
                  <TableCell>{account.zone}</TableCell>
                  <TableCell className="text-right">{formatCurrency(account.creditLimit)}</TableCell>
                  <TableCell className="text-center">{account.creditPeriod} days</TableCell>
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
                        <Link href={`/ledger-accounts/${account.id}`} passHref>
                           <DropdownMenuItem><Eye className="mr-2 h-4 w-4" /> View Details</DropdownMenuItem>
                        </Link>
                        <Link href={`/ledger-accounts/${account.id}/edit`} passHref>
                           <DropdownMenuItem><Edit className="mr-2 h-4 w-4" /> Edit Account</DropdownMenuItem>
                        </Link>
                        <DropdownMenuSeparator />
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                                <Trash2 className="mr-2 h-4 w-4" /> Delete Account
                              </DropdownMenuItem>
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
                                <AlertDialogAction onClick={() => handleDelete(account.id, account.name)}>Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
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
            Showing <strong>{filteredLedgerAccounts.length}</strong> of <strong>{ledgerAccounts.length}</strong> ledger accounts
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
