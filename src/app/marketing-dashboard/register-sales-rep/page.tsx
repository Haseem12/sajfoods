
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
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [newlyCreatedRepName, setNewlyCreatedRepName] = useState<string | null>(null);
  const { toast } = useToast();

  const handleRegisterSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setNewlyCreatedRepName(null);

    if (!username.trim() || !password.trim()) {
      toast({
        title: "Validation Error",
        description: "Username and password cannot be empty.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('https://sajfoods.net/sales/api/users.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            action: 'create', // Explicitly set the action
            username: username, 
            password: password, 
            role: 'SalesRep' 
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast({
          title: "Registration Successful",
          description: `Sales Representative "${result.user.username}" has been created.`,
        });
        setNewlyCreatedRepName(result.user.username);
        setUsername(''); // Clear the form
        setPassword('');
      } else {
        throw new Error(result.error || "An unknown error occurred on the server.");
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

  const resetForm = () => {
    setNewlyCreatedRepName(null);
    setUsername('');
    setPassword('');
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
                Enter a username and temporary password for the new representative.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g., janesmith"
                    required
                    disabled={isLoading}
                  />
                </div>
                 <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter a secure password"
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
                They can now log in using their username:
              </p>
              <div className="flex items-center justify-center gap-2 p-3 border rounded-md bg-muted">
                <strong className="text-xl font-mono">{newlyCreatedRepName}</strong>
              </div>
              <p className="text-sm text-muted-foreground">
                Please communicate the username and password to the new Sales Representative.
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

    