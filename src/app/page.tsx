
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
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (isAuthenticated()) {
      const userRole = localStorage.getItem('currentUserRole');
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

    if (!username.trim() || !password.trim()) {
      setError('Username and password cannot be empty.');
      setIsLoading(false);
      return;
    }

    const loginResult = await loginUser(username, password);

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
      setError(loginResult.message || 'Invalid credentials.');
      toast({
        title: 'Login Failed',
        description: loginResult.message || 'Invalid username or password.',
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
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <Logo />
          </div>
          <CardTitle className="text-2xl">Welcome</CardTitle>
          <CardDescription>Enter your credentials to access the SAJ Foods Dashboard.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
             <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            {error && <p className="text-sm font-medium text-destructive text-center pt-1">{error}</p>}
            <Button type="submit" className="w-full !mt-6" disabled={isLoading}>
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
