
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, PackagePlus, Layers, UserCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { href: '/sales-rep-dashboard', label: 'Home', icon: Home },
  { href: '/sales-rep-dashboard/distribute', label: 'Distribute', icon: PackagePlus }, // Placeholder link
  { href: '/sales-rep-dashboard/my-stock', label: 'My Stock', icon: Layers }, // Placeholder link
  { href: '/sales-rep-dashboard/profile', label: 'Profile', icon: UserCircle }, // Placeholder link
];

export default function BottomNavigationBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t bg-card text-card-foreground shadow-lg md:hidden">
      <div className="mx-auto flex h-16 max-w-md items-center justify-around px-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/sales-rep-dashboard' && pathname.startsWith(item.href));
          return (
            <Link key={item.label} href={item.href} passHref>
              <div className={cn(
                "flex flex-col items-center justify-center p-2 rounded-md transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-primary/80"
              )}>
                <item.icon className="h-6 w-6" />
                <span className={cn("text-xs mt-0.5", isActive ? "font-medium" : "")}>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
