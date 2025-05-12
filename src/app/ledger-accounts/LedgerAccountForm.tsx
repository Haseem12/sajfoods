"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { LedgerAccount, LedgerAccountType } from '@/types';
import { ledgerAccountTypes, priceLevelOptions as predefinedAccountCodes } from '@/types'; 
import { parseAccountCodeDetails } from '@/lib/utils'; 
// Firebase imports are removed as we are now using a PHP endpoint
// import { db } from '@/lib/firebase';
// import { doc, setDoc, serverTimestamp, collection } from 'firebase/firestore';

interface LedgerAccountFormProps {
  account?: LedgerAccount; 
  onSaveSuccess?: (accountId: string) => void; // Optional: callback after successful save
}

export default function LedgerAccountForm({ account, onSaveSuccess }: LedgerAccountFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState<Partial<LedgerAccount>>({
    name: account?.name || '',
    accountCode: account?.accountCode || '',
    creditPeriod: account?.creditPeriod || 0,
    creditLimit: account?.creditLimit || 0,
    address: account?.address || '',
    phone: account?.phone || '',
    accountType: account?.accountType || ledgerAccountTypes[0],
    bankDetails: account?.bankDetails || '',
  });

  const [derivedPriceLevel, setDerivedPriceLevel] = useState(account?.priceLevel || 'N/A');
  const [derivedZone, setDerivedZone] = useState(account?.zone || 'N/A');
  const [isLoading, setIsLoading] = useState(false);

  const updateDerivedFields = useCallback((code: string) => {
    const { priceLevel, zone } = parseAccountCodeDetails(code);
    setDerivedPriceLevel(priceLevel);
    setDerivedZone(zone);
  }, []);

  useEffect(() => {
    if (account) {
        setFormData({
            name: account.name,
            accountCode: account.accountCode,
            creditPeriod: account.creditPeriod,
            creditLimit: account.creditLimit,
            address: account.address,
            phone: account.phone,
            accountType: account.accountType,
            bankDetails: account.bankDetails,
        });
        updateDerivedFields(account.accountCode);
    }
  }, [account, updateDerivedFields]);

  useEffect(() => {
    if (formData.accountCode) {
      updateDerivedFields(formData.accountCode);
    }
  }, [formData.accountCode, updateDerivedFields]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const numericFields = ['creditPeriod', 'creditLimit'];
    setFormData(prev => ({
      ...prev,
      [name]: numericFields.includes(name) ? parseFloat(value) || 0 : value
    }));
  };
  
  const handleAccountCodeSelectChange = (newCode: string) => {
    setFormData(prev => ({ ...prev, accountCode: newCode }));
  };

  const handleAccountTypeChange = (value: LedgerAccountType) => {
    setFormData(prev => ({ ...prev, accountType: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    if (!formData.name || !formData.accountCode || !formData.accountType) {
      toast({
        title: "Missing Information",
        description: "Please fill in Name, Account Code, and Account Type.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    const { priceLevel, zone } = parseAccountCodeDetails(formData.accountCode || '');

    // This payload does not include 'id' automatically for updates.
    // The PHP script at 'https://sajfoods.net/busa-api/save_ledger_account.php'
    // would need to handle updates based on some other criteria or this will only create new accounts.
    // If it's an update, the `id` from `account.id` would typically be included.
    const payload = {
      name: formData.name,
      accountCode: formData.accountCode,
      priceLevel,
      zone,
      creditPeriod: formData.creditPeriod || 0,
      creditLimit: formData.creditLimit || 0,
      address: formData.address || '',
      phone: formData.phone || '',
      accountType: formData.accountType,
      bankDetails: formData.bankDetails || ''
    };
    
    // If editing, the original ID would usually be sent.
    // The user-provided handleSubmit uses `payload` directly.
    // If the PHP script needs the ID for updates, this needs adjustment or the PHP script needs to handle it.
    const submissionPayload = account?.id ? { ...payload, id: account.id } : payload;


    try {
      // Using the URL from the user's provided handleSubmit function
      const res = await fetch('https://sajfoods.net/busa-api/save_ledger_account.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        // Using `submissionPayload` to ensure ID is included for updates,
        // assuming the PHP script expects 'id' for updates.
        // If the user strictly wants the payload without 'id' for updates, this should be `JSON.stringify(payload)`
        // as per their provided `handleSubmit`.
        body: JSON.stringify(submissionPayload), 
      });

      const result = await res.json();

      if (!res.ok) { // Check if response status is not OK (e.g., 4xx, 5xx)
        throw new Error(result.message || `HTTP error! status: ${res.status}`);
      }

      if (result.success) {
        toast({
          title: "Success",
          description: result.message,
        });
        const savedAccountId = result.id || account?.id || ''; 
        if (onSaveSuccess) onSaveSuccess(savedAccountId); 
        else router.push('/ledger-accounts');
      } else {
        throw new Error(result.message || "An unknown error occurred on the server.");
      }
    } catch (error: any) {
      console.error("Error saving ledger account:", error);
      toast({
        title: "Save Failed",
        description: error.message || "Could not save ledger account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{account ? 'Edit Ledger Account' : 'Create New Ledger Account'}</CardTitle>
          <CardDescription>
            {account ? 'Edit the details of this ledger account.' : 'Enter the details for the new ledger account.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="grid gap-3">
              <Label htmlFor="name">Name <span className="text-destructive">*</span></Label>
              <Input id="name" name="name" value={formData.name} onChange={handleInputChange} required />
            </div>
            <div className="grid gap-3">
              <Label htmlFor="accountCode">Account Code <span className="text-destructive">*</span></Label>
              <Select name="accountCode" onValueChange={handleAccountCodeSelectChange} value={formData.accountCode} required>
                <SelectTrigger id="accountCode" aria-label="Select account code">
                  <SelectValue placeholder="Select account code" />
                </SelectTrigger>
                <SelectContent>
                  {predefinedAccountCodes.map(code => (
                    <SelectItem key={code} value={code}>{code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="grid gap-3">
              <Label>Derived Price Level</Label>
              <Input value={derivedPriceLevel} readOnly disabled className="bg-muted/50" />
            </div>
            <div className="grid gap-3">
              <Label>Derived Zone</Label>
              <Input value={derivedZone} readOnly disabled className="bg-muted/50" />
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div className="grid gap-3">
              <Label htmlFor="accountType">Account Type <span className="text-destructive">*</span></Label>
              <Select name="accountType" onValueChange={handleAccountTypeChange} value={formData.accountType} required>
                <SelectTrigger id="accountType" aria-label="Select account type">
                  <SelectValue placeholder="Select account type" />
                </SelectTrigger>
                <SelectContent>
                  {ledgerAccountTypes.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
             <div className="grid gap-3">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleInputChange} />
            </div>
          </div>

          <div className="grid gap-3">
            <Label htmlFor="address">Address</Label>
            <Textarea id="address" name="address" value={formData.address} onChange={handleInputChange} className="min-h-24" />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="grid gap-3">
              <Label htmlFor="creditPeriod">Credit Period (days)</Label>
              <Input id="creditPeriod" name="creditPeriod" type="number" value={formData.creditPeriod || ''} onChange={handleInputChange} />
            </div>
            <div className="grid gap-3">
              <Label htmlFor="creditLimit">Credit Limit (₦)</Label>
              <Input id="creditLimit" name="creditLimit" type="number" step="0.01" value={formData.creditLimit || ''} onChange={handleInputChange} />
            </div>
          </div>

          <div className="grid gap-3">
            <Label htmlFor="bankDetails">Bank Details</Label>
            <Input id="bankDetails" name="bankDetails" placeholder="e.g., Main Street Bank, Chase, or Type bank name" value={formData.bankDetails} onChange={handleInputChange} />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (account ? 'Updating...' : 'Creating...') : (account ? 'Save Changes' : 'Create Account')}
        </Button>
      </div>
    </form>
  );
}
