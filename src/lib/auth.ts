
// src/lib/auth.ts
import { mockUsers, type User, type UserRole } from './users';

const USER_ROLE_KEY = 'currentUserRole';
const USER_ID_KEY = 'currentUserId';
const USER_NAME_KEY = 'currentUserName';

export async function loginUser(loginInput: string): Promise<{ success: boolean; message?: string; user?: User }> {
  // 1. Check for Admin/Finance/etc. by ID in mockUsers (local check)
  const standardUser = mockUsers.find(u => u.id.toLowerCase() === loginInput.toLowerCase());
  if (standardUser) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(USER_ROLE_KEY, standardUser.role);
      localStorage.setItem(USER_ID_KEY, standardUser.id);
      localStorage.setItem(USER_NAME_KEY, standardUser.name);
    }
    return { success: true, user: standardUser };
  }

  // 2. If not a standard user, check for Sales Rep via PHP endpoint
  try {
    const response = await fetch('https://sajfoods.net/busa-api/database/login_sales_rep.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: loginInput }),
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => 'Server returned an unreadable error.');
        console.error("Sales Rep Login - Server Error Response:", errorText);
        throw new Error(`Server error: ${response.status}. Please check server logs.`);
    }
    
    const result = await response.json();

    if (result.success && result.user) {
      const salesRepUser: User = {
        id: result.user.id,
        name: result.user.name,
        role: 'SalesRep', // The endpoint confirms they are a sales rep
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(USER_ROLE_KEY, salesRepUser.role);
        localStorage.setItem(USER_ID_KEY, salesRepUser.id);
        localStorage.setItem(USER_NAME_KEY, salesRepUser.name);
      }
      return { success: true, user: salesRepUser };
    } else {
      // This will now catch both "user not found" from the API and any other API-level errors
      return { success: false, message: result.message || 'Invalid User ID or Name.' };
    }
  } catch (error: any) {
    console.error("Sales Rep Login - Fetch Error:", error);
    return { success: false, message: 'Could not connect to the server to verify credentials. Please try again later.' };
  }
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
