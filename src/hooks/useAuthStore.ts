import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { User, Session } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  role: string | null;
  loading: boolean;
  checkUser: () => Promise<void>;
  signOut: () => Promise<void>;
  setSession: (session: Session) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  role: null,
  loading: true,
  checkUser: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        // Fetch additional user info (role) from public.users table
        const { data: userData } = await supabase
          .from('users')
          .select('role')
          .eq('id', session.user.id)
          .single();
          
        set({ user: session.user, role: userData?.role || 'user', loading: false });
      } else {
        set({ user: null, role: null, loading: false });
      }
    } catch (error) {
      console.error('Auth check error:', error);
      set({ user: null, role: null, loading: false });
    }
  },
  setSession: async (session: Session) => {
    if (session?.user) {
      try {
        const { data: userData } = await supabase
          .from('users')
          .select('role')
          .eq('id', session.user.id)
          .single();
        
        set({ user: session.user, role: userData?.role || 'user', loading: false });
      } catch (error) {
        console.error('Set session error:', error);
        set({ user: session.user, role: 'user', loading: false });
      }
    }
  },
  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, role: null });
  },
}));
