'use client';

import { createContext, useState, useEffect, useRef, ReactNode } from 'react';
import { createUserWithEmailAndPassword, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { createUserProfile, getUserProfile } from '@/lib/firebase/firestore';
import type { AuthUser, UserProfile, UserRole } from '@/types';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  register: (email: string, password: string, nombre: string, area: UserRole) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  register: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const registration = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let revision = 0;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      const currentRevision = ++revision;
      setLoading(true);
      if (firebaseUser) {
        const suggestedName = (firebaseUser.displayName?.trim() || firebaseUser.email?.split('@')[0] || '').slice(0, 256);
        const fallbackProfile: UserProfile = {
          uid: firebaseUser.uid,
          nombre: suggestedName.length >= 2 ? suggestedName : 'Usuario',
          correo: firebaseUser.email || '',
          areaDeTrabajo: 'contabilidad',
          fechaRegistro: Date.now(),
        };
        let profile = fallbackProfile;
        try {
          await registration.current;
          if (currentRevision !== revision || auth.currentUser?.uid !== firebaseUser.uid) return;
          let storedProfile = await getUserProfile(firebaseUser.uid);
          if (!storedProfile && firebaseUser.email && auth.currentUser?.uid === firebaseUser.uid) {
            await createUserProfile(firebaseUser, fallbackProfile.nombre, fallbackProfile.areaDeTrabajo, true);
            storedProfile = await getUserProfile(firebaseUser.uid);
          }
          profile = storedProfile ?? fallbackProfile;
        } catch (error) {
          console.error('Error in onAuthStateChanged profile resolution:', error);
        }
        if (currentRevision !== revision || auth.currentUser?.uid !== firebaseUser.uid) return;
        setUser({ ...firebaseUser, getIdToken: firebaseUser.getIdToken.bind(firebaseUser), profile });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      revision++;
      unsubscribe();
    };
  }, []);

  const register: AuthContextType['register'] = async (email, password, nombre, area) => {
    const pending = createUserWithEmailAndPassword(auth, email, password)
      .then(({ user }) => createUserProfile(user, nombre, area));
    registration.current = pending;
    try {
      await pending;
    } finally {
      if (registration.current === pending) registration.current = null;
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null); // Explicitly set user to null on logout
  };

  // We no longer show a global loader here to prevent conflicts.
  // Pages that need auth will handle their own loading state.
  return (
    <AuthContext.Provider value={{ user, loading, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
