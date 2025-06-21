// src/lib/users.ts

export type UserRole = 'Finance' | 'SalesCoordinator' | 'Purchases' | 'Store' | 'Admin' | 'MarketingManager' | 'SalesRep';

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

// Note: SalesRep users are now authenticated via Ledger Accounts by their full name.
// Only non-sales-rep users who log in by ID should be listed here.
export const mockUsers: User[] = [
  { id: 'ADMIN001', name: 'Adama Admin', role: 'Admin' },
  { id: 'MKTG001', name: 'Maryam MarketingMgr', role: 'MarketingManager' },
  
  { id: 'FIN001', name: 'Fatimah Finance', role: 'Finance' },
  { id: 'FIN002', name: 'Farouk Accounts', role: 'Finance' },
  { id: 'SALES001', name: 'Samira SalesCoord', role: 'SalesCoordinator' },
  { id: 'SALES002', name: 'Sadiq SalesOldRep', role: 'SalesCoordinator' },
  { id: 'PURCH001', name: 'Pius Purchases', role: 'Purchases' },
  { id: 'STORE001', name: 'Stella Storekeep', role: 'Store' },
];
