// src/lib/users.ts

export type UserRole = 'Finance' | 'SalesCoordinator' | 'Purchases' | 'Store' | 'Admin' | 'MarketingManager' | 'SalesRep' | 'Production' | 'Inventory' | 'Packaging';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  password?: string; // Password can be optional on the type, but present in mock data
}

// This mock data is now the source of truth for client-side authentication.
// The password for all users is 'password123'
export const mockUsers: User[] = [
  { id: 'user_admin', name: 'Admin User', role: 'Admin', password: 'password123' },
  { id: 'user_finance', name: 'Finance User', role: 'Finance', password: 'password123' },
  { id: 'user_marketman', name: 'Marketing Manager', role: 'MarketingManager', password: 'password123' },
  { id: 'user_salescoord', name: 'Sales Coordinator', role: 'SalesCoordinator', password: 'password123' },
  { id: 'user_salesrep', name: 'Sales Rep', role: 'SalesRep', password: 'password123' },
  { id: 'user_purchase', name: 'Purchasing User', role: 'Purchases', password: 'password123' },
  { id: 'user_store', name: 'Store Manager', role: 'Store', password: 'password123' },
  { id: 'user_production', name: 'Production User', role: 'Production', password: 'password123' },
  { id: 'user_milk_collection', name: 'Milk Collector', role: 'Store', password: 'password123' }, // Milk collection maps to Store role
  { id: 'user_inventory', name: 'Inventory User', role: 'Inventory', password: 'password123' },
  { id: 'user_packaging', name: 'Packaging User', role: 'Packaging', password: 'password123' },
];
