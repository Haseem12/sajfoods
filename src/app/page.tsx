
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { loginUser, isAuthenticated } from '@/lib/auth'; 
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import Logo from '@/components/layout/Logo';

export default function LoginPage() {
  const [userId, setUserId] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    // If user is already authenticated, redirect them away from login page
    if (isAuthenticated()) {
      // Perform role-based redirect if already authenticated
      const userRole = localStorage.getItem('currentUserRole'); // Assuming role is stored
      if (userRole === 'MarketingManager') {
        router.replace('/marketing-dashboard');
      } else if (userRole === 'SalesRep') {
        router.replace('/sales-rep-dashboard');
      } else {
        router.replace('/dashboard');
      }
    }
  }, [router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    if (!userId.trim()) {
      setError('User ID cannot be empty.');
      setIsLoading(false);
      return;
    }

    const loginResult = loginUser(userId);

    if (loginResult.success && loginResult.user) {
      toast({
        title: 'Login Successful',
        description: `Welcome, ${loginResult.user.name}! Role: ${loginResult.user.role}`,
      });
      // Role-specific redirection
      if (loginResult.user.role === 'MarketingManager') {
        router.push('/marketing-dashboard');
      } else if (loginResult.user.role === 'SalesRep') {
        router.push('/sales-rep-dashboard');
      } else {
        router.push('/dashboard'); // Default dashboard for other roles
      }
    } else {
      setError(loginResult.message || 'Invalid User ID.');
      toast({
        title: 'Login Failed',
        description: loginResult.message || 'Invalid User ID.',
        variant: 'destructive',
      });
    }
    setIsLoading(false);
  };
  
  if (typeof window !== 'undefined' && isAuthenticated()) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-muted/40">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/40 px-4">
      <Card className="w-full max-w-md shadow-xl"> {/* Increased max-w for more space */}
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <Logo />
          </div>
          <CardTitle className="text-2xl">Welcome</CardTitle>
          <CardDescription>Enter your User ID to access the SAJ Foods Dashboard.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userId">User ID</Label>
              <Input
                id="userId"
                type="text"
                placeholder="Enter your User ID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            {/* Guidance Text */}
            <div className="pt-2 space-y-3 text-left px-1"> {/* Added text-left and padding */}
              <div className="p-3 border rounded-md bg-muted/30">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground block mb-1">Administrators, Finance, Store, Purchases, Marketing Managers:</strong>
                  Please enter your assigned alphanumeric User ID (e.g., ADMIN001, MKTG001, FIN001).
                </p>
              </div>
              <div className="p-3 border rounded-md bg-muted/30">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground block mb-1">Sales Representatives:</strong>
                  Please enter your Sales Rep ID (this is typically your Ledger Account ID, e.g., REP001 or a system-generated ID like ledger_...).
                </p>
              </div>
            </div>
            {/* End Guidance Text */}

            {error && <p className="text-sm font-medium text-destructive text-center pt-1">{error}</p>}
            <Button type="submit" className="w-full !mt-6" disabled={isLoading}> {/* Added !mt-6 for spacing */}
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
