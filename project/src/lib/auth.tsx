import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { supabase } from './supabase';
import type { Profile } from './types';

interface AuthState {
  sessionLoaded: boolean;
  profile: Profile | null;
  isAdmin: boolean;
  isEditor: boolean;
  isReporter: boolean;
  isApprovedReporter: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      console.error('Failed to load profile', error);
      setProfile(null);
    } else if (!data) {
      setProfile(null);
    } else {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      let effectiveProfile = data as Profile;
      if (
        effectiveProfile.status === 'temporarily_suspended' &&
        effectiveProfile.suspension_end &&
        new Date(effectiveProfile.suspension_end) <= now
      ) {
        effectiveProfile = {
          ...effectiveProfile,
          status: effectiveProfile.id_valid_until && effectiveProfile.id_valid_until < today
            ? 'expired'
            : 'approved',
        };
      } else if (
        effectiveProfile.status === 'approved' &&
        effectiveProfile.id_valid_until &&
        effectiveProfile.id_valid_until < today
      ) {
        effectiveProfile = { ...effectiveProfile, status: 'expired' };
      }
      setProfile(effectiveProfile);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Session restore failed:', error.message);
      return loadProfile(data.session?.user.id).finally(() => {
        if (mounted) setSessionLoaded(true);
      });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Defer profile queries until Supabase finishes its internal auth callback.
      // Running a query inside this callback can contend with the auth lock.
      Promise.resolve().then(async () => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT' || !session?.user.id) {
          setProfile(null);
          setSessionLoaded(true);
          return;
        }
        await loadProfile(session.user.id);
        if (mounted) setSessionLoaded(true);
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await loadProfile(data.user?.id);
  }, [loadProfile]);

  const value: AuthState = {
    sessionLoaded,
    profile,
    isAdmin: profile?.role === 'admin',
    isEditor: profile?.role === 'editor' || profile?.role === 'admin',
    isReporter: profile?.role === 'reporter',
    isApprovedReporter:
      profile?.role === 'reporter' && profile?.status === 'approved',
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
