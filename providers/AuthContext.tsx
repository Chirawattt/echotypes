"use client";

import React, { createContext, useContext } from 'react';
import { SessionProvider, useSession, signIn, signOut } from 'next-auth/react';
import { readKeptRun, signInBackTo } from '@/lib/keptRun';

interface AuthContextType {
  session: ReturnType<typeof useSession>['data'];
  status: "loading" | "authenticated" | "unauthenticated";
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Inner component that uses useSession
function AuthContextProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();

  const handleSignIn = async () => {
    // From a finished run's own page, signing in comes back to its results
    const kept = readKeptRun();
    const onItsPage = kept && !kept.sent && kept.path.split('?')[0] === window.location.pathname;
    await (onItsPage ? signInBackTo(kept.path) : signIn('google'));
  };

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/auth/signin' });
  };

  const value: AuthContextType = {
    session,
    status,
    signIn: handleSignIn,
    signOut: handleSignOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Main provider component that wraps SessionProvider
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthContextProvider>
        {children}
      </AuthContextProvider>
    </SessionProvider>
  );
}

// Hook to use auth context
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Export individual hooks for convenience
export { useSession, signIn, signOut } from 'next-auth/react';
