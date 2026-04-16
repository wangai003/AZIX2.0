import { supabase } from '../supabase';
import type { RealtimeSubscription } from '@supabase/supabase-js';

export type AuthUser = {
  uid: string;
  email?: string | null;
};

export type UserProfile = {
  uid: string;
  address: string | null;
  display_name: string;
  photo_url: string | null;
  status: 'online' | 'offline' | 'idle' | null;
  last_seen?: number | null;
  created_at: number;
  role?: string | null;
};

export interface IAuthService {
  getCurrentAuthUser(): Promise<AuthUser | null>;
  onAuthStateChanged(callback: (user: AuthUser | null) => void): { unsubscribe: () => void };
  getProfile(uid: string): Promise<UserProfile | null>;
  upsertProfile(profile: Partial<UserProfile>): Promise<UserProfile | null>;
  linkWallet(uid: string, address: string): Promise<UserProfile | null>;
  unlinkWallet(uid: string): Promise<UserProfile | null>;
  setRole(uid: string, role: string | null): Promise<void>;
}

/**
 * Supabase-backed AuthService implementation.
 * Keep logic minimal here — AuthContext will orchestrate behavior.
 */
export class SupabaseAuthService implements IAuthService {
  async getCurrentAuthUser(): Promise<AuthUser | null> {
    const { data } = await supabase.auth.getSession();
    const user = data?.session?.user ?? null;
    if (!user) return null;
    return { uid: user.id, email: (user as any).email ?? null };
  }

  onAuthStateChanged(callback: (user: AuthUser | null) => void) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ? { uid: session.user.id, email: (session.user as any).email ?? null } : null;
      callback(u);
    });

    return { unsubscribe: () => data.subscription.unsubscribe() };
  }

  async getProfile(uid: string): Promise<UserProfile | null> {
    const { data, error } = await supabase.from('users').select('*').eq('uid', uid).single();
    if (error) {
      if ((error as any).code === 'PGRST116') return null;
      console.error('supabase.getProfile error', error);
      return null;
    }
    return data as UserProfile;
  }

  async upsertProfile(profile: Partial<UserProfile>): Promise<UserProfile | null> {
    try {
      if (!profile.uid) {
        throw new Error('uid is required for upsertProfile');
      }

      const existing = await this.getProfile(profile.uid as string);
      if (existing) {
        // For existing profiles, only allow updates if display_name hasn't been set to a custom username yet
        // Custom usernames are those that don't start with "User " and don't equal "Please set your username"
        const isCustomUsername = existing.display_name && 
          !existing.display_name.startsWith('User ') && 
          existing.display_name !== 'Please set your username';
        
        if (profile.display_name && isCustomUsername) {
          throw new Error('Username cannot be changed once set');
        }

        const { data, error } = await supabase
          .from('users')
          .update(profile)
          .eq('uid', profile.uid as string)
          .select()
          .single();
        if (error) {
          console.error('supabase.upsertProfile update error', error);
          return null;
        }
        return data as UserProfile;
      }

      // For new profiles, check username uniqueness if display_name is provided
      if (profile.display_name) {
        const { data: existingUser } = await supabase
          .from('users')
          .select('uid')
          .eq('display_name', profile.display_name)
          .single();
        
        if (existingUser) {
          throw new Error('Username already taken');
        }
      }

      // Ensure required fields when creating new profile
      const addr = (profile.address ?? '') as string;
      const displayName = profile.display_name ?? (addr ? `User ${addr.slice(0,6)}` : `User ${profile.uid?.toString().slice(0,6)}`);
      const photoUrl = profile.photo_url ?? (addr ? `https://picsum.photos/seed/${addr}/100` : `https://picsum.photos/seed/${profile.uid}/100`);

      const newProfile: Partial<UserProfile> = {
        uid: profile.uid as string,
        address: addr || `${profile.uid}_placeholder`,
        display_name: displayName,
        photo_url: photoUrl,
        status: profile.status ?? 'online',
        last_seen: profile.last_seen ?? Date.now(),
        role: profile.role ?? 'user'
      };

      const { data, error } = await supabase.from('users').upsert(newProfile, { onConflict: 'uid' }).select().single();
      if (error) {
        console.error('supabase.upsertProfile insert error', error);
        return null;
      }
      return data as UserProfile;
    } catch (err) {
      console.error('supabase.upsertProfile error', err);
      return null;
    }
  }

  async linkWallet(uid: string, address: string): Promise<UserProfile | null> {
    try {
      const existing = await this.getProfile(uid);
      const addr = address.toLowerCase();

      if (existing) {
        const { data, error } = await supabase
          .from('users')
          .update({ address: addr })
          .eq('uid', uid)
          .select()
          .single();
        if (error) {
          console.error('supabase.linkWallet update error', error);
          return null;
        }
        return data as UserProfile;
      }

      // Create a minimal profile when none exists — ensure required fields are present
      const displayName = `User ${addr.slice(0, 6)}`;
      const photoUrl = `https://picsum.photos/seed/${addr}/100`;
      const newProfile: Partial<UserProfile> = {
        uid,
        address: addr,
        display_name: displayName,
        photo_url: photoUrl,
        status: 'online',
        last_seen: Date.now(),
        role: 'user'
      };

      const { data, error } = await supabase
        .from('users')
        .upsert(newProfile, { onConflict: 'uid' })
        .select()
        .single();

      if (error) {
        console.error('supabase.linkWallet insert error', error);
        return null;
      }
      return data as UserProfile;
    } catch (err) {
      console.error('supabase.linkWallet error', err);
      return null;
    }
  }

  async unlinkWallet(uid: string): Promise<UserProfile | null> {
    try {
      // Set a unique non-null placeholder address to satisfy NOT NULL + UNIQUE constraints
      const placeholder = `unlinked_${uid}_${Date.now()}`;
      const { data, error } = await supabase
        .from('users')
        .update({ address: placeholder })
        .eq('uid', uid)
        .select()
        .single();
      if (error) {
        console.error('supabase.unlinkWallet error', error);
        return null;
      }
      return data as UserProfile;
    } catch (err) {
      console.error('supabase.unlinkWallet error', err);
      return null;
    }
  }

  async setRole(uid: string, role: string | null): Promise<void> {
    const { error } = await supabase.from('users').update({ role }).eq('uid', uid);
    if (error) throw error;
  }
}

/**
 * Placeholder adapter for Thirdweb or other wallet providers.
 * Implement methods as needed when integrating other providers.
 */
export class ThirdwebAuthAdapter implements IAuthService {
  async getCurrentAuthUser(): Promise<AuthUser | null> {
    // Thirdweb in-app wallet auth is handled client-side; integrate if needed.
    return null;
  }
  onAuthStateChanged(_callback: (user: AuthUser | null) => void) {
    return { unsubscribe: () => {} };
  }
  async getProfile(_uid: string): Promise<UserProfile | null> { return null; }
  async upsertProfile(_profile: Partial<UserProfile>): Promise<UserProfile | null> { return null; }
  async linkWallet(_uid: string, _address: string): Promise<UserProfile | null> { return null; }
  async setRole(_uid: string, _role: string | null): Promise<void> { return; }
}

// Factory: choose implementation(s) based on environment
export function createAuthService(): IAuthService {
  // For now Supabase is primary auth provider
  return new SupabaseAuthService();
}

export default createAuthService();
