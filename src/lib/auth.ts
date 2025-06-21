// src/lib/auth.ts
import { mockUsers, type User, type UserRole } from './users';
import { mockLedgerAccounts } from '@/lib/mockData';

const USER_ROLE_KEY = 'currentUserRole';
const USER_ID_KEY = 'currentUserId';
const USER_NAME_KEY = 'currentUserName';

export function loginUser(loginInput: string): { success: boolean; message?: string; user?: User } {
  // 1. Check for Admin/Finance/etc. by ID in mockUsers
  const standardUser = mockUsers.find(u => u.id.toLowerCase() === loginInput.toLowerCase());
  if (standardUser) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(USER_ROLE_KEY, standardUser.role);
      localStorage.setItem(USER_ID_KEY, standardUser.id);
      localStorage.setItem(USER_NAME_KEY, standardUser.name);
    }
    return { success: true, user: standardUser };
  }

  // 2. Check for Sales Rep by Name in mockLedgerAccounts
  const salesRepAccount = mockLedgerAccounts.find(
    acc => acc.accountType === 'Sales Rep' && acc.name.toLowerCase() === loginInput.toLowerCase()
  );

  if (salesRepAccount) {
    const salesRepUser: User = {
      id: salesRepAccount.id,
      name: salesRepAccount.name,
      role: 'SalesRep',
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem(USER_ROLE_KEY, salesRepUser.role);
      localStorage.setItem(USER_ID_KEY, salesRepUser.id);
      localStorage.setItem(USER_NAME_KEY, salesRepUser.name);
    }
    return { success: true, user: salesRepUser };
  }
  
  // 3. If no user found
  return { success: false, message: 'Invalid User ID or Name.' };
}

export function logoutUser(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(USER_ROLE_KEY);
    localStorage.removeItem(USER_ID_KEY);
    localStorage.removeItem(USER_NAME_KEY);
  }
}

export function isAuthenticated(): boolean {
  if (typeof window !== 'undefined') {
    return !!localStorage.getItem(USER_ROLE_KEY);
  }
  return false; // Cannot determine on server, assume not authenticated for client-side redirects
}

export function getCurrentUserRole(): UserRole | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(USER_ROLE_KEY) as UserRole | null;
  }
  return null;
}

export function getCurrentUserId(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(USER_ID_KEY);
  }
  return null;
}

export function getCurrentUserName(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(USER_NAME_KEY);
  }
  return null;
}
