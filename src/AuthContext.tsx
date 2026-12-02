import React, { createContext, useEffect, useState } from 'react';
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as fbSignOut, 
  onAuthStateChanged,
  doc,
  collection,
  setDoc,
  getDoc,
  updateDoc,
  runTransaction,
  type User
} from './firebase';
import type { UserProfile } from './types';

export interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateBalance: (newBalanceInCHF: number) => Promise<void>;
  adjustBalance: (newBalanceInCHF: number) => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // User profile
  const fetchUserProfile = async (currentUser: User) => {
    if (!db) return;
    try {
      const ref = doc(db, 'users', currentUser.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setUserProfile(snap.data() as UserProfile);
      } else {
        const initialProfile: UserProfile = {
          uid: currentUser.uid,
          email: currentUser.email,
          displayName: currentUser.displayName || currentUser.email?.split('@')[0] || 'User',
          currentBalance: 0,
          initialBalanceSet: false,
          currency: 'CHF',
          createdAt: new Date().toISOString()
        };
        await setDoc(ref, initialProfile);
        setUserProfile(initialProfile);
      }
    } catch (err) {
      console.error("Profile load error", err);
    }
  };

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await fetchUserProfile(currentUser);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    if (!auth) throw new Error("Firebase Auth unavailable: check the VITE_FIREBASE_* build configuration in GitHub Actions.");
    const res = await signInWithPopup(auth, googleProvider);
    if (res.user) {
      await fetchUserProfile(res.user);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    if (!auth) throw new Error("Firebase Auth unavailable: check the VITE_FIREBASE_* build configuration in GitHub Actions.");
    const res = await signInWithEmailAndPassword(auth, email, pass);
    if (res.user) {
      await fetchUserProfile(res.user);
    }
  };

  const registerWithEmail = async (email: string, pass: string, name?: string) => {
    if (!auth) throw new Error("Firebase Auth unavailable: check the VITE_FIREBASE_* build configuration in GitHub Actions.");
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    if (res.user && db) {
      const initialProfile: UserProfile = {
        uid: res.user.uid,
        email: res.user.email,
        displayName: name || res.user.email?.split('@')[0] || 'User',
        currentBalance: 0,
        initialBalanceSet: false,
        currency: 'CHF',
        createdAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'users', res.user.uid), initialProfile);
      setUserProfile(initialProfile);
    }
  };

  const logout = async () => {
    if (auth) {
      await fbSignOut(auth);
      setUser(null);
      setUserProfile(null);
    }
  };

  // Balance update (CHF base)
  const updateBalance = async (newBalanceInCHF: number) => {
    if (!user || !db) return;
    try {
      const ref = doc(db, 'users', user.uid);
      await updateDoc(ref, {
        currentBalance: newBalanceInCHF,
        initialBalanceSet: true
      });
      setUserProfile(prev => prev ? { ...prev, currentBalance: newBalanceInCHF, initialBalanceSet: true } : null);
    } catch (err) {
      console.error("Balance update failed", err);
      throw err;
    }
  };

  const adjustBalance = async (newBalanceInCHF: number) => {
    if (!user || !db) throw new Error('Balance storage is unavailable.');

    const firestore = db;
    const profileRef = doc(firestore, 'users', user.uid);
    const adjustmentRef = doc(collection(firestore, 'transactions'));
    const now = new Date();
    const timestamp = now.toISOString();
    const createdAt = now.getTime();

    const previousBalance = await runTransaction(firestore, async (firestoreTransaction) => {
      const profileSnapshot = await firestoreTransaction.get(profileRef);
      if (!profileSnapshot.exists()) throw new Error('The account profile no longer exists.');

      const currentBalance = Number(profileSnapshot.data().currentBalance ?? 0);
      if (currentBalance === newBalanceInCHF) return null;

      firestoreTransaction.update(profileRef, {
        currentBalance: newBalanceInCHF,
        initialBalanceSet: true,
        lastBalanceAdjustmentAt: createdAt
      });
      firestoreTransaction.set(adjustmentRef, {
        userId: user.uid,
        type: 'balance-adjustment',
        timestamp,
        createdAt,
        kind: 'balance-adjustment',
        balanceBefore: currentBalance,
        balanceAfter: newBalanceInCHF
      });

      return currentBalance;
    });

    setUserProfile((previous) => previous ? {
      ...previous,
      currentBalance: newBalanceInCHF,
      initialBalanceSet: true,
      ...(previousBalance !== null ? { lastBalanceAdjustmentAt: createdAt } : {})
    } : null);
  };

  const refreshUserProfile = async () => {
    if (user) {
      await fetchUserProfile(user);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      userProfile,
      loading,
      loginWithGoogle,
      loginWithEmail,
      registerWithEmail,
      logout,
      updateBalance,
      adjustBalance,
      refreshUserProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export { useAuth } from './useAuth';
