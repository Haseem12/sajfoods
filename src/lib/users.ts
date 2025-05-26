// src/lib/users.ts

export type UserRole = 'Finance' | 'SalesCoordinator' | 'Purchases' | 'Store' | 'Admin';

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

export const mockUsers: User[] = [
  { id: 'FIN001', name: 'Fatimah Finance', role: 'Finance' },
  { id: 'FIN002', name: 'Farouk Accounts', role: 'Finance' },
  { id: 'SALES001', name: 'Samira SalesCoord', role: 'SalesCoordinator' },
  { id: 'SALES002', name: 'Sadiq SalesRep', role: 'SalesCoordinator' }, // Assuming SalesRep also has SalesCoordinator role for menu
  { id: 'PURCH001', name: 'Pius Purchases', role: 'Purchases' },
  { id: 'STORE001', name: 'Stella Storekeep', role: 'Store' },
  { id: 'ADMIN001', name: 'Adama Admin', role: 'Admin' },
  // Add more mock users as needed
];
