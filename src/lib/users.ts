
// src/lib/users.ts

export type UserRole = 'Finance' | 'SalesCoordinator' | 'Purchases' | 'Store' | 'Admin' | 'MarketingManager' | 'SalesRep' | 'Production';

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

// This mock data is now deprecated as users are managed in the database.
// The array is kept to prevent build errors in any files that might still import it,
// but it should no longer be used for authentication.
export const mockUsers: User[] = [];
