
// src/lib/auth.ts
import type { User, UserRole } from './users';

const USER_ROLE_KEY = 'currentUserRole';
const USER_ID_KEY = 'currentUserId';
const USER_NAME_KEY = 'currentUserName';

export async function loginUser(username: string, password: string): Promise<{ success: boolean; message?: string; user?: User }> {
  try {
    const response = await fetch('https://sajfoods.net/sales/api/users.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        action: 'login', // Specify the action for the backend
        username: username, 
        password: password 
      }),
    });

    const result = await response.json();

    if (response.ok && result.success && result.user) {
      const loggedInUser: User = {
        id: result.user.id,
        name: result.user.username, // API returns 'username'
        role: result.user.role as UserRole,
      };

      if (typeof window !== 'undefined') {
        localStorage.setItem(USER_ROLE_KEY, loggedInUser.role);
        localStorage.setItem(USER_ID_KEY, loggedInUser.id);
        localStorage.setItem(USER_NAME_KEY, loggedInUser.name);
      }
      return { success: true, user: loggedInUser };
    } else {
      // Handle login failure from the API
      return { success: false, message: result.error || 'Invalid username or password.' };
    }
  } catch (error: any) {
    console.error("Login API call failed:", error);
    return { success: false, message: 'Could not connect to the authentication server. Please try again later.' };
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
  return false;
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
