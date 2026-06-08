import React, { useMemo, useState } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Sale } from '../types';

interface RevenueChartProps {
  sales: Sale[];
}

export function RevenueChart({ sales }: RevenueChartProps) {
  const [viewMode, setViewMode] = useState<'daily' | 'monthly'>('daily');

  const chartData = useMemo(() => {
    if (!sales || sales.length === 0) return [];

    const grouped = sales.reduce((acc, sale) => {
      if (!sale.createdAt?.seconds) return acc;
      
      const date = new Date(sale.createdAt.seconds * 1000);
      let key = '';
      let sortKey = '';

      if (viewMode === 'daily') {
        key = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      } else {
        key = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }

      if (!acc[key]) {
        acc[key] = { name: key, sortKey, onx: 0, jrh: 0, total: 0 };
      }

      acc[key].onx += sale.onxShare;
      acc[key].jrh += sale.jrhShare;
      acc[key].total += sale.totalAmount;

      return acc;
    }, {} as Record<string, any>);

    return Object.values(grouped).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [sales, viewMode]);

  return (
    <section id="revenue-chart-section" className="bg-white rounded-3xl border border-[#E2DDD5] shadow-sm p-6 flex flex-col min-h-[350px]">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="font-black text-sm uppercase tracking-widest text-[#222222]/80">Revenue Trends</h2>
          <p className="text-[10px] text-[#222222]/40 mt-1">ONX vs JRH Settlement tracking</p>
        </div>
        <div className="flex bg-[#F4F0EB] rounded-xl p-1">
          <button
            id="btn-view-daily"
            type="button"
            onClick={() => setViewMode('daily')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'daily'
                ? 'bg-white text-[#222222] shadow-sm'
                : 'text-[#222222]/50 hover:text-[#222222]'
            }`}
          >
            Daily
          </button>
          <button
            id="btn-view-monthly"
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'monthly'
                ? 'bg-white text-[#222222] shadow-sm'
                : 'text-[#222222]/50 hover:text-[#222222]'
            }`}
          >
            Monthly
          </button>
        </div>
      </div>
      
      <div className="flex-1 w-full min-h-[250px]">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-[#222222]/40 text-xs font-bold uppercase tracking-widest border-2 border-dashed border-[#F4F0EB] rounded-2xl">
            No Data Available
          </div>
        ) : viewMode === 'daily' ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorOnx" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF5A1F" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#FF5A1F" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorJrh" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0EB" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#222222', opacity: 0.5, fontWeight: 700 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#222222', opacity: 0.5, fontWeight: 700 }}
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: '16px', 
                  border: '1px solid #E2DDD5', 
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                  padding: '12px',
                  fontWeight: 700,
                  fontSize: '12px'
                }}
                itemStyle={{ padding: '2px 0' }}
                formatter={(value: any) => [`₹${Number(value).toFixed(0)}`, undefined]}
              />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 700, paddingTop: '10px' }} />
              <Area type="monotone" dataKey="onx" name="ONX Share" stroke="#FF5A1F" strokeWidth={3} fillOpacity={1} fill="url(#colorOnx)" />
              <Area type="monotone" dataKey="jrh" name="JRH Share" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorJrh)" />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F0EB" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#222222', opacity: 0.5, fontWeight: 700 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#222222', opacity: 0.5, fontWeight: 700 }}
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: '16px', 
                  border: '1px solid #E2DDD5', 
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                  padding: '12px',
                  fontWeight: 700,
                  fontSize: '12px'
                }}
                itemStyle={{ padding: '2px 0' }}
                formatter={(value: any) => [`₹${Number(value).toFixed(0)}`, undefined]}
              />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 700, paddingTop: '10px' }} />
              <Bar dataKey="onx" name="ONX Share" fill="#FF5A1F" radius={[6, 6, 0, 0]} maxBarSize={50} />
              <Bar dataKey="jrh" name="JRH Share" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={50} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
