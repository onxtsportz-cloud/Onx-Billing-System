import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { Sale } from '../types';

export function useSales() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) {
      setSales([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'sales'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const salesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Sale[];
        setSales(salesData);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'sales');
      }
    );

    return () => unsubscribe();
  }, []);

  const addSale = async (saleData: Omit<Sale, 'id' | 'createdAt' | 'userId'>) => {
    if (!auth.currentUser) throw new Error("User not authenticated");

    try {
      await addDoc(collection(db, 'sales'), {
        ...saleData,
        userId: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'sales');
    }
  };

  const deleteSale = async (saleId: string) => {
    if (!auth.currentUser) throw new Error("User not authenticated");
    try {
      const { doc, deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'sales', saleId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'sales');
    }
  };

  return { sales, loading, addSale, deleteSale };
}
