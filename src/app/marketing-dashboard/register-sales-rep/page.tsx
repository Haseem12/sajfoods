
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Copy, UserPlus, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export default function RegisterSalesRepPage() {
  const [repName, setRepName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [newlyCreatedRepName, setNewlyCreatedRepName] = useState<string | null>(null);
  const { toast } = useToast();

  const handleRegisterSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    if (!repName.trim()) {
      toast({
        title: "Validation Error",
        description: "Sales Representative name cannot be empty.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('https://sajfoods.net/busa-api/database/create_sales_rep.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: repName }),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "Failed to read server error response.");
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }

      const result = await response.json();

      if (result.success) {
        toast({
          title: "Registration Successful",
          description: `Sales Representative "${repName}" has been created.`,
        });
        setNewlyCreatedRepName(repName);
        setRepName(''); // Clear the form
      } else {
        throw new Error(result.message || "An unknown error occurred on the server.");
      }

    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Copied to Clipboard!",
        description: `Name: ${text}`,
      });
    }).catch(err => {
      console.error('Failed to copy: ', err);
      toast({
        title: "Copy Failed",
        description: "Could not copy the name.",
        variant: "destructive",
      });
    });
  };

  const resetForm = () => {
    setNewlyCreatedRepName(null);
    setRepName('');
  };

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 pb-4 mb-4 border-b">
        <Link href="/marketing-dashboard" passHref>
          <Button variant="outline" size="icon" className="h-7 w-7">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Marketing Dashboard</span>
          </Button>
        </Link>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          Register New Sales Representative
        </h1>
      </header>
      
      <div className="max-w-md mx-auto w-full">
        {!newlyCreatedRepName ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus />
                Create New Sales Rep
              </CardTitle>
              <CardDescription>
                Enter the full name of the new representative. This name will be used for login.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="repName">Full Name</Label>
                  <Input
                    id="repName"
                    value={repName}
                    onChange={(e) => setRepName(e.target.value)}
                    placeholder="e.g., Jane Smith"
                    required
                    disabled={isLoading}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Registering...
                    </>
                  ) : (
                    'Register Representative'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-center text-2xl text-green-600">Sales Rep Registered!</CardTitle>
              <CardDescription className="text-center">
                Sales Representative "{newlyCreatedRepName}" has been created.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <p className="text-lg">
                They can now log in using their full name:
              </p>
              <div className="flex items-center justify-center gap-2 p-3 border rounded-md bg-muted">
                <strong className="text-xl font-mono">{newlyCreatedRepName}</strong>
                <Button variant="ghost" size="icon" onClick={() => copyToClipboard(newlyCreatedRepName)} title="Copy Name">
                  <Copy className="h-5 w-5" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Please communicate this to the new Sales Representative. They must enter their full name exactly as shown above to sign in.
              </p>
              <Button onClick={resetForm} className="w-full mt-4">
                Register Another Sales Rep
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
