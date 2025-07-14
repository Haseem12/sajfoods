
// src/components/layout/AppSidebar.tsx
"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { LayoutGrid, ShoppingCart, FileText as ReportIconOriginal, Package, BookUser, ReceiptText, ClipboardList, Warehouse, Layers, ListChecks, NotebookPen, ClipboardSignature, Activity, FileText, BarChart3, ShieldCheck, UserCheck, UserPlus, PackagePlus, UserCircle, CheckSquare, Factory, Milk as MilkIcon, TestTube2 } from 'lucide-react'; 
import { cn } from '@/lib/utils';
import Logo from './Logo';
import type { UserRole } from '@/lib/users'; 
import { getCurrentUserRole } from '@/lib/auth';
import { useEffect, useState, useMemo } from 'react';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[]; 
}

// Define all navigation items with their roles
const allNavItems: NavItem[] = [
  // General Dashboards - now more specific or removed for certain roles later
  { href: '/dashboard', label: 'Main Dashboard', icon: LayoutGrid, roles: ['Finance', 'SalesCoordinator', 'Admin'] }, 
  { href: '/marketing-dashboard', label: 'Marketing Dashboard', icon: ShieldCheck, roles: ['MarketingManager', 'Admin'] },
  { href: '/sales-rep-dashboard', label: 'Sales Rep Home', icon: LayoutGrid, roles: ['SalesRep', 'Admin'] }, 
  
  // Core Modules (Common)
  { href: '/activities', label: 'Overall Activities', icon: Activity, roles: ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin', 'MarketingManager', 'SalesRep', 'Production'] },
  { href: '/products', label: 'Products Catalog', icon: Package, roles: ['SalesCoordinator', 'Admin', 'Finance', 'Purchases', 'Store', 'MarketingManager', 'SalesRep', 'Production'] }, 
  { href: '/invoices', label: 'My Invoices', icon: FileText, roles: ['SalesCoordinator', 'Admin', 'MarketingManager', 'SalesRep'] }, 
  { href: '/report', label: 'About the App', icon: ReportIconOriginal, roles: ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin', 'MarketingManager', 'SalesRep', 'Production'] },

  // Sales Coordinator Specific (or also for Admin/Finance)
  { href: '/sales', label: 'All Sales Records', icon: ShoppingCart, roles: ['SalesCoordinator', 'Admin', 'MarketingManager'] }, 
  { href: '/products/stock-management', label: 'Product Stock Mgt.', icon: Layers, roles: ['SalesCoordinator', 'Store', 'Admin', 'Finance', 'Production'] },
  { href: '/products/net-sales-report', label: 'Net Sales Report', icon: BarChart3, roles: ['SalesCoordinator', 'Finance', 'Admin', 'MarketingManager'] },
  { href: '/ledger-accounts', label: 'Ledger Accounts', icon: BookUser, roles: ['SalesCoordinator', 'Admin', 'Finance', 'Purchases', 'MarketingManager'] },

  // Finance Specific
  { href: '/receipts', label: 'Receipts', icon: ReceiptText, roles: ['Finance', 'Admin'] },
  { href: '/receipts/activity-log', label: 'Receipt Log', icon: ListChecks, roles: ['Finance', 'Admin'] },
  { href: '/credit-notes', label: 'Credit Notes', icon: NotebookPen, roles: ['Finance', 'Admin'] },
  
  // Purchases & Store Specific
  { href: '/purchases', label: 'Purchase Orders', icon: ClipboardList, roles: ['Purchases', 'Admin'] },
  { href: '/store', label: 'Store Inventory', icon: Warehouse, roles: ['Store', 'Admin', 'Production', 'Purchases'] },
  { href: '/store/usage', label: 'Material Usage', icon: ClipboardSignature, roles: ['Store', 'Admin', 'Production'] },
  
  // Production & Milk Collection
  { href: '/milk-collection', label: 'Milk Collection', icon: MilkIcon, roles: ['Admin', 'Store', 'Production'] },
  { href: '/production', label: 'Production', icon: Factory, roles: ['Admin', 'Production'] },
  { href: '/production/quality-assurance', label: 'Quality Assurance', icon: TestTube2, roles: ['Production', 'Admin'] },


  // Marketing Manager Specific
  { href: '/marketing-dashboard/register-sales-rep', label: 'Register Sales Rep', icon: UserPlus, roles: ['MarketingManager', 'Admin'] },
  { href: '/marketing-dashboard/assign-goods', label: 'Assign Goods to Reps', icon: PackagePlus, roles: ['MarketingManager', 'Admin'] }, 
  { href: '/marketing-dashboard/validate-sales', label: 'Validate Sales', icon: CheckSquare, roles: ['MarketingManager', 'Admin'] },
  
  // SalesRep Specific (Sidebar Fallback for Desktop)
  { href: '/sales-rep-dashboard/distribute', label: 'Distribute Goods', icon: PackagePlus, roles: ['SalesRep', 'Admin'] }, 
  { href: '/sales-rep-dashboard/my-stock', label: 'My Assigned Stock', icon: Layers, roles: ['SalesRep', 'Admin'] }, 
  { href: '/sales-rep-dashboard/profile', label: 'My Profile', icon: UserCircle, roles: ['SalesRep', 'Admin'] }, 
];


export default function AppSidebar() {
  const pathname = usePathname();
  const [currentUserRole, setCurrentUserRole] = useState<UserRole | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setCurrentUserRole(getCurrentUserRole());
  }, []);

  const navItems = useMemo(() => {
    if (!isMounted || !currentUserRole) return [];

    let itemsToDisplay = allNavItems.filter(item => {
      if (currentUserRole === 'Admin') return true; // Admin sees all items defined for Admin
      return item.roles.includes(currentUserRole);
    });
    
    // Role-specific dashboard and navigation adjustments
    if (currentUserRole === 'MarketingManager') {
      itemsToDisplay = itemsToDisplay.filter(item => item.href !== '/dashboard' && item.href !== '/sales-rep-dashboard');
      const marketingHome = allNavItems.find(item => item.href === '/marketing-dashboard' && item.roles.includes('MarketingManager'));
      if (marketingHome && !itemsToDisplay.some(item => item.href === marketingHome.href)) {
        itemsToDisplay.unshift(marketingHome); 
      }
    } else if (currentUserRole === 'SalesRep') {
      itemsToDisplay = itemsToDisplay.filter(item =>
        item.href !== '/dashboard' &&
        item.href !== '/marketing-dashboard' &&
        item.href !== '/marketing-dashboard/register-sales-rep' &&
        item.href !== '/marketing-dashboard/assign-goods' &&
        item.href !== '/marketing-dashboard/validate-sales' &&
        item.href !== '/sales' // SalesReps don't see "All Sales Records"
      );
      const salesRepHome = allNavItems.find(item => item.href === '/sales-rep-dashboard' && item.roles.includes('SalesRep'));
      if (salesRepHome && !itemsToDisplay.some(item => item.href === salesRepHome.href)) {
        itemsToDisplay.unshift(salesRepHome); 
      }
    } else if (currentUserRole === 'Store') {
        itemsToDisplay = itemsToDisplay.filter(item => item.href !== '/dashboard');
    } else if (currentUserRole === 'Production') {
        itemsToDisplay = itemsToDisplay.filter(item => item.href !== '/dashboard');
    } else if (currentUserRole === 'Purchases') {
        itemsToDisplay = itemsToDisplay.filter(item => item.href !== '/dashboard');
    }

    // Ensure items are unique by href in case of unshift logic
    const uniqueItems = Array.from(new Set(itemsToDisplay.map(item => item.href)))
      .map(href => itemsToDisplay.find(item => item.href === href)!);

    return uniqueItems;
  }, [isMounted, currentUserRole]);

  if (!isMounted) {
    return (
      <Sidebar collapsible="icon" side="left" className="border-r">
        <SidebarHeader className="p-4">
          <Logo/>
        </SidebarHeader>
        <SidebarContent>
        </SidebarContent>
      </Sidebar>
    );
  }
  
  return (
    <Sidebar collapsible="icon" side="left" className="border-r">
      <SidebarHeader className="p-4">
        <Logo/>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <Link href={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.href || (item.href !== '/' && !['/dashboard', '/marketing-dashboard', '/sales-rep-dashboard'].includes(item.href) && pathname.startsWith(item.href))}
                  tooltip={item.label}
                >
                  <span> 
                    <item.icon />
                    <span>{item.label}</span>
                  </span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}
