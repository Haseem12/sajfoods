// src/lib/users.ts

export type UserRole = 'Finance' | 'SalesCoordinator' | 'Purchases' | 'Store' | 'Admin' | 'MarketingManager' | 'SalesRep';

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

export const mockUsers: User[] = [
  { id: 'FIN001', name: 'Fatimah Finance', role: 'Finance' },
  { id: 'FIN002', name: 'Farouk Accounts', role: 'Finance' },
  { id: 'SALES001', name: 'Samira SalesCoord', role: 'SalesCoordinator' },
  { id: 'SALES002', name: 'Sadiq SalesOldRep', role: 'SalesCoordinator' }, // Existing, maybe re-evaluate role if SalesRep is distinct
  { id: 'PURCH001', name: 'Pius Purchases', role: 'Purchases' },
  { id: 'STORE001', name: 'Stella Storekeep', role: 'Store' },
  { id: 'ADMIN001', name: 'Adama Admin', role: 'Admin' },
  { id: 'MKTG001', name: 'Maryam MarketingMgr', role: 'MarketingManager' },
  { id: 'REP001', name: 'Rami SalesRep', role: 'SalesRep' },
  { id: 'REP002', name: 'Rania SalesRep', role: 'SalesRep' },
];
