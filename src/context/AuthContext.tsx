import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

type AuthContextValue = {
  session: Session | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Traduit les messages d'erreur techniques de Supabase en messages
// compréhensibles pour l'utilisateur (exigence UX de la Phase 1 :
// "messages compréhensibles").
function toFriendlyMessage(rawMessage: string): string {
  if (rawMessage.includes('Invalid login credentials')) {
    return 'Email ou mot de passe incorrect.';
  }
  if (rawMessage.includes('Network')) {
    return 'Connexion impossible. Vérifie ta connexion internet et réessaie.';
  }
  return "Une erreur est survenue. Réessaie dans quelques instants.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // Récupère la session déjà persistée localement, s'il y en a une.
    supabase.auth.getSession().then(({ data }) => {
      if (isMounted) {
        setSession(data.session);
        setIsLoading(false);
      }
    });

    // Écoute les changements de session (connexion, déconnexion,
    // rafraîchissement automatique du token).
    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => {
      isMounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: toFriendlyMessage(error.message) };
    }
    return { error: null };
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  async function sendPasswordReset(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) {
      return { error: toFriendlyMessage(error.message) };
    }
    return { error: null };
  }

  return (
    <AuthContext.Provider
      value={{ session, isLoading, signIn, signOut, sendPasswordReset }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé à l\'intérieur de <AuthProvider>');
  }
  return context;
}
