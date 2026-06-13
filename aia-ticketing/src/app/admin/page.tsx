'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Users, 
  DollarSign, 
  ShieldCheck, 
  Cpu, 
  Sparkles,
  Calendar,
  Layers,
  Database,
  ArrowUpRight,
  Plug,
  Unplug,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { DashboardStats, DailyRegistration, CategoryBreakdown, TICKET_CATEGORY_LABELS, TICKET_CATEGORY_COLORS } from '@/types';
import { formatCurrency } from '@/lib/utils';

export default function AdminAnalytics() {
  const [loading, setLoading] = useState(true);
  const [dbInfo, setDbInfo] = useState<{ isSupabase: boolean; url?: string; forceLocal?: boolean; supabaseConfigured?: boolean }>({ isSupabase: false });
  const [disconnecting, setDisconnecting] = useState(false);
  const [showDbAlert, setShowDbAlert] = useState(false);
  const [dbMessage, setDbMessage] = useState('');
  
  // Dashboard stats state
  const [stats, setStats] = useState<DashboardStats>({
    total_registrations: 0,
    paid_count: 0,
    pending_count: 0,
    complimentary_count: 0,
    vip_count: 0,
    total_revenue: 0,
    checked_in_count: 0
  });

  const [dailyData, setDailyData] = useState<DailyRegistration[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryBreakdown[]>([]);
  const [recentCheckins, setRecentCheckins] = useState<any[]>([]);

  const handleDatabaseToggle = async () => {
    setDisconnecting(true);
    try {
      const action = dbInfo.isSupabase && !dbInfo.forceLocal ? 'disconnect' : 'reconnect';
      const response = await fetch('/api/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });

      const result = await response.json();
      if (result.success && result.data) {
        setDbInfo(result.data);
        setDbMessage(result.message || `Database ${action}ed successfully`);
        setShowDbAlert(true);
        setTimeout(() => setShowDbAlert(false), 3000);
      } else {
        setDbMessage(result.error || 'Failed to toggle database');
        setShowDbAlert(true);
      }
    } catch (error) {
      setDbMessage(error instanceof Error ? error.message : 'Error toggling database');
      setShowDbAlert(true);
    } finally {
      setDisconnecting(false);
    }
  };

  // Load stats on mount
  useEffect(() => {
    async function loadStats() {
      try {
        // Fetch dashboard stats
        const statsRes = await fetch('/api/stats');
        const statsData = await statsRes.json();
        
        if (statsData.success && statsData.data) {
          setStats(statsData.data.stats);
          setDailyData(statsData.data.daily);
          setCategoryData(statsData.data.categories);
        }

        // Fetch DB status
        const dbStatusRes = await fetch('/api/stats', { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'status' }) 
        });
        const statusData = await dbStatusRes.json();
        if (statusData.success && statusData.data) {
          setDbInfo(statusData.data);
        }
      } catch (err) {
        console.error('Error loading admin data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  // Format Recharts data
  const pieChartData = categoryData
    .filter(c => c.count > 0)
    .map(c => ({
      name: TICKET_CATEGORY_LABELS[c.category],
      value: c.count,
      color: TICKET_CATEGORY_COLORS[c.category]
    }));

  const checkinPercentage = stats.total_registrations > 0 
    ? Math.round((stats.checked_in_count / stats.total_registrations) * 100)
    : 0;

  const isForced = dbInfo.forceLocal === true;

  return (
    <div className="space-y-8 font-sans">
      
      {/* Alert Banner */}
      {showDbAlert && (
        <div className={`p-4 rounded-lg border ${isForced ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <p className={`text-sm font-mono ${isForced ? 'text-amber-800' : 'text-emerald-800'}`}>
            {dbMessage}
          </p>
        </div>
      )}
      
      {/* 1. DYNAMIC HEADER BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200/60 pb-6">
        <div>
          <h1 className="text-3xl font-space font-black text-slate-900">ANALYTICS ENGINE</h1>
          <p className="text-xs text-slate-500 mt-1">Live tracking portal for the AI for National Transformation Summit 2026.</p>
        </div>
        
        {/* DB Engine pill with toggle */}
        <div className={`flex flex-col gap-2 bg-white border ${isForced ? 'border-amber-200 bg-amber-50/50' : 'border-slate-200/60'} p-3 rounded-xl font-mono text-[10px] text-slate-650 shadow-xs`}>
          <div className="flex items-center gap-2.5">
            <Database className={`w-4 h-4 ${isForced ? 'text-amber-600' : 'text-purple-650'}`} />
            <div>
              <span className="text-[8px] block text-slate-400 uppercase">DATABASE LAYER ENGINE</span>
              <span className={`font-bold ${isForced ? 'text-amber-800' : 'text-slate-800'}`}>{dbInfo.url}</span>
            </div>
          </div>
          
          {/* Toggle Button */}
          {dbInfo.supabaseConfigured ? (
            <button
              onClick={handleDatabaseToggle}
              disabled={disconnecting}
              className={`flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-[9px] font-bold uppercase transition-all ${
                disconnecting
                  ? 'opacity-50 cursor-not-allowed'
                  : isForced
                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                    : 'bg-purple-100 text-purple-800 hover:bg-purple-200'
              }`}
            >
              {disconnecting ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  TOGGLING...
                </>
              ) : isForced ? (
                <>
                  <Plug className="w-3 h-3" />
                  RECONNECT
                </>
              ) : (
                <>
                  <Unplug className="w-3 h-3" />
                  DISCONNECT
                </>
              )}
            </button>
          ) : (
            <div className="text-[9px] font-mono text-slate-500 italic px-3 py-1.5 bg-slate-100 rounded-md">
              ⓘ Supabase not configured
            </div>
          )}
        </div>
      </div>

      {/* 2. GLOWING METRICS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Registrations */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 relative overflow-hidden group shadow-xs">
          <div className="absolute top-[2px] left-0 w-full h-[1px] bg-cyan-500/20 group-hover:bg-cyan-500/50 transition-colors"></div>
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">TOTAL REGISTRANTS</span>
              <span className="text-3xl font-space font-black text-slate-900 block">
                {loading ? '...' : stats.total_registrations}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <span className="text-[10px] font-mono text-cyan-700 mt-4 block flex items-center gap-1">
            ACTIVE PASSES ALLOCATED <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Revenue */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 relative overflow-hidden group shadow-xs">
          <div className="absolute top-[2px] left-0 w-full h-[1px] bg-emerald-500/20 group-hover:bg-emerald-500/50 transition-colors"></div>
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">REVENUE SETTLED</span>
              <span className="text-3xl font-space font-black text-slate-900 block">
                {loading ? '...' : formatCurrency(stats.total_revenue)}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-250 text-emerald-700">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <span className="text-[10px] font-mono text-emerald-700 mt-4 block flex items-center gap-1">
            AUDITED USD SETTLED <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Checked-In */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 relative overflow-hidden group shadow-xs">
          <div className="absolute top-[2px] left-0 w-full h-[1px] bg-purple-500/20 group-hover:bg-purple-500/50 transition-colors"></div>
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">CHECKED-IN COUNT</span>
              <span className="text-3xl font-space font-black text-slate-900 block">
                {loading ? '...' : stats.checked_in_count}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-250 text-purple-750">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <span className="text-[10px] font-mono text-purple-750 mt-4 block flex items-center gap-1">
            {checkinPercentage}% VENUE CAPACITY <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* VIP attendees */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 relative overflow-hidden group shadow-xs">
          <div className="absolute top-[2px] left-0 w-full h-[1px] bg-amber-500/20 group-hover:bg-amber-500/50 transition-colors"></div>
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">VIP EXECUTIVE COUNT</span>
              <span className="text-3xl font-space font-black text-slate-900 block">
                {loading ? '...' : stats.vip_count}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-250 text-amber-700">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <span className="text-[10px] font-mono text-amber-700 mt-4 block flex items-center gap-1">
            EXCLUSIVE SUITES ACTIVE <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

      </div>

      {/* 3. RESPONSIVE ANALYTICS CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Trend Area Chart (8 Columns) */}
        <div className="lg:col-span-8 bg-white border border-slate-200/60 rounded-2xl p-6 space-y-4 shadow-xs">
          <div>
            <h3 className="font-space font-extrabold text-slate-900 text-base">REGISTRATION VELOCITY TREND</h3>
            <p className="text-[10px] text-slate-500 font-mono">Daily aggregate of secure pass issuance codes.</p>
          </div>

          <div className="h-72 w-full font-mono text-[10px]">
            {loading ? (
              <div className="w-full h-full flex items-center justify-center text-cyan-600 animate-pulse">COMPILING GRAPH DATA...</div>
            ) : dailyData.length === 0 ? (
              <div className="w-full h-full flex items-center justify-center text-slate-500">No daily data pre-seeded yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cyberCyan" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0891b2" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#0891b2" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,23,42,0.06)" />
                  <XAxis dataKey="date" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: 'rgba(15,23,42,0.1)', color: '#0f172a' }}
                    labelStyle={{ color: '#0891b2' }}
                  />
                  <Area type="monotone" dataKey="count" name="Registrations" stroke="#0891b2" strokeWidth={2} fillOpacity={1} fill="url(#cyberCyan)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category breakdown (4 Columns) */}
        <div className="lg:col-span-4 bg-white border border-slate-200/60 rounded-2xl p-6 flex flex-col justify-between space-y-4 shadow-xs">
          <div>
            <h3 className="font-space font-extrabold text-slate-900 text-base">SEAT TIER CATEGORIES</h3>
            <p className="text-[10px] text-slate-500 font-mono">Seat allocation share breakdown.</p>
          </div>

          <div className="h-48 w-full flex items-center justify-center relative font-mono text-[9px]">
            {loading ? (
              <div className="text-cyan-600 animate-pulse">COMPILING PIE DATA...</div>
            ) : pieChartData.length === 0 ? (
              <div className="text-slate-500">No categories allocated.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: 'rgba(15,23,42,0.1)', color: '#0f172a' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
            
            {/* Center percentage pill */}
            <div className="absolute flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] text-slate-400 font-bold uppercase">CHECK-IN</span>
              <span className="text-xl font-space font-extrabold text-slate-900">{checkinPercentage}%</span>
            </div>
          </div>

          {/* Simple Legend panel */}
          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500 border-t border-slate-100 pt-4">
            {pieChartData.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1.5 truncate">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                <span className="truncate">{item.name} ({item.value})</span>
              </div>
            ))}
          </div>

        </div>

      </div>

      {/* 4. REAL-TIME GATE FEED OR LIVE SCAN TIMELINE */}
      <div className="bg-white border border-slate-200/60 rounded-2xl p-6 space-y-4 text-left shadow-xs">
        <div>
          <h3 className="font-space font-extrabold text-slate-900 text-base">VENUE CAPACITY CHECK-IN RULES</h3>
          <p className="text-[10px] text-slate-500 font-mono">Live checklist instructions for Gate checkers.</p>
        </div>

        <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-5 space-y-3 font-sans text-xs text-slate-650 leading-relaxed max-w-3xl">
          <h6 className="font-mono text-[10px] font-bold text-slate-900 uppercase tracking-wider">LANE MONITORING INSTRUCTIONS</h6>
          <ul className="list-disc pl-4 space-y-1.5">
            <li>Ensure the camera portal in <Link href="/verify" className="text-cyan-600 underline font-mono font-bold">Gate Camera Scan</Link> has continuous camera capture.</li>
            <li>All checked-in delegates will receive automatic updates in the <Link href="/admin/attendees" className="text-purple-600 underline font-mono font-bold">Attendee Sheet</Link> panel.</li>
            <li>Manual bypasses for offline USD EcoCash check-ins require administrative approvals from this portal.</li>
            <li>Synchronise paid delegates from external PostgreSQL databases using the <Link href="/admin/sync" className="text-cyan-600 underline font-mono font-bold">Database Sync Panel</Link>.</li>
            <li>Ask delegates to present their printable PDF badges or show their dynamic URL phone pass link.</li>
          </ul>
        </div>
      </div>

    </div>
  );
}
