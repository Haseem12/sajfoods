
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
import { LayoutGrid, ShoppingCart, FileText as ReportIconOriginal, Package, BookUser, ReceiptText, ClipboardList, Warehouse, Layers, ListChecks, NotebookPen, ClipboardSignature, Activity, FileText, BarChart3, ShieldCheck, UserCheck, UserPlus, PackagePlus, UserCircle, CheckSquare, Factory, Milk as MilkIcon, TestTube2, Archive, PlusCircle, PackageCheck, History } from 'lucide-react'; 
import { cn } from '@/lib/utils';
import Logo from './Logo';
import type { UserRole } from '@/lib/users'; 
import { getCurrentUserRole } from '@/lib/auth';
import { useEffect, useState, useMemo } from 'react';

// ====================================================================================
// HOW TO MANAGE NAVIGATION
// ====================================================================================
// This file controls the navigation links shown in the sidebar for different users.
// To change the navigation, you can edit the `allNavItems` array below.
//
// Each item in the array is an object with:
// - href: The URL path for the link (e.g., '/dashboard').
// - label: The text that appears for the link (e.g., 'Main Dashboard').
// - icon: The icon component to display (from lucide-react).
// - roles: An array of UserRole types who can see this link. 
//          (User roles are defined in `src/lib/users.ts`)
//
// Example: To add a new link for only 'Admin' and 'Finance' users:
// { 
//   href: '/new-finance-report', 
//   label: 'Finance Report', 
//   icon: BarChart3, 
//   roles: ['Admin', 'Finance'] 
// }
//
// The application logic automatically shows the correct links based on the
// logged-in user's role. 'Admin' users can see all links by default.
// ====================================================================================


interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[]; 
}

const dashboardsToRemove = ['/dashboard', '/marketing-dashboard', '/sales-rep-dashboard', '/inventory-dashboard', '/packaging-dashboard', '/production'];

