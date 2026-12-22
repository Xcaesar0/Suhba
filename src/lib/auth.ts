import { supabase, isSupabaseConfigured } from './supabase';

export const AUTH_STORAGE_KEY = 'suhbav1_auth_user';

export interface SuhbaAuthUser {
  id: string;
  name: string;
  mode: 'google' | 'guest';
  avatarUrl?: string | null;
  isLocalFallback?: boolean;
}

function saveLocalAuthUser(user: SuhbaAuthUser): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // ignore storage quota/privacy errors
  }
}

function clearLocalAuthUser(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function createLocalGuestUser(displayName: string): SuhbaAuthUser {
  const randomId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `guest_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  const user: SuhbaAuthUser = {
    id: randomId,
    name: displayName,
    mode: 'guest',
    avatarUrl: null,
    isLocalFallback: true,
  };
  saveLocalAuthUser(user);
  return user;
}

export async function signInWithGoogle(): Promise<{
  error: Error | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      error: new Error('Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'),
    };
  }

  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
    },
  });

  return { error: error ? new Error(error.message) : null };
}

export async function signInAsGuest(displayName: string): Promise<{
  user: SuhbaAuthUser;
  error: Error | null;
}> {
  const cleanName = displayName.trim() || 'ضيف';

  if (!isSupabaseConfigured || !supabase) {
    return {
      user: createLocalGuestUser(cleanName),
      error: null,
    };
  }

  try {
    const { data, error } = await supabase.auth.signInAnonymously({
      options: {
        data: {
          display_name: cleanName,
        },
      },
    });

    if (error || !data.user) {
      return {
        user: createLocalGuestUser(cleanName),
        error: error ? new Error(error.message) : null,
      };
    }

    const user: SuhbaAuthUser = {
      id: data.user.id,
      name: cleanName,
      mode: 'guest',
      avatarUrl: null,
      isLocalFallback: false,
    };
    saveLocalAuthUser(user);
    return { user, error: null };
  } catch (err) {
    return {
      user: createLocalGuestUser(cleanName),
      error: err instanceof Error ? err : new Error('Failed to sign in as guest.'),
    };
  }
}

export async function signOut(): Promise<{ error: Error | null }> {
  clearLocalAuthUser();

  if (!isSupabaseConfigured || !supabase) {
    return { error: null };
  }

  try {
    const { error } = await supabase.auth.signOut();
    return { error: error ? new Error(error.message) : null };
  } catch (err) {
    return {
      error: err instanceof Error ? err : new Error('Failed to sign out.'),
    };
  }
}
