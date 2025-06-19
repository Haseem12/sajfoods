
"use client"; 
import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  SidebarProvider,
  SidebarInset,
} from '@/components/ui/sidebar';
import AppSidebar from './AppSidebar';
import AppHeader from './AppHeader';
import { isAuthenticated, getCurrentUserRole } from '@/lib/auth'; 
import { Loader2 } from 'lucide-react';
import type { UserRole } from '@/lib/users';
import { Button } from '@/components/ui/button'; // Added Button import

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true); // Default to true
  const [isMounted, setIsMounted] = React.useState(false);
  const [isAuthorized, setIsAuthorized] = React.useState(false); 
  const [isAuthCheckComplete, setIsAuthCheckComplete] = React.useState(false);
  
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    setIsMounted(true);
    const userRole = getCurrentUserRole();
    
    const cookieValue = document.cookie
      .split('; ')
      .find(row => row.startsWith('sidebar_state='))
      ?.split('=')[1];

    let initialSidebarOpenState = true; // Default for most users
    if (cookieValue !== undefined) {
      initialSidebarOpenState = cookieValue === 'true';
    } else if (userRole === 'SalesRep') {
      initialSidebarOpenState = false; // SalesRep defaults to collapsed if no cookie
    }
    setIsSidebarOpen(initialSidebarOpenState);
    
    // Authentication and Authorization check
    const authenticated = isAuthenticated();

    if (!authenticated && pathname !== '/') {
      router.replace('/');
      setIsAuthCheckComplete(true);
      return;
    }

    if (pathname.startsWith('/admin')) {
      if (userRole === 'Admin') {
        setIsAuthorized(true);
      } else {
        setIsAuthorized(false);
        if (authenticated) router.replace('/dashboard'); 
        else router.replace('/'); 
      }
    } else {
      setIsAuthorized(true); 
    }
    setIsAuthCheckComplete(true);

  }, [pathname, router]);

  const handleSidebarOpenChange = (open: boolean) => {
    setIsSidebarOpen(open);
    if (typeof window !== 'undefined') {
      document.cookie = `sidebar_state=${open}; path=/; max-age=${60 * 60 * 24 * 7}`; 
    }
  };
  
  if (!isMounted || !isAuthCheckComplete) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-muted/40">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (pathname === '/') {
    return <>{children}</>;
  }
  
  if (!isAuthorized && pathname.startsWith('/admin')) {
     return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-muted/40 text-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-destructive mb-4" />
        <p className="text-lg font-semibold text-destructive">Access Denied</p>
        <p className="text-muted-foreground">You do not have permission to view this page.</p>
        <Button onClick={() => router.push('/dashboard')} className="mt-4">Go to Dashboard</Button>
      </div>
    );
  }

  return (
    <SidebarProvider open={isSidebarOpen} onOpenChange={handleSidebarOpenChange} defaultOpen={isSidebarOpen}>
      <div className="flex min-h-screen">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col">
          <AppHeader />
          <main className="flex-1 p-6 bg-background overflow-y-auto">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