// Define all navigation items with their roles
const allNavItems: NavItem[] = [
  // General Dashboards
  { href: '/dashboard', label: 'Main Dashboard', icon: LayoutGrid, roles: ['Finance', 'SalesCoordinator', 'Admin'] }, 
  { href: '/marketing-dashboard', label: 'Marketing Dashboard', icon: ShieldCheck, roles: ['MarketingManager', 'Admin'] },
  { href: '/sales-rep-dashboard', label: 'Sales Rep Home', icon: LayoutGrid, roles: ['SalesRep', 'Admin'] }, 
  { href: '/inventory-dashboard', label: 'Inventory Dashboard', icon: Archive, roles: ['Inventory', 'Admin'] },
  { href: '/packaging-dashboard', label: 'Packaging Dashboard', icon: Package, roles: ['Packaging', 'Admin'] },
  { href: '/production', label: 'Production Dashboard', icon: Factory, roles: ['Production', 'Admin'] },
  
  // Core Modules (Common)
  { href: '/activities', label: 'Overall Activities', icon: Activity, roles: ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin', 'MarketingManager', 'SalesRep', 'Production', 'Inventory', 'Packaging'] },
  { href: '/invoices', label: 'My Invoices', icon: FileText, roles: ['SalesCoordinator', 'Admin', 'MarketingManager', 'SalesRep'] }, 
  { href: '/report', label: 'About the App', icon: ReportIconOriginal, roles: ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin', 'MarketingManager', 'SalesRep', 'Production', 'Inventory', 'Packaging'] },

  // Inventory Role Links
  { href: '/products', label: 'Products Catalog', icon: Package, roles: ['Admin', 'Inventory'] }, 
  { href: '/products/stock-management', label: 'Product Stock Mgt.', icon: Layers, roles: ['Admin', 'Inventory'] },
  { href: '/products/stock-management/add', label: 'Add Product Stock', icon: PlusCircle, roles: ['Admin', 'Inventory'] },
  { href: '/products/stock-management/log', label: 'Product Stock Log', icon: ListChecks, roles: ['Admin', 'Inventory'] },
  { href: '/products/net-sales-report', label: 'Net Sales Report', icon: BarChart3, roles: ['Admin', 'Inventory', 'Finance'] },
  { href: '/inventory-dashboard/pending-approvals', label: 'Pending Approvals', icon: PackageCheck, roles: ['Admin', 'Inventory'] },
  { href: '/inventory-dashboard/submission-history', label: 'Submission History', icon: History, roles: ['Admin', 'Inventory', 'Packaging'] },


  // Sales Coordinator Specific
  { href: '/sales', label: 'All Sales Records', icon: ShoppingCart, roles: ['SalesCoordinator', 'Admin', 'MarketingManager'] }, 
  { href: '/ledger-accounts', label: 'Ledger Accounts', icon: BookUser, roles: ['Admin', 'Finance', 'MarketingManager', 'SalesCoordinator'] },

  // Finance Specific
  { href: '/receipts', label: 'Receipts', icon: ReceiptText, roles: ['Finance', 'Admin'] },
  { href: '/receipts/activity-log', label: 'Receipt Log', icon: ListChecks, roles: ['Finance', 'Admin'] },
  { href: '/credit-notes', label: 'Credit Notes', icon: NotebookPen, roles: ['Finance', 'Admin'] },
  
  // Purchases, Store, Packaging Specific
  { href: '/purchases', label: 'Purchase Orders', icon: ClipboardList, roles: ['Purchases', 'Admin'] },
  { href: '/store', label: 'Store Inventory', icon: Warehouse, roles: ['Store', 'Admin', 'Production', 'Purchases', 'Inventory', 'Packaging'] },
  { href: '/store/usage', label: 'Material Usage', icon: ClipboardSignature, roles: ['Store', 'Admin', 'Production', 'Packaging'] },
  { href: '/packaging-dashboard/submit-product', label: 'Submit Product', icon: PackageCheck, roles: ['Admin', 'Packaging'] },
  
  // Production & Milk Collection
  { href: '/milk-collection', label: 'Milk Collection', icon: MilkIcon, roles: ['Admin', 'Store', 'Production'] },
  { href: '/production/new-batch', label: 'New Production Batch', icon: PlusCircle, roles: ['Production', 'Admin'] },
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
      if (currentUserRole === 'Admin') return true;
      return item.roles.includes(currentUserRole);
    });
    
    // Role-specific dashboard and navigation adjustments
    let primaryDashboardHref = '/dashboard';

    switch (currentUserRole) {
      case 'MarketingManager':
        primaryDashboardHref = '/marketing-dashboard';
        break;
      case 'SalesRep':
        primaryDashboardHref = '/sales-rep-dashboard';
        break;
      case 'Inventory':
        primaryDashboardHref = '/inventory-dashboard';
        break;
      case 'Packaging':
        primaryDashboardHref = '/packaging-dashboard';
        break;
      case 'Production':
        primaryDashboardHref = '/production';
        break;
      case 'Store':
         primaryDashboardHref = '/store';
        break;
      case 'Purchases':
        primaryDashboardHref = '/purchases';
        break;
    }
    
    // Filter out all other main dashboards except the one for the current role
    itemsToDisplay = itemsToDisplay.filter(item => 
        !dashboardsToRemove.includes(item.href) || item.href === primaryDashboardHref
    );

    // Ensure the primary dashboard is at the top if it exists in the filtered list
    const primaryDashboardIndex = itemsToDisplay.findIndex(item => item.href === primaryDashboardHref);
    if (primaryDashboardIndex > 0) {
        const [primaryDashboard] = itemsToDisplay.splice(primaryDashboardIndex, 1);
        itemsToDisplay.unshift(primaryDashboard);
    }

    // Ensure items are unique by href in case of logic overlap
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
                  isActive={pathname === item.href || (item.href !== '/' && ![...dashboardsToRemove, '/production', '/store', '/purchases'].includes(item.href) && pathname.startsWith(item.href))}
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
