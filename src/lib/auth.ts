import crypto from 'crypto';

export interface User {
  id: string;
  username: string;
  name: string;
}

const USERS: Record<string, { id: string; passwordHash: string; name: string }> = {
  rakshit: {
    id: 'user_rakshit',
    passwordHash: '5c85c76c594f460516e47943929a34a565036b67e653a9d233a42c36f66ab3eb',
    name: 'Rakshit'
  },
  renu: {
    id: 'user_renu', 
    passwordHash: '132b4ffbf4c18beb091bb911594a0ca1e3f08abb81439fd05be5bd67a505770e',
    name: 'Renu'
  }
};

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function validateUser(username: string, password: string): User | null {
  const user = USERS[username.toLowerCase()];
  if (!user) return null;
  
  const hash = hashPassword(password);
  if (hash !== user.passwordHash) return null;
  
  return {
    id: user.id,
    username: username.toLowerCase(),
    name: user.name
  };
}

export function getUserById(id: string): User | null {
  for (const [username, data] of Object.entries(USERS)) {
    if (data.id === id) {
      return { id: data.id, username, name: data.name };
    }
  }
  return null;
}
