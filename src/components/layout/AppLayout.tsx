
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
import { Button } from '@/components/ui/button';
import BottomNavigationBar from './BottomNavigationBar'; // Import the new component
import { useIsMobile } from '@/hooks/use-mobile'; // Import useIsMobile
import { cn } from '@/lib/utils'; // Added import for cn

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const [isMounted, setIsMounted] = React.useState(false);
  const [isAuthorized, setIsAuthorized] = React.useState(false); 
  const [isAuthCheckComplete, setIsAuthCheckComplete] = React.useState(false);
  const [currentUserRole, setCurrentUserRole] = React.useState<UserRole | null>(null); // State for role

  const router = useRouter();
  const pathname = usePathname();
  const isMobile = useIsMobile(); // Get mobile status

  React.useEffect(() => {
    setIsMounted(true);
    const userRole = getCurrentUserRole();
    setCurrentUserRole(userRole); // Set role in state
    
    const cookieValue = document.cookie
      .split('; ')
      .find(row => row.startsWith('sidebar_state='))
      ?.split('=')[1];

    let initialSidebarOpenState = true; 
    if (cookieValue !== undefined) {
      initialSidebarOpenState = cookieValue === 'true';
    } else if (userRole === 'SalesRep') {
      initialSidebarOpenState = false; 
    }
    setIsSidebarOpen(initialSidebarOpenState);
    
    const authenticated = isAuthenticated();
    let intendedDestination = '/dashboard';
    if(userRole === 'MarketingManager') intendedDestination = '/marketing-dashboard';
    if(userRole === 'SalesRep') intendedDestination = '/sales-rep-dashboard';
    if(userRole === 'Inventory') intendedDestination = '/inventory-dashboard';
    if(userRole === 'Packaging') intendedDestination = '/packaging-dashboard';
    if(userRole === 'Production') intendedDestination = '/production';
    if(userRole === 'Purchases') intendedDestination = '/purchases';
    if(userRole === 'Store') intendedDestination = '/store';


    if (!authenticated && pathname !== '/') {
      router.replace('/');
      setIsAuthCheckComplete(true);
      return;
    }
    
    if (authenticated && pathname === '/') {
        router.replace(intendedDestination);
        setIsAuthCheckComplete(true);
        return;
    }

    if (pathname.startsWith('/admin')) {
      if (userRole === 'Admin') {
        setIsAuthorized(true);
      } else {
        setIsAuthorized(false);
        if (authenticated) router.replace(intendedDestination); 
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

  const showSidebar = !(currentUserRole === 'SalesRep' && isMobile);
  const showBottomNav = currentUserRole === 'SalesRep' && isMobile;

  return (
    <SidebarProvider open={isSidebarOpen} onOpenChange={handleSidebarOpenChange} defaultOpen={isSidebarOpen}>
      <div className="flex min-h-screen">
        {showSidebar && <AppSidebar />}
        <SidebarInset className={cn("flex-1 flex flex-col", showBottomNav ? "pb-16" : "")}> {/* Add padding-bottom if bottom nav is shown */}
          <AppHeader />
          <main className="flex-1 p-6 bg-background overflow-y-auto">
            {children}
          </main>
        </SidebarInset>
        {showBottomNav && <BottomNavigationBar />}
      </div>
    </SidebarProvider>
  );
}
