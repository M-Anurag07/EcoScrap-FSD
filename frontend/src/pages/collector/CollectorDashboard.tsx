import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { api } from '../../services/api';
import {
  Package,
  IndianRupee,
  Clock,
  Truck,
  PlusCircle,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const CollectorDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t, theme } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const isDark = theme === 'dark';

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await api.getCollectorDashboard();
        setData(res);
      } catch (err) {
        console.error('Failed to load collector dashboard', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-sky-500">
          <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold">{t('col_loading')}</span>
        </div>
      </div>
    );
  }

  const d = data || {
    total_lots: 0,
    total_estimated_value: 0,
    total_earnings: 0,
    pending_payments: 0,
    completed_transactions: 0,
    active_pickups: 0,
    recent_activity: [],
    benchmark_prices: [],
    nearby_recyclers: [],
    earnings_chart: [],
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Welcome Banner */}
      <div
        data-tour="welcome-banner"
        className={`rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border ${
          isDark
            ? 'bg-gradient-to-r from-[#0F172A] via-[#111C2E] to-[#0D2129] border-sky-400/30 text-white'
            : 'bg-gradient-to-r from-slate-900 via-slate-800 to-sky-900 border-slate-700 text-white'
        }`}
      >
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-sky-500/20 border border-sky-400/35 text-sky-300 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{t('col_badge')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t('col_namaste')}, {user?.name || 'Collector'}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            {t('col_summary', {
              count: d.total_lots || 0,
              value: (d.total_estimated_value || 0).toLocaleString(),
            })}
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <Link
            to="/create-lot"
            className="flex-1 md:flex-initial px-4 py-3 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 hover:from-sky-300 hover:to-emerald-300 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('col_upload_btn')}</span>
          </Link>
          <Link
            to="/matching"
            className="flex-1 md:flex-initial px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all flex items-center justify-center gap-2"
          >
            <span>{t('col_find_btn')}</span>
          </Link>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div data-tour="kpi-grid" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Earnings */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('kpi_earnings')}
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">
            ₹{d.total_earnings?.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1 mt-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t('kpi_verified_handovers', { count: d.completed_transactions || 0 })}</span>
          </span>
        </div>

        {/* Pending Payouts */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('kpi_pending')}
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">
            ₹{d.pending_payments?.toLocaleString()}
          </p>
          <span className="text-[11px] text-amber-700 font-medium flex items-center gap-1 mt-1">
            <span>{t('kpi_awaiting_scale')}</span>
          </span>
        </div>

        {/* Active Lots */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('kpi_tracked_lots')}
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{d.total_lots}</p>
          <Link to="/lots" className="text-[11px] text-blue-700 font-medium flex items-center gap-1 mt-1 hover:underline">
            <span>{t('kpi_manage_lots')}</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Active Pickups */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('kpi_pickups')}
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{d.active_pickups}</p>
          <span className="text-[11px] text-purple-700 font-medium flex items-center gap-1 mt-1">
            <span>{t('kpi_vehicles_transit')}</span>
          </span>
        </div>
      </div>

      {/* Main Grid: Chart & Benchmark Ticker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Earnings Over Time Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{t('chart_earnings_title')}</h2>
              <p className="text-xs text-slate-500">{t('chart_earnings_sub')}</p>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              {t('chart_verified_scale')}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={d.earnings_chart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="earningsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#f1f5f9'} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, t('kpi_earnings')]}
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    color: isDark ? '#f8fafc' : '#0f172a',
                    borderRadius: '12px',
                    border: isDark ? '1px solid rgba(56,189,248,0.3)' : '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="earnings" stroke="#38bdf8" strokeWidth={2.5} fillOpacity={1} fill="url(#earningsGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Material Benchmark Price Ticker */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-sky-500" />
              <span>{t('bench_title')}</span>
            </h2>
            <Link to="/prices" className="text-xs font-semibold text-blue-700 hover:underline">
              {t('view_all')}
            </Link>
          </div>

          <div className="space-y-2.5">
            {d.benchmark_prices.map((cat: any) => (
              <div
                key={cat.id}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 flex items-center justify-between transition-colors"
              >
                <div>
                  <p className="text-xs font-bold text-slate-800">{cat.name}</p>
                  <span
                    className={`text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded ${
                      cat.hazard_level === 'critical' || cat.hazard_level === 'high'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {cat.hazard_level} hazard
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-800 font-mono">₹{cat.rate_per_kg}/kg</span>
                  <p className="text-[10px] text-slate-400">{t('indicative')}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
            💡 <strong>{t('bench_note_title')}</strong> {t('bench_note_body')}
          </div>
        </div>
      </div>

      {/* Lower Section: Recent Handover Activity & Verified Recyclers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions Feed */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">{t('recent_txns_title')}</h2>
            <Link to="/transactions" className="text-xs font-semibold text-blue-700 hover:underline">
              {t('full_ledger')}
            </Link>
          </div>

          {d.recent_activity.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">{t('no_txns_msg')}</div>
          ) : (
            <div className="space-y-3">
              {d.recent_activity.map((act: any) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl border border-slate-200 hover:border-slate-300 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{act.lot_ref}</span>
                      <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-medium">
                        {act.material}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      <strong className="text-slate-700">{act.recycler}</strong> • {act.date}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-900 font-mono">₹{act.amount?.toLocaleString()}</p>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                        act.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {act.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Nearby Verified Recyclers Directory */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{t('verified_facilities_title')}</span>
            </h2>
            <Link to="/matching" className="text-xs font-semibold text-blue-700 hover:underline">
              {t('match_engine')}
            </Link>
          </div>

          <div className="space-y-3">
            {d.nearby_recyclers.map((rec: any) => (
              <div
                key={rec.id}
                className="p-3 rounded-xl border border-slate-200 hover:border-sky-400 flex items-center justify-between group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {rec.name}
                    </span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-medium">
                      {t('verified_badge')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate max-w-xs">{rec.address}</p>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400">
                    <span>
                      {t('radius_label')}: {rec.service_radius}
                    </span>
                    <span>•</span>
                    <span className={rec.pickup_available ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                      {rec.pickup_available ? t('pickup_available') : t('self_dropoff')}
                    </span>
                  </div>
                </div>

                <Link
                  to="/matching"
                  className="p-2 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-600 hover:text-sky-600 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
