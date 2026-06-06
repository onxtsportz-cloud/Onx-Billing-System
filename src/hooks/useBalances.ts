import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { DailyBalance } from '../types';

export function useBalances(dateId: string) {
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBalance() {
      if (!auth.currentUser || !dateId) return;
      try {
        const q = query(
          collection(db, 'daily_balances'),
          where('userId', '==', auth.currentUser.uid),
          where('dateId', '==', dateId)
        );
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const data = snapshot.docs[0].data() as DailyBalance;
          setBalance(data.openingBalance);
        } else {
          setBalance(0);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'daily_balances');
      } finally {
        setLoading(false);
      }
    }
    fetchBalance();
  }, [dateId]);

  const updateBalance = async (newBalance: number) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    try {
      const balanceId = `${auth.currentUser.uid}_${dateId}`;
      await setDoc(doc(db, 'daily_balances', balanceId), {
        userId: auth.currentUser.uid,
        dateId,
        openingBalance: newBalance,
        updatedAt: serverTimestamp()
      });
      setBalance(newBalance);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'daily_balances');
    }
  };

  return { balance, updateBalance, loading };
}
