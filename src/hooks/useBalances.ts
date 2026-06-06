import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { DailyBalance } from '../types';

export function useBalances(dateId: string) {
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBalance() {
      if (!dateId) return;
      try {
        const q = query(
          collection(db, 'daily_balances'),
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
    try {
      const balanceId = `global_${dateId}`;
      await setDoc(doc(db, 'daily_balances', balanceId), {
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
