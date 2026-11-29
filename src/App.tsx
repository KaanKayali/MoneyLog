import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { Header, MobileNavigation, type AppTab } from './components/Header';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { InitialBalanceModal } from './components/InitialBalanceModal';
import { SettingsModal } from './components/SettingsModal';
import { LogScreen } from './components/LogScreen';
import { StatsScreen } from './components/StatsScreen';
import { TodayTransactionsScreen } from './components/TodayTransactionsScreen';
import { db, collection, query, where, orderBy, getDocs } from './firebase';
import type { Transaction } from './types';
import { Loader2 } from 'lucide-react';

export const App: React.FC = () => {
  const { user, userProfile, loading } = useAuth();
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
              <section className="app-panel tab-panel" hidden={currentTab !== 'today'}>
                <TodayTransactionsScreen transactions={transactions} />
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
