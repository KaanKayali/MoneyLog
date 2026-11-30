import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { Header, MobileNavigation, type AppTab } from './components/Header';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { InitialBalanceModal } from './components/InitialBalanceModal';
import { SettingsModal } from './components/SettingsModal';
import { LogScreen } from './components/LogScreen';
import { StatsScreen } from './components/StatsScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { db, collection, query, where, orderBy, getDocs, doc, runTransaction } from './firebase';
import type { Transaction } from './types';
import { Loader2 } from 'lucide-react';

export const App: React.FC = () => {
  const { user, userProfile, loading, refreshUserProfile } = useAuth();
  const [currentTab, setCurrentTab] = useState<AppTab>('log');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Load transactions from Firestore
  const fetchTransactions = async () => {
    if (!user || !db) return;
    try {
      const q = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      const items: Transaction[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...(docSnap.data() as Omit<Transaction, 'id'>) });
      });
      setTransactions(items);
    } catch (err) {
      console.error("Error fetching transactions:", err);
      try {
        const q2 = query(
          collection(db, 'transactions'),
          where('userId', '==', user.uid)
        );
        const snapshot = await getDocs(q2);
        const items: Transaction[] = [];
        snapshot.forEach(docSnap => {
          items.push({ id: docSnap.id, ...(docSnap.data() as Omit<Transaction, 'id'>) });
        });
        items.sort((a, b) => b.createdAt - a.createdAt);
        setTransactions(items);
      } catch (innerErr) {
        console.error("Fallback query failed:", innerErr);
      }
    }
  };

  const updateTransaction = async (
    transactionId: string,
    updates: Pick<Transaction, 'amount' | 'type' | 'category' | 'description'>
  ) => {
    const firestore = db;
    if (!user || !firestore) throw new Error('Transaction storage is unavailable.');

    await runTransaction(firestore, async (firestoreTransaction) => {
      const transactionRef = doc(firestore, 'transactions', transactionId);
      const profileRef = doc(firestore, 'users', user.uid);
      const transactionSnapshot = await firestoreTransaction.get(transactionRef);
      const profileSnapshot = await firestoreTransaction.get(profileRef);
      if (!transactionSnapshot.exists() || !profileSnapshot.exists()) {
        throw new Error('Transaction or account profile no longer exists.');
      }

      const existing = transactionSnapshot.data() as Omit<Transaction, 'id'>;
      if (existing.userId !== user.uid) throw new Error('This transaction does not belong to the signed-in user.');
      const oldAmount = existing.type === 'expense' || existing.amount < 0
        ? -Math.abs(existing.amount)
        : Math.abs(existing.amount);
      const newBalance = Number(profileSnapshot.data().currentBalance ?? 0) + updates.amount - oldAmount;

      firestoreTransaction.update(transactionRef, updates);
      firestoreTransaction.update(profileRef, { currentBalance: newBalance });
    });

    await Promise.all([fetchTransactions(), refreshUserProfile()]);
  };

  const deleteTransaction = async (transactionId: string) => {
    const firestore = db;
    if (!user || !firestore) throw new Error('Transaction storage is unavailable.');

    await runTransaction(firestore, async (firestoreTransaction) => {
      const transactionRef = doc(firestore, 'transactions', transactionId);
      const profileRef = doc(firestore, 'users', user.uid);
      const transactionSnapshot = await firestoreTransaction.get(transactionRef);
      const profileSnapshot = await firestoreTransaction.get(profileRef);
      if (!transactionSnapshot.exists() || !profileSnapshot.exists()) {
        throw new Error('Transaction or account profile no longer exists.');
      }

      const existing = transactionSnapshot.data() as Omit<Transaction, 'id'>;
      if (existing.userId !== user.uid) throw new Error('This transaction does not belong to the signed-in user.');
      const amount = existing.type === 'expense' || existing.amount < 0
        ? -Math.abs(existing.amount)
        : Math.abs(existing.amount);

      firestoreTransaction.delete(transactionRef);
      firestoreTransaction.update(profileRef, {
        currentBalance: Number(profileSnapshot.data().currentBalance ?? 0) - amount
      });
    });

    await Promise.all([fetchTransactions(), refreshUserProfile()]);
  };

  useEffect(() => {
    if (user) {
      fetchTransactions();
    } else {
      setTransactions([]);
    }
  }, [user]);

  // Loading Screen
  if (loading) {
    return (
      <div className="app-backdrop flex min-h-screen flex-col items-center justify-center text-[#252a30]">
        <Loader2 className="w-10 h-10 text-[#b95353] animate-spin mb-4" />
        <p className="text-sm font-semibold tracking-wide text-[#707883]">
          MoneyLog...
        </p>
      </div>
    );
  }

  return (
    <div className="app-backdrop font-sans selection:bg-[#b95353] selection:text-white">
      <div className="app-frame">
        <Header
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        <main className="app-content">
          {!user ? (
            <div className="app-panel">
              <AuthModal />
            </div>
          ) : (
            <>
              {userProfile && !userProfile.initialBalanceSet && <InitialBalanceModal />}
              <section className="app-panel tab-panel" hidden={currentTab !== 'log'}>
                <LogScreen onTransactionAdded={fetchTransactions} />
              </section>
              <section className="app-panel tab-panel" hidden={currentTab !== 'history'}>
                <HistoryScreen
                  transactions={transactions}
                  onUpdateTransaction={updateTransaction}
                  onDeleteTransaction={deleteTransaction}
                />
              </section>
              <section className="app-panel tab-panel" hidden={currentTab !== 'stats'}>
                <StatsScreen transactions={transactions} />
              </section>
            </>
          )}
        </main>

        <Footer />
        <MobileNavigation
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          visible={Boolean(user)}
          disabled={Boolean(userProfile && !userProfile.initialBalanceSet)}
        />
        {user && isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} />}
      </div>
    </div>
  );
};

export default App;
