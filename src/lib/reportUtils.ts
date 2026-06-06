import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db, auth } from './firebase';
import { Sale } from '../types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export async function fetchSalesForDateRange(startDate: Date, endDate: Date): Promise<Sale[]> {
  if (!auth.currentUser) return [];
  
  // Convert JS Dates to Firestore Timestamps conceptually (using seconds or just get Docs and filter)
  // But wait, the createdAt is a ServerTimestamp. We can just query by time range.
  const startTimestamp = new Date(startDate.setHours(0, 0, 0, 0));
  const endTimestamp = new Date(endDate.setHours(23, 59, 59, 999));

  // Note: For simplicity if inequalities are tricky due to index needs, we can fetch all and filter in memory, 
  // but let's try querying to limit data.
  const q = query(
    collection(db, 'sales'),
    where('userId', '==', auth.currentUser.uid)
  );

  const snapshot = await getDocs(q);
  const allSales = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Sale));
  return allSales
    .filter(s => {
       const d = s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date();
       return d >= startTimestamp && d <= endTimestamp;
    })
    .sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
}

// Ensure the Date passed in resolves to local time string correctly
export function formatDateId(date: Date) {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export function generateCSV(sales: Sale[], reportTitle: string, viewMode: 'total' | 'jrh' = 'total') {
  const headers = viewMode === 'total' 
    ? ['Date/Time', 'Customer', 'Items', 'Payment Method', 'Onx Share', 'JRH Share', 'Total']
    : ['Date/Time', 'Customer', 'Items', 'Payment Method', 'JRH Share'];

  const rows = sales.map(s => {
    const dateStr = s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000).toLocaleString() : '';
    const itemsStr = s.items.map(i => `${i.qty || 1}x ${i.sport}(${i.price})`).join('; ');
    
    if (viewMode === 'total') {
      return [
        `"${dateStr}"`,
        `"${s.customerName}"`,
        `"${itemsStr}"`,
        `"${s.paymentMethod}"`,
        s.onxShare.toFixed(2),
        s.jrhShare.toFixed(2),
        s.totalAmount.toFixed(2)
      ].join(',');
    } else {
      return [
        `"${dateStr}"`,
        `"${s.customerName}"`,
        `"${itemsStr}"`,
        `"${s.paymentMethod}"`,
        s.jrhShare.toFixed(2)
      ].join(',');
    }
  });

  let totalsRow = '';
  if (viewMode === 'total') {
    totalsRow = [
        'TOTAL', '', '', '',
        sales.reduce((acc, s) => acc + s.onxShare, 0).toFixed(2),
        sales.reduce((acc, s) => acc + s.jrhShare, 0).toFixed(2),
        sales.reduce((acc, s) => acc + s.totalAmount, 0).toFixed(2)
    ].join(',');
  } else {
    totalsRow = [
        'TOTAL', '', '', '',
        sales.reduce((acc, s) => acc + s.jrhShare, 0).toFixed(2)
    ].join(',');
  }

  const csvContent = [headers.join(','), ...rows, totalsRow].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${reportTitle}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function generatePDF(sales: Sale[], reportTitle: string, openingBal?: number, closingBal?: number, viewMode: 'total' | 'jrh' = 'total') {
  const doc = new jsPDF();
  
  doc.setFontSize(16);
  doc.text(reportTitle + (viewMode === 'jrh' ? ' (JRH Only)' : ''), 14, 20);

  let startY = 30;

  if (viewMode === 'total' && openingBal !== undefined && closingBal !== undefined) {
      doc.setFontSize(12);
      doc.text(`Opening Balance: Rs ${openingBal.toFixed(2)}`, 14, 30);
      doc.text(`Closing Balance: Rs ${closingBal.toFixed(2)}`, 14, 38);
      startY = 48;
  }

  const tableData = sales.map(s => {
    const dateStr = s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000).toLocaleString() : '';
    const itemsStr = s.items.map(i => `${i.qty || 1}x ${i.sport}(${i.price})`).join(', ');
    
    if (viewMode === 'total') {
      return [
        dateStr,
        s.customerName,
        itemsStr,
        s.paymentMethod,
        s.onxShare.toFixed(2),
        s.jrhShare.toFixed(2),
        s.totalAmount.toFixed(2)
      ];
    } else {
      return [
        dateStr,
        s.customerName,
        itemsStr,
        s.paymentMethod,
        s.jrhShare.toFixed(2)
      ];
    }
  });

  const totals = viewMode === 'total' 
    ? [
        'TOTAL', '', '', '',
        sales.reduce((acc, s) => acc + s.onxShare, 0).toFixed(2),
        sales.reduce((acc, s) => acc + s.jrhShare, 0).toFixed(2),
        sales.reduce((acc, s) => acc + s.totalAmount, 0).toFixed(2)
      ]
    : [
        'TOTAL', '', '', '',
        sales.reduce((acc, s) => acc + s.jrhShare, 0).toFixed(2)
      ];

  tableData.push(totals);

  const head = viewMode === 'total'
    ? [['Date/Time', 'Customer', 'Items', 'Payment', 'Onx Share', 'JRH Share', 'Total']]
    : [['Date/Time', 'Customer', 'Items', 'Payment', 'JRH Share']];

  autoTable(doc, {
    startY,
    head,
    body: tableData,
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' }
  });

  doc.save(`${reportTitle}.pdf`);
}
