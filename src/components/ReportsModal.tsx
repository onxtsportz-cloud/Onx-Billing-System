import React, { useState, useEffect } from 'react';
import { X, FileSpreadsheet, FileText, Calendar, Calculator, TrendingUp } from 'lucide-react';
import { useBalances } from '../hooks/useBalances';
import { fetchSalesForDateRange, formatDateId, generateCSV, generatePDF } from '../lib/reportUtils';

interface ReportsModalProps {
  onClose: () => void;
}

export function ReportsModal({ onClose }: ReportsModalProps) {
  const [tab, setTab] = useState<'daily'|'monthly'>('daily');
  const [viewMode, setViewMode] = useState<'total'|'jrh'>('total');
  const [date, setDate] = useState(() => { 
    const d = new Date(); 
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [month, setMonth] = useState(() => { 
    const d = new Date(); 
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  
  const [yyyy, mm, dd] = date.split('-');
  const selectedDate = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
  const dateId = formatDateId(selectedDate);
  const { balance: openingBalance, updateBalance, loading: balanceLoading } = useBalances(dateId);
  
  const [newBalanceStr, setNewBalanceStr] = useState('');
  const [isUpdatingBalance, setIsUpdatingBalance] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const [stats, setStats] = useState({ onx: 0, jrh: 0, total: 0 });
  const [loadingStats, setLoadingStats] = useState(false);

  useEffect(() => {
    async function loadStats() {
      setLoadingStats(true);
      try {
        let startDate: Date;
        let endDate: Date;
        
        if (tab === 'daily') {
            const [y, m, d] = date.split('-');
            startDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
            endDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        } else {
            const [y, m] = month.split('-');
            startDate = new Date(parseInt(y), parseInt(m) - 1, 1);
            endDate = new Date(parseInt(y), parseInt(m), 0);
        }
        
        const sales = await fetchSalesForDateRange(startDate, endDate);
        const totals = sales.reduce(
          (acc, s) => {
            acc.onx += s.onxShare;
            acc.jrh += s.jrhShare;
            acc.total += s.totalAmount;
            return acc;
          },
          { onx: 0, jrh: 0, total: 0 }
        );
        
        setStats(totals);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingStats(false);
      }
    }
    
    loadStats();
  }, [tab, date, month]);

  const handleUpdateBalance = async () => {
     setIsUpdatingBalance(true);
     await updateBalance(parseFloat(newBalanceStr) || 0);
     setNewBalanceStr('');
     setIsUpdatingBalance(false);
  };

  const downloadReport = async (format: 'csv' | 'pdf') => {
      setIsGenerating(true);
      try {
          let startDate: Date;
          let endDate: Date;
          let reportTitle = '';
          
          if (tab === 'daily') {
              const [yyyy, mm, dd] = date.split('-');
              startDate = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
              endDate = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
              reportTitle = `Daily_Report_${dateId}`;
          } else {
              const [yyyy, mm] = month.split('-');
              startDate = new Date(parseInt(yyyy), parseInt(mm) - 1, 1);
              endDate = new Date(parseInt(yyyy), parseInt(mm), 0);
              reportTitle = `Monthly_Report_${month}`;
          }

          const sales = await fetchSalesForDateRange(startDate, endDate);

          if (tab === 'daily') {
              const cashSales = sales.filter(s => s.paymentMethod === 'Cash').reduce((acc, s) => acc + s.totalAmount, 0);
              const closingBalance = openingBalance + cashSales;
              if (format === 'csv') generateCSV(sales, reportTitle, viewMode);
              if (format === 'pdf') generatePDF(sales, reportTitle, openingBalance, closingBalance, viewMode);
          } else {
              if (format === 'csv') generateCSV(sales, reportTitle, viewMode);
              if (format === 'pdf') generatePDF(sales, reportTitle, undefined, undefined, viewMode);
          }
      } catch (err) {
          console.error(err);
          alert('Failed to generate report');
      } finally {
          setIsGenerating(false);
      }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-xl overflow-hidden flex flex-col font-sans border border-slate-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-700">
               <Calculator className="w-5 h-5" />
             </div>
             <div>
               <h2 className="text-xl font-bold text-slate-800">Reports & Balances</h2>
               <p className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Export Data</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-100">
          <button 
             onClick={() => setTab('daily')} 
             className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${tab === 'daily' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50' }`}
          >
            Daily Report
          </button>
          <button 
             onClick={() => setTab('monthly')} 
             className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${tab === 'monthly' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50' }`}
          >
            Monthly Report
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
          <div className="flex bg-slate-100 p-1 rounded-xl">
             <button 
               onClick={() => setViewMode('total')}
               className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${viewMode === 'total' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
             >
               Total Sales View
             </button>
             <button 
               onClick={() => setViewMode('jrh')}
               className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${viewMode === 'jrh' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
             >
               JRH Only View
             </button>
          </div>

          {tab === 'daily' && (
            <div className="space-y-6 animate-in slide-in-from-right-2">
              <div className="space-y-1">
                 <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 ml-1 flex items-center gap-1">
                   <Calendar className="w-3 h-3" /> Select Date
                 </label>
                 <input
                   type="date"
                   value={date}
                   onChange={e => setDate(e.target.value)}
                   className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-orange-500 transition-all font-semibold text-slate-800 font-mono"
                 />
              </div>

              <div className="grid grid-cols-2 gap-3">
                 {viewMode === 'total' ? (
                   <>
                     <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 col-span-2 flex items-center justify-between">
                       <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1"><TrendingUp className="w-3 h-3"/> Total Day Sales</h3>
                       <div className="text-xl font-black font-mono text-slate-800">
                         {loadingStats ? "..." : `₹ ${stats.total.toFixed(2)}`}
                       </div>
                     </div>
                     <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-3">
                       <h3 className="text-[9px] font-bold uppercase tracking-wider text-yellow-700 mb-1">JRH Settlement</h3>
                       <div className="text-base font-black font-mono text-yellow-800">
                         {loadingStats ? "..." : `₹ ${stats.jrh.toFixed(2)}`}
                       </div>
                     </div>
                     <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3">
                       <h3 className="text-[9px] font-bold uppercase tracking-wider text-orange-700 mb-1">ONX Settlement</h3>
                       <div className="text-base font-black font-mono text-orange-800">
                         {loadingStats ? "..." : `₹ ${stats.onx.toFixed(2)}`}
                       </div>
                     </div>
                   </>
                 ) : (
                   <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 col-span-2 flex items-center justify-between">
                     <h3 className="text-[10px] font-bold uppercase tracking-wider text-yellow-700 flex items-center gap-1"><TrendingUp className="w-3 h-3"/> JRH Settlement (Day)</h3>
                     <div className="text-xl font-black font-mono text-yellow-800">
                       {loadingStats ? "..." : `₹ ${stats.jrh.toFixed(2)}`}
                     </div>
                   </div>
                 )}
              </div>

              {viewMode === 'total' && (
                <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4">
                   <h3 className="text-xs font-bold uppercase tracking-wider text-orange-800 mb-2">Opening Balance</h3>
                   {balanceLoading ? (
                       <div className="text-sm font-medium text-orange-500">Loading...</div>
                   ) : (
                       <div className="space-y-3">
                           <div className="text-2xl font-black font-mono text-orange-600">₹ {openingBalance.toFixed(2)}</div>
                           <div className="flex gap-2">
                             <input
                               type="number"
                               placeholder="Set new balance"
                               value={newBalanceStr}
                               onChange={e => setNewBalanceStr(e.target.value)}
                               className="flex-1 px-3 py-2 bg-white border border-orange-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm font-semibold font-mono"
                             />
                             <button
                               disabled={isUpdatingBalance || !newBalanceStr}
                               onClick={handleUpdateBalance}
                               className="px-4 py-2 bg-orange-600 text-white text-xs font-bold rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
                             >
                                Update
                             </button>
                           </div>
                           <p className="text-[10px] font-medium text-orange-500 leading-tight mt-2">
                              Closing balance is dynamically calculated in PDF as: Opening Balance + Today's Cash Sales.
                           </p>
                       </div>
                   )}
                </div>
              )}
            </div>
          )}

          {tab === 'monthly' && (
             <div className="space-y-6 animate-in slide-in-from-left-2">
              <div className="space-y-1 mt-2">
                   <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400 ml-1 flex items-center gap-1">
                     <Calendar className="w-3 h-3" /> Select Month
                   </label>
                   <input
                     type="month"
                     value={month}
                     onChange={e => setMonth(e.target.value)}
                     className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-orange-500 transition-all font-semibold text-slate-800 font-mono"
                   />
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4">
                 {viewMode === 'total' ? (
                   <>
                     <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 col-span-2 flex items-center justify-between">
                       <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1"><TrendingUp className="w-3 h-3"/> Total Monthly Sales</h3>
                       <div className="text-xl font-black font-mono text-slate-800">
                         {loadingStats ? "..." : `₹ ${stats.total.toFixed(2)}`}
                       </div>
                     </div>
                     <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-3">
                       <h3 className="text-[9px] font-bold uppercase tracking-wider text-yellow-700 mb-1">Monthly JRH Settlement</h3>
                       <div className="text-lg font-black font-mono text-yellow-800">
                         {loadingStats ? "..." : `₹ ${stats.jrh.toFixed(2)}`}
                       </div>
                     </div>
                     <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3">
                       <h3 className="text-[9px] font-bold uppercase tracking-wider text-orange-700 mb-1">Monthly ONX Settlement</h3>
                       <div className="text-lg font-black font-mono text-orange-800">
                         {loadingStats ? "..." : `₹ ${stats.onx.toFixed(2)}`}
                       </div>
                     </div>
                   </>
                 ) : (
                   <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 col-span-2 flex items-center justify-between">
                     <h3 className="text-[10px] font-bold uppercase tracking-wider text-yellow-700 flex items-center gap-1"><TrendingUp className="w-3 h-3"/> JRH Settlement (Monthly)</h3>
                     <div className="text-xl font-black font-mono text-yellow-800">
                       {loadingStats ? "..." : `₹ ${stats.jrh.toFixed(2)}`}
                     </div>
                   </div>
                 )}
              </div>
             </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex gap-4">
             <button
               onClick={() => downloadReport('pdf')}
               disabled={isGenerating}
               className="flex-1 flex items-center justify-center gap-2 py-4 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-sm shadow-md transition-all disabled:opacity-50"
             >
               <FileText className="w-4 h-4" />
               Download PDF
             </button>
             <button
               onClick={() => downloadReport('csv')}
               disabled={isGenerating}
               className="flex-1 flex items-center justify-center gap-2 py-4 px-4 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold text-sm shadow-md shadow-green-200 transition-all disabled:opacity-50"
             >
               <FileSpreadsheet className="w-4 h-4" />
               Download CSV
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
