import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useActiveAccount } from "thirdweb/react";
import { supabase } from '../supabase';
import { Session, User } from '@supabase/supabase-js';
import authService, { UserProfile } from '../services/authService';

interface AuthContextType {
  user: any | null; // unified user object { uid, address, displayName, photoUrl, role }
  profile: UserProfile | null;
  session: Session | null;
  loading: boolean;
  error: string | null;
  isConfigured: boolean;
  profileComplete: boolean;
  signOut: () => Promise<void>;
  canAccessCommunity: boolean;
  linkWalletToProfile: () => Promise<void>;
  unlinkWalletFromProfile: () => Promise<void>;
  upsertProfile: (profile: Partial<UserProfile>) => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  session: null,
  loading: true,
  error: null,
  isConfigured: false,
  profileComplete: false,
  signOut: async () => {},
  canAccessCommunity: false,
  linkWalletToProfile: async () => {},
  unlinkWalletFromProfile: async () => {},
  upsertProfile: async () => null,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const account = useActiveAccount();
  const [rawUser, setRawUser] = useState<User | null>(null); // supabase auth user
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileComplete, setProfileComplete] = useState(false);

  const isConfigured = !!import.meta.env.VITE_SUPABASE_URL && !!import.meta.env.VITE_SUPABASE_ANON_KEY;

  // 1. Handle Auth via authService
  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    authService.getCurrentAuthUser().then((u) => {
      if (!mounted) return;
      setRawUser(u ? ({ id: u.uid, email: u.email } as User) : null);
      setLoading(false);
    }).catch((err) => {
      console.error('authService.getCurrentAuthUser error', err);
      setLoading(false);
    });

    // Ensure session is established (Supabase)
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
    });

    const sub = authService.onAuthStateChanged((u) => {
      setRawUser(u ? ({ id: u.uid } as any) : null as any);
    });

    const authSub = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession ?? null);
    });

    return () => {
      mounted = false;
      sub.unsubscribe();
      authSub.data.subscription.unsubscribe();
    };
  }, [isConfigured]);

  // 2. Sync Wallet to Profile
  useEffect(() => {
    if (!isConfigured) return;

    // If no auth user, clear profile and stop
    if (!rawUser) {
      setProfile(null);
      setLoading(false);
      return;
    }

    if (!rawUser) return;
    setLoading(true);
    const userId = rawUser.id;

    const fetchProfile = async () => {
      try {
        const p = await authService.getProfile(userId);
        if (!p) {
          // create minimal profile
          const addr = account?.address ? account.address.toLowerCase() : '';
          const newProfile = {
            uid: userId,
            address: addr,
            display_name: 'Please set your username',
            photo_url: account?.address ? `https://picsum.photos/seed/${account.address}/100` : `https://picsum.photos/seed/${userId}/100`,
            status: 'online' as const,
            last_seen: Date.now(),
            created_at: Date.now(),
          };
          const up = await authService.upsertProfile(newProfile);
          setProfile(up as UserProfile);
          setProfileComplete(up ? !(up.display_name.startsWith('User ') || up.display_name === 'Please set your username') : false);
        } else {
          setProfile(p as UserProfile);
          setProfileComplete(p ? !(p.display_name.startsWith('User ') || p.display_name === 'Please set your username') : false);
        }
      } catch (err) {
        console.error('Error fetching/creating profile via authService', err);
        setError('Database connection error.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();

    // Realtime subscription via Supabase for profile updates
    const channel = supabase
      .channel(`profile-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'users',
          filter: `uid=eq.${userId}`
        },
        (payload) => {
          setProfile(payload.new as UserProfile);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [account?.address, rawUser, isConfigured]);

  // 3. Update last seen periodically
  useEffect(() => {
    if (!profile || !rawUser?.id) return;

    const userId = rawUser.id; // Capture current userId
    const interval = setInterval(async () => {
      try {
        await authService.upsertProfile({ uid: userId, last_seen: Date.now(), status: 'online' });
      } catch (err) {
        console.error("Error updating last seen:", err);
      }
    }, 60000); // Every minute

    return () => clearInterval(interval);
  }, [profile?.uid, rawUser?.id]); // Use specific properties to avoid unnecessary re-runs

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const linkWalletToProfile = useCallback(async () => {
    if (!isConfigured || !rawUser || !account?.address) return;
    try {
      const userId = rawUser.id;
      const address = account.address.toLowerCase();

      const updated = await authService.linkWallet(userId, address);
      if (!updated) {
        setError('Failed to link wallet to profile');
      } else {
        setProfile(updated as UserProfile);
      }
    } catch (err) {
      console.error(err);
      setError('Unexpected error linking wallet');
    }
  }, [isConfigured, rawUser, account]);

  const unlinkWalletFromProfile = useCallback(async () => {
    if (!isConfigured || !rawUser) return;
    try {
      const userId = rawUser.id;
      const updated = await authService.unlinkWallet(userId);
      if (!updated) setError('Failed to unlink wallet');
      else setProfile(updated as UserProfile);
    } catch (err) {
      console.error('unlink error', err);
      setError('Failed to unlink wallet');
    }
  }, [isConfigured, rawUser]);

  const upsertProfile = useCallback(async (profileUpdate: Partial<UserProfile>): Promise<UserProfile | null> => {
    if (!isConfigured || !rawUser) return null;
    try {
      const userId = rawUser.id;
      const updated = await authService.upsertProfile({ uid: userId, ...profileUpdate });
      if (updated) {
        setProfile(updated as UserProfile);
        setProfileComplete(!(updated.display_name.startsWith('User ') || updated.display_name === 'Please set your username'));
      }
      return updated;
    } catch (err) {
      console.error('upsertProfile error', err);
      setError('Failed to update profile');
      return null;
    }
  }, [isConfigured, rawUser]);

  // Auto-link wallet to profile when both auth user and wallet address are available
  useEffect(() => {
    if (!isConfigured) return;
    if (!rawUser || !account?.address) return;
    if (!profile || profile.address !== account.address.toLowerCase()) {
      linkWalletToProfile();
    }
  }, [isConfigured, rawUser, account?.address, profile, linkWalletToProfile]);

  // Unified user: prefer profile data, fallback to raw supabase user id
  const unifiedUser = rawUser
    ? {
        uid: rawUser.id,
        email: (rawUser as any)?.email ?? null,
      address: profile?.address ?? null,
        displayName: profile?.display_name ?? null,
        photoUrl: profile?.photo_url ?? null,
        role: profile?.role ?? null,
      }
    : null;

  // Access: allow community access when signed in (user present).
  const canAccessCommunity = !!rawUser;

  return (
    <AuthContext.Provider value={{ user: unifiedUser, profile, loading, error, isConfigured, session, signOut, canAccessCommunity, linkWalletToProfile, unlinkWalletFromProfile, profileComplete, upsertProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
