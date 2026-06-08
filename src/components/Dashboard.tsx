import React, { useState } from 'react';
import { Target, Trash2, LogOut, CheckCircle2, FileBarChart, Award } from 'lucide-react';
import { useSales } from '../hooks/useSales';
import { PaymentMethod, Sport, SaleItem } from '../types';
import { ReportsModal } from './ReportsModal';
import { RevenueChart } from './RevenueChart';
import { generateCertificatePDF } from '../lib/certificateUtils';

export function Dashboard() {
  const { sales, loading, addSale, deleteSale } = useSales();
  
  const [showReports, setShowReports] = useState(false);
  
  const [customerName, setCustomerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [emailId, setEmailId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [items, setItems] = useState<SaleItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  
  // Custom states for Delete Confirmation modal
  const [saleToDelete, setSaleToDelete] = useState<string | null>(null);
  const [deletePin, setDeletePin] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const filteredPastBookings = sales.filter(s => searchPhone && s.contactNumber.includes(searchPhone));

  const sportsOptions: Sport[] = ["Archery", "Shooting", "Darts", "RC Cars", "Archery Professional Course", "Shooting Professional Course"];

  const addItem = (sport: Sport) => {
    setItems([...items, { sport, price: 0, qty: 1 }]);
  };

  const updateItemPrice = (index: number, priceStr: string) => {
    const newItems = [...items];
    newItems[index].price = parseFloat(priceStr) || 0;
    setItems(newItems);
  };

  const updateItemQty = (index: number, qtyStr: string) => {
    const newItems = [...items];
    newItems[index].qty = Math.max(1, parseInt(qtyStr) || 1);
    setItems(newItems);
  };

  const removeItem = (index: number) => {
    const newItems = [...items];
    newItems.splice(index, 1);
    setItems(newItems);
  };

  // Calculate totals and splits
  const calculateTotals = () => {
    let totalAmount = 0;
    let onxShare = 0;
    let jrhShare = 0;

    items.forEach(item => {
      const itemTotal = item.price * (item.qty || 1);
      totalAmount += itemTotal;
      if (item.sport === 'RC Cars') {
        const rcJrhShare = itemTotal * 0.60;
        const rcOnxShare = itemTotal * 0.40;
        jrhShare += rcJrhShare;
        onxShare += rcOnxShare;
      } else {
        onxShare += itemTotal;
      }
    });

    return { totalAmount, onxShare, jrhShare };
  };

  const { totalAmount, onxShare, jrhShare } = calculateTotals();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      alert("Please add at least one sport to the booking.");
      return;
    }

    setIsSubmitting(true);
    try {
      await addSale({
        customerName,
        contactNumber,
        whatsappNumber,
        emailId,
        paymentMethod,
        items,
        totalAmount,
        onxShare,
        jrhShare
      });

      // Send email via API route
      try {
         await fetch('/api/send-receipt', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({
             customerName,
             contactNumber,
             items,
             totalAmount,
             paymentMethod,
             time: new Date().toLocaleString()
           })
         });
      } catch (emailErr) {
         console.error('Failed to send email receipt', emailErr);
      }
      
      setSuccessMsg(`Sale of ₹${totalAmount.toFixed(2)} recorded successfully.`);
      setTimeout(() => setSuccessMsg(''), 3000);
      
      // Reset Form
      setCustomerName('');
      setContactNumber('');
      setWhatsappNumber('');
      setEmailId('');
      setPaymentMethod('Cash');
      setItems([]);
    } catch (err: any) {
      alert("Error adding sale: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const paymentOptions: PaymentMethod[] = ['Cash', 'Card', 'UPI', 'Other'];

  const handleDeleteSale = (saleId: string) => {
    setSaleToDelete(saleId);
    setDeletePin('');
    setDeleteError('');
  };

  const confirmDelete = async () => {
    if (deletePin === "0808") {
      try {
        await deleteSale(saleToDelete!);
        setSaleToDelete(null);
        setDeletePin('');
      } catch (err: any) {
        setDeleteError("Error deleting sale: " + err.message);
      }
    } else {
      setDeleteError("Incorrect Master PIN.");
    }
  };

  const emojis: Record<Sport, React.ReactNode> = { 
    "Archery": "🏹", 
    "Shooting": (
      <svg viewBox="0 0 512 512" fill="currentColor" className="inline-block w-[1.2em] h-[1.2em] -mt-0.5">
        <path d="M464 128H144c-17.67 0-32 14.33-32 32v64H48c-17.67 0-32 14.33-32 32v128c0 17.67 14.33 32 32 32h64c17.67 0 32-14.33 32-32v-64h96l14.28 42.84C259.03 379.25 274.6 392 292 392h64c22.09 0 40-17.91 40-40V256h68c17.67 0 32-14.33 32-32v-64C496 142.33 481.67 128 464 128z M272 320h-76.35l14.2-42.59C215.11 261.64 231.13 250 248.8 250H272V320z"/>
      </svg>
    ), 
    "Darts": "🎯", 
    "RC Cars": "🏎️",
    "Archery Professional Course": "",
    "Shooting Professional Course": ""
  };

  return (
    <div className="min-h-screen bg-[#F4F0EB] p-4 sm:p-6 font-sans text-[#222222] flex flex-col gap-4">
      <header className="flex justify-between items-end mb-2">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="ONX TARGET SPORTS" className="h-20 object-contain" />
          <div>
            <p className="text-sm text-[#222222]/80 font-black uppercase tracking-widest">Academy Billing System</p>
            <p className="text-[10px] text-[#222222]/50 font-bold uppercase tracking-widest">v2.4</p>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-3">
            <button type="button" onClick={() => setShowReports(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#222222] text-white rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-black transition-colors">
              <FileBarChart className="w-3.5 h-3.5" />
              Reports
            </button>
            <div className="text-lg font-mono font-bold leading-none">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
          </div>
        </div>
      </header>

      {showReports && <ReportsModal onClose={() => setShowReports(false)} />}

      <main className="flex-1 flex flex-col">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-6 gap-4 flex-1">
          
          {/* Box 1: Customer Information Form */}
          <section className="lg:col-span-4 lg:row-span-6 bg-white rounded-3xl border border-[#E2DDD5] shadow-sm p-6 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#FF5A1F] flex items-center justify-center text-white">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                </div>
                <h2 className="font-bold text-lg">Registration</h2>
              </div>
              {successMsg && (
                <div className="flex items-center text-[10px] font-bold text-green-700 bg-green-100 px-2 py-1 rounded-full animate-in fade-in zoom-in duration-300">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Success
                </div>
              )}
            </div>
            
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-[#222222]/80 ml-1">Full Name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Arjun Sharma"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full px-4 py-3 bg-[#F4F0EB] border-none rounded-xl focus:ring-2 focus:ring-[#FF5A1F] transition-all text-sm font-semibold text-[#222222] placeholder-[#222222]/40"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#222222]/80 ml-1">Contact No</label>
                  <input
                    required
                    type="tel"
                    placeholder="+91 ..."
                    value={contactNumber}
                    onChange={e => setContactNumber(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F4F0EB] border-none rounded-xl focus:ring-2 focus:ring-[#FF5A1F] transition-all text-sm font-semibold text-[#222222] placeholder-[#222222]/40"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#222222]/80 ml-1">WhatsApp</label>
                  <input
                    type="tel"
                    placeholder="Same as contact"
                    value={whatsappNumber}
                    onChange={e => setWhatsappNumber(e.target.value)}
                    className="w-full px-4 py-3 bg-[#F4F0EB] border-none rounded-xl focus:ring-2 focus:ring-[#FF5A1F] transition-all text-sm font-semibold text-[#222222] placeholder-[#222222]/40"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-[#222222]/80 ml-1">Email Address</label>
                <input
                  type="email"
                  placeholder="name@email.com"
                  value={emailId}
                  onChange={e => setEmailId(e.target.value)}
                  className="w-full px-4 py-3 bg-[#F4F0EB] border-none rounded-xl focus:ring-2 focus:ring-[#FF5A1F] transition-all text-sm font-semibold text-[#222222] placeholder-[#222222]/40"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-[#222222]/80 ml-1">Payment Method</label>
                <div className="grid grid-cols-4 gap-2">
                  {paymentOptions.map(method => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 rounded-xl text-xs font-bold transition-all ${
                        paymentMethod === method
                          ? 'bg-[#222222] text-white shadow-md'
                          : 'bg-[#F4F0EB] text-[#222222]/60 hover:bg-[#E2DDD5]'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || items.length === 0}
              className="w-full py-4 bg-[#FF5A1F] hover:bg-[#E54813] text-white rounded-2xl font-bold text-lg shadow-lg shadow-[#FF5A1F]/20 transition-all mt-4 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  Processing...
                </span>
              ) : (
                <>Complete Booking</>
              )}
            </button>

            {/* Lookup Past History below Complete Booking */}
            <div className="mt-5 pt-4 border-t border-[#E2DDD5]/40 space-y-3">
              <div className="bg-[#F4F0EB] border border-[#E2DDD5] rounded-2xl p-4 space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#222222]/80 ml-1">Lookup Past History</label>
                  <input
                    type="search"
                    placeholder="Search by Contact Number..."
                    value={searchPhone}
                    onChange={e => setSearchPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#E2DDD5]/60 rounded-xl focus:ring-2 focus:ring-[#FF5A1F] transition-all text-sm font-semibold text-[#222222] placeholder-[#222222]/40"
                  />
                </div>
                {searchPhone && (
                  <div className="max-h-[140px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                    {filteredPastBookings.length > 0 ? (
                      filteredPastBookings.map(s => (
                        <div key={s.id} className="text-[10px] bg-white p-2.5 rounded-xl border border-[#E2DDD5] flex flex-col gap-1.5 shadow-sm">
                          <div className="flex justify-between font-bold items-center gap-2">
                            <div className="flex items-center gap-1.5 max-w-[150px] truncate">
                              <span className="truncate text-xs font-bold text-[#222222]" title={s.customerName}>{s.customerName}</span>
                              <button
                                type="button"
                                onClick={() => generateCertificatePDF(s.customerName, s.createdAt)}
                                className="text-[#FF5A1F] hover:text-[#E54813] p-0.5 bg-[#FF5A1F]/10 hover:bg-[#FF5A1F]/20 rounded transition-all inline-flex items-center justify-center shrink-0"
                                title="Make Certificate"
                              >
                                <Award className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className="text-[#FF5A1F] bg-[#FF5A1F]/10 px-1.5 py-0.5 rounded text-xs font-mono shrink-0">₹{s.totalAmount}</span>
                          </div>
                          <div className="text-[#222222]/60 font-medium flex justify-between">
                            <span>{new Date(s.createdAt?.seconds * 1000).toLocaleDateString()}</span>
                            <span className="uppercase">{s.paymentMethod}</span>
                          </div>
                          <div className="text-[#222222]/80 font-bold leading-tight mt-0.5">
                            {s.items.map(i => `${i.qty || 1}x ${i.sport}`).join(', ')}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-[10px] font-bold text-[#222222]/40 text-center py-2 uppercase tracking-wider">No history found</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Box 2: Activity Selection & Itemization */}
          <section className="lg:col-span-5 lg:row-span-3 bg-white rounded-3xl border border-[#E2DDD5] shadow-sm p-6 flex flex-col overflow-hidden">
            <div className="flex justify-between items-center mb-4">
               <div>
                 <h2 className="font-black text-sm uppercase tracking-widest text-[#222222]/80">Activities Tracker</h2>
                 <p className="text-[10px] text-[#222222]/40 mt-1">Select below to add to booking</p>
               </div>
               {items.length > 0 && <span className="text-[10px] font-bold text-[#FF5A1F] bg-[#FF5A1F]/10 px-2 py-1 rounded-full">{items.length} Added</span>}
            </div>
            
            <div className="grid grid-cols-4 gap-2 mb-4 shrink-0">
              {sportsOptions.map(sport => (
                <button
                  key={sport} type="button" onClick={() => addItem(sport)}
                  className="flex flex-col items-center justify-center p-2 sm:p-3 border-2 border-[#F4F0EB] bg-[#F4F0EB] rounded-2xl hover:border-[#FF5A1F] hover:bg-white transition-all group"
                >
                  <div className="text-xl sm:text-2xl mb-1">{emojis[sport]}</div>
                  <span className="font-bold text-[10px] text-[#222222]/80 group-hover:text-[#FF5A1F] uppercase text-center w-full truncate">{sport}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 -mx-1 px-1 custom-scrollbar min-h-[120px]">
              {items.length === 0 ? (
                <div className="h-full min-h-[100px] flex items-center justify-center border-2 border-dashed border-[#F4F0EB] rounded-2xl text-[#222222]/40 text-xs font-bold uppercase tracking-wider">
                   No Activities Selected
                </div>
              ) : (
                items.map((item, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 border-2 border-[#F4F0EB] bg-white rounded-2xl shadow-sm">
                    <div className="w-8 flex justify-center text-lg">{emojis[item.sport]}</div>
                    <div className="flex-1">
                      <div className="font-bold text-[#222222] text-sm">{item.sport}</div>
                      <div className="text-[9px] font-bold text-[#222222]/40 uppercase tracking-widest">
                        {item.sport === 'RC Cars' ? '60/40 Split JRH:Onx' : '100% Onx Revenue'}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <div className="relative w-16 sm:w-20 shrink-0">
                        <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-[#222222]/40 text-[10px] font-bold uppercase">Qty</span>
                        <input
                          type="number" min="1" step="1" required
                          value={item.qty || ''}
                          onChange={(e) => updateItemQty(index, e.target.value)}
                          className="w-full pl-7 pr-1 py-2 bg-[#F4F0EB] border-none rounded-xl text-sm font-bold text-[#222222] focus:ring-2 focus:ring-[#FF5A1F] transition-all font-mono text-center"
                        />
                      </div>
                      <div className="relative w-28 sm:w-32 shrink-0">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#222222]/40 text-sm font-bold">₹</span>
                        <input
                          type="number" min="0" step="0.01" required
                          value={item.price || ''}
                          onChange={(e) => updateItemPrice(index, e.target.value)}
                          className="w-full pl-7 pr-2 py-2 bg-[#F4F0EB] border-none rounded-xl text-sm font-bold text-[#222222] focus:ring-2 focus:ring-[#FF5A1F] transition-all font-mono"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                    <button type="button" onClick={() => removeItem(index)} className="p-2 text-[#222222]/30 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Box 3: Revenue Split Visualization - Designed to be highly compact */}
          <section className="lg:col-span-3 lg:row-span-3 bg-[#222222] rounded-3xl p-6 text-white overflow-hidden relative flex flex-col justify-start gap-4">
            <div className="relative z-10 flex flex-col gap-4 w-full">
              <h2 className="font-bold text-sm uppercase tracking-widest text-[#F4F0EB]/60">Live Calculation</h2>
              
              <div className="bg-[#111111]/40 border border-[#F4F0EB]/10 rounded-2xl p-4 space-y-1">
                <p className="text-xs text-[#F4F0EB]/60 font-bold uppercase tracking-wider">Total Amount</p>
                <p className="text-4xl font-bold font-mono tracking-tight text-[#FF5A1F]">₹ {totalAmount.toFixed(2)}</p>
              </div>

              <div className="space-y-4 bg-[#111111]/25 border border-[#F4F0EB]/5 rounded-2xl p-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#F4F0EB]/60">ONX Share</span>
                    <span className="text-sm font-bold text-[#FF5A1F] font-mono">₹ {onxShare.toFixed(2)}</span>
                  </div>
                  <div className="w-full bg-[#111111]/60 h-2 rounded-full overflow-hidden">
                     <div className="bg-[#FF5A1F] h-full transition-all duration-500 ease-out rounded-full" style={{ width: totalAmount ? `${(onxShare/totalAmount)*100}%` : '0%' }}></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#F4F0EB]/60">JRH Share (RC)</span>
                    <span className="text-sm font-bold text-blue-400 font-mono">₹ {jrhShare.toFixed(2)}</span>
                  </div>
                  <div className="w-full bg-[#111111]/60 h-2 rounded-full overflow-hidden">
                     <div className="bg-blue-400 h-full transition-all duration-500 ease-out rounded-full" style={{ width: totalAmount ? `${(jrhShare/totalAmount)*100}%` : '0%' }}></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-[#FF5A1F] rounded-full blur-[80px] opacity-15 pointer-events-none"></div>
          </section>

          {/* Box 4: Recent Sales Table */}
          <section className="lg:col-span-8 lg:row-span-3 bg-white rounded-3xl border border-[#E2DDD5] shadow-sm overflow-hidden flex flex-col min-h-[300px]">
            <div className="flex justify-between items-center p-6 pb-4 border-b border-[#F4F0EB]">
              <h2 className="font-black text-sm uppercase tracking-widest text-[#222222]/80">Recent Sales Log</h2>
              {sales.length > 0 && <span className="text-[10px] font-bold bg-[#F4F0EB] text-[#222222]/60 px-3 py-1.5 rounded-full uppercase tracking-wider">{sales.length} Records</span>}
            </div>
            
            <div className="flex-1 overflow-y-auto px-6 pb-6">
              {loading ? (
                <div className="h-full flex items-center justify-center text-[#222222]/40 text-xs font-bold uppercase tracking-widest">Loading...</div>
              ) : sales.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[#222222]/40 text-xs font-bold uppercase tracking-widest">No Sales Found</div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-white/95 backdrop-blur-sm z-10 box-shadow-bottom">
                    <tr className="text-[10px] text-[#222222]/50 border-b border-[#F4F0EB] uppercase font-bold tracking-wider">
                      <th className="pb-3 pl-2 pt-2">Customer</th>
                      <th className="pb-3 pt-2">Activities</th>
                      <th className="pb-3 pt-2">Payment</th>
                      <th className="pb-3 pt-2">Split Details</th>
                      <th className="pb-3 pt-2 text-right pr-2">Total</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-medium">
                    {sales.map(sale => (
                      <tr key={sale.id} className="border-b border-[#F4F0EB] hover:bg-[#F4F0EB]/80 transition-colors group">
                        <td className="py-3 pl-2">
                          <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                            <span className="text-[#222222] font-bold max-w-[120px] truncate block" title={sale.customerName}>{sale.customerName}</span>
                            <button
                              type="button"
                              onClick={() => generateCertificatePDF(sale.customerName, sale.createdAt)}
                              className="text-[#FF5A1F] hover:text-white hover:bg-[#FF5A1F] p-1 bg-[#FF5A1F]/10 rounded-lg transition-all flex items-center justify-center gap-1 shrink-0 group/cert"
                              title="Make Certificate"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span className="text-[9px] font-black uppercase tracking-wider">Cert</span>
                            </button>
                          </div>
                          <div className="text-[10px] text-[#222222]/40 font-mono mt-0.5">{new Date(sale.createdAt?.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </td>
                        <td className="py-3">
                           <div className="flex flex-wrap gap-1">
                             {sale.items.map((item, idx) => (
                               <span key={idx} className="bg-[#F4F0EB] text-[#222222]/60 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 border border-[#E2DDD5]/50">
                                 {item.qty || 1}x {emojis[item.sport]} {item.sport}
                               </span>
                             ))}
                           </div>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                            sale.paymentMethod === 'Cash' ? 'bg-emerald-100 text-emerald-700' :
                            sale.paymentMethod === 'UPI' ? 'bg-indigo-100 text-indigo-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {sale.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] font-bold text-[#FF5A1F]">ONX: ₹{sale.onxShare.toFixed(0)}</span>
                            {sale.jrhShare > 0 && <span className="text-[10px] font-bold text-blue-500">JRH: ₹{sale.jrhShare.toFixed(0)}</span>}
                          </div>
                        </td>
                        <td className="py-3 text-right pr-2">
                          <div className="flex items-center justify-end gap-2">
                            <span className="font-bold text-sm text-[#222222] font-mono">₹{sale.totalAmount.toFixed(0)}</span>
                            <button
                               type="button"
                               onClick={() => handleDeleteSale(sale.id)}
                               className="text-[#222222]/30 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                               title="Delete Sale (Requires Master PIN)"
                            >
                               <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

        </form>

        {/* Revenue Chart Visualization */}
        <div className="mt-4 shrink-0">
          <RevenueChart sales={sales} />
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {saleToDelete && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-500" />
              Delete Sale
            </h3>
            <p className="text-sm text-slate-600">Enter the Master PIN to permanently delete this sale.</p>
            <div className="space-y-1">
               <input
                 type="password"
                 placeholder="Enter PIN"
                 value={deletePin}
                 onChange={(e) => setDeletePin(e.target.value)}
                 className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-orange-500 transition-all font-mono font-bold text-slate-800"
                 autoFocus
               />
               {deleteError && <p className="text-red-500 text-xs font-bold mt-1 ml-1">{deleteError}</p>}
            </div>
            <div className="flex gap-3 justify-end mt-6 pt-4">
              <button 
                type="button"
                onClick={() => setSaleToDelete(null)} 
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 transition-colors"
               >
                 Cancel
               </button>
              <button 
                type="button"
                onClick={confirmDelete} 
                className="px-5 py-2.5 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-200 transition-all"
               >
                 Delete
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
