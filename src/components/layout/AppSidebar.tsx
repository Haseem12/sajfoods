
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
import { LayoutGrid, ShoppingCart, FileText as ReportIcon, Package, BookUser, ReceiptText, ClipboardList, Warehouse, Layers, ListChecks, NotebookPen, ClipboardSignature, Activity, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import Logo from './Logo';

// Define user roles
type UserRole = 'Finance' | 'SalesCoordinator' | 'Purchases' | 'Store' | 'Admin';

// --- SIMULATE CURRENT USER ROLE ---
// Change this value to test different roles (e.g., 'SalesCoordinator', 'Purchases', 'Store', 'Admin')
const currentUserRole: UserRole = 'Finance';
// In a real application, this would come from your authentication state management.

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[]; // Roles that can access this item
}

// Define all possible navigation items with their associated roles
const allNavItems: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: LayoutGrid, roles: ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin'] },
  { href: '/activities', label: 'Overall Activities', icon: Activity, roles: ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin'] },
  { href: '/sales', label: 'Sales', icon: ShoppingCart, roles: ['SalesCoordinator', 'Admin'] },
  { href: '/invoices', label: 'Invoices', icon: FileText, roles: ['SalesCoordinator', 'Admin'] },
  { href: '/receipts', label: 'Receipts', icon: ReceiptText, roles: ['Finance', 'Admin'] },
  { href: '/receipts/activity-log', label: 'Receipt Log', icon: ListChecks, roles: ['Finance', 'Admin'] },
  { href: '/credit-notes', label: 'Credit Notes', icon: NotebookPen, roles: ['Finance', 'Admin'] },
  { href: '/purchases', label: 'Purchases', icon: ClipboardList, roles: ['Purchases', 'Admin'] },
  { href: '/products', label: 'Products', icon: Package, roles: ['SalesCoordinator', 'Admin'] },
  { href: '/products/stock-management', label: 'Product Stock', icon: Layers, roles: ['SalesCoordinator', 'Admin'] },
  { href: '/store', label: 'Store Items', icon: Warehouse, roles: ['Store', 'Admin'] },
  { href: '/store/usage', label: 'Material Usage', icon: ClipboardSignature, roles: ['Store', 'Admin'] },
  { href: '/ledger-accounts', label: 'Ledger Accounts', icon: BookUser, roles: ['SalesCoordinator', 'Admin'] },
  { href: '/report', label: 'About the App', icon: ReportIcon, roles: ['Finance', 'SalesCoordinator', 'Purchases', 'Store', 'Admin'] },
];


export default function AppSidebar() {
  const pathname = usePathname();

  // Filter navItems based on the currentUserRole
  // An item is shown if the currentUserRole is included in its 'roles' array.
  const navItems = allNavItems.filter(item => item.roles.includes(currentUserRole));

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
                  isActive={pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))}
                  tooltip={item.label}
                >
                  <span> {/* Content wrapped in a span to be a single child for Slot */}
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
