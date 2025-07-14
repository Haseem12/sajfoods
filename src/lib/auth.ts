
// src/lib/auth.ts
import { mockUsers } from './users';
import type { User, UserRole } from './users';

const USER_ROLE_KEY = 'currentUserRole';
const USER_ID_KEY = 'currentUserId';
const USER_NAME_KEY = 'currentUserName';

/**
 * Logs a user in by checking credentials against the mock user list.
 * This is for client-side authentication and does not make an API call.
 */
export async function loginUser(username: string, password: string): Promise<{ success: boolean; message?: string; user?: User }> {
  console.log(`Attempting to log in user: ${username}`);

  const user = mockUsers.find(u => u.name.toLowerCase() === username.toLowerCase() || u.id.toLowerCase() === username.toLowerCase());

  if (!user) {
    console.log(`Login failed: User '${username}' not found.`);
    return { success: false, message: 'Invalid username or password.' };
  }

  if (user.password !== password) {
    console.log(`Login failed: Incorrect password for user '${username}'.`);
    return { success: false, message: 'Invalid username or password.' };
  }

  // If credentials are correct
  if (typeof window !== 'undefined') {
    localStorage.setItem(USER_ROLE_KEY, user.role);
    localStorage.setItem(USER_ID_KEY, user.id);
    localStorage.setItem(USER_NAME_KEY, user.name);
  }
  
  console.log(`Login successful for user: ${user.name}, Role: ${user.role}`);
  // We don't return the password in the user object
  const { password: _, ...userWithoutPassword } = user;
  return { success: true, user: userWithoutPassword };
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
