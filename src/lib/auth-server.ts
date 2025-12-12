import { cookies } from 'next/headers';
import { User } from './auth';

export async function getCurrentUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies();
    const authCookie = cookieStore.get('auth_user');
    
    if (!authCookie?.value) return null;
    
    return JSON.parse(authCookie.value) as User;
  } catch {
    return null;
  }
}
