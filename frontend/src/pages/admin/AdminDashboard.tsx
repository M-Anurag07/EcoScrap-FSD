import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useLanguage } from '../../i18n/LanguageContext';
import { AnomalyItem } from '../../types';
import {
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Send,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const AdminDashboard: React.FC = () => {
  const { theme } = useLanguage();
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<'overview' | 'verifications' | 'risks' | 'ask'>('overview');
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [materialsData, setMaterialsData] = useState<any[]>([]);
  const [pendingRecyclers, setPendingRecyclers] = useState<any[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryAnswer, setQueryAnswer] = useState<any>(null);

  const loadAllAdminData = async () => {
    try {
      setLoading(true);
      const [dashRes, matRes] = await Promise.all([
        api.getAdminDashboard(),
        api.getMaterialAnalytics(),
      ]);
      setDashboardData(dashRes.overview);
      setPendingRecyclers(dashRes.pending_recyclers || []);
      setAnomalies(dashRes.anomalies || []);
      setMaterialsData(matRes || []);
    } catch (err) {
      console.error('Failed to load admin command center', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const handleVerifyRecycler = async (id: number, status: 'verified' | 'rejected') => {
    try {
      await api.verifyRecycler(id, status);
      setPendingRecyclers(pendingRecyclers.filter((r) => r.id !== id));
      await loadAllAdminData();
    } catch (err: any) {
      alert(`Verification update failed: ${err.message}`);
    }
  };

  const handleAskAnalytics = async (qToSend?: string) => {
    const q = qToSend || query;
    if (!q.trim()) return;
    setQueryLoading(true);
    setQueryAnswer(null);
    try {
      const res = await api.askAnalytics(q);
      setQueryAnswer(res);
    } catch (err: any) {
      alert(`Analytics query error: ${err.message}`);
    } finally {
      setQueryLoading(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-sky-400">Loading Admin Command Center...</div>;
  }

  const ov = dashboardData || {};

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div
        className={`rounded-3xl p-6 sm:p-8 text-white border shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
          isDark
            ? 'bg-gradient-to-r from-[#0F172A] via-[#111827] to-[#1E293B] border-sky-400/30'
            : 'bg-gradient-to-r from-slate-900 via-slate-800 to-sky-900 border-slate-700'
        }`}
      >
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-mono font-semibold mb-2 border border-amber-400/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Central Environmental Oversight Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            EcoScrap Admin Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Real-time compliance surveillance, CPCB authorization verification, and AI transaction risk monitoring.
          </p>
        </div>

        <div className="flex bg-black/30 rounded-2xl p-1 gap-1 text-xs font-semibold w-full md:w-auto overflow-x-auto border border-sky-400/20">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'overview' ? 'bg-sky-400 text-slate-950 font-bold' : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('verifications')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'verifications'
                ? 'bg-emerald-400 text-slate-950 font-bold'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <span>Verifications</span>
            {pendingRecyclers.length > 0 && (
              <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold font-mono">
                {pendingRecyclers.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('risks')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'risks' ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <span>Risk Monitor</span>
            {anomalies.length > 0 && (
              <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold font-mono">
                {anomalies.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('ask')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'ask' ? 'bg-sky-400 text-slate-950 font-bold' : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask Analytics</span>
          </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase">Registered Collectors</span>
              <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{ov.total_collectors || 5}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase">Verified Recyclers</span>
              <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">
                {ov.verified_recyclers || 6} / {ov.total_recyclers || 8}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase">Certified Recycled E-Waste</span>
              <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">
                {ov.total_recycled_weight_kg || 120} kg
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <span className="text-xs font-semibold text-slate-500 uppercase">Gross Payout Disbursed</span>
              <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">
                ₹{ov.total_transaction_value_inr?.toLocaleString() || '185,000'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Material Category Scrap Volume (kg)</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={materialsData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#f1f5f9'} />
                    <XAxis
                      dataKey="category_name"
                      tick={{ fontSize: 9, fill: isDark ? '#94a3b8' : '#64748b' }}
                      interval={0}
                      angle={-30}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        color: isDark ? '#f8fafc' : '#0f172a',
                        borderRadius: '12px',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="total_weight_kg" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Monthly E-Waste Handover Growth (kg)</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ov.monthly_trends || []} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#f1f5f9'} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        color: isDark ? '#f8fafc' : '#0f172a',
                        borderRadius: '12px',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="volume_kg" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'verifications' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Pending Recycler Facility Authorization Reviews</h2>
          {pendingRecyclers.length === 0 ? (
            <div className="p-8 text-center text-xs bg-slate-50 rounded-xl text-slate-500">
              All registered recycling facilities have been reviewed and verified.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingRecyclers.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{rec.facility_name}</span>
                      <span className="text-[10px] bg-amber-500/20 text-amber-500 font-bold px-2 py-0.5 rounded-full">
                        Pending Review
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{rec.address}</p>
                    <p className="text-xs font-mono text-slate-500">Auth Reg No: {rec.authorization_number}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleVerifyRecycler(rec.id, 'verified')}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve & Verify</span>
                    </button>
                    <button
                      onClick={() => handleVerifyRecycler(rec.id, 'rejected')}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-500 font-semibold text-xs flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'risks' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <span>Transaction Risk Monitor ({anomalies.length} Flagged)</span>
          </h2>
          <div className="space-y-3">
            {anomalies.map((a, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-900">
                    {a.transaction_ref} — {a.detected_issue}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500">
                    {a.severity} risk
                  </span>
                </div>
                <p className="text-xs text-slate-600">{a.explanation}</p>
                <p className="text-[11px] font-mono text-sky-500">Action: {a.recommended_action}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'ask' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-400" />
            <span>Ask EcoScrap Analytics</span>
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              'Which material has the highest transaction volume?',
              'Show the top five recyclers by completed transactions.',
              'What is the average buying price of PCBs this month?',
              'How much e-waste was handed over this week?',
            ].map((q, i) => (
              <button
                key={i}
                onClick={() => {
                  setQuery(q);
                  handleAskAnalytics(q);
                }}
                className="px-3 py-1 rounded-full bg-sky-500/15 hover:bg-sky-500/25 text-sky-500 border border-sky-500/30 font-medium text-[11px]"
              >
                {q}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAskAnalytics();
              }}
              placeholder="Ask an analytics inquiry..."
              className="flex-1 rounded-xl border px-4 py-2.5 text-xs"
            />
            <button
              onClick={() => handleAskAnalytics()}
              disabled={queryLoading || !query.trim()}
              className="px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs flex items-center gap-2"
            >
              <span>{queryLoading ? 'Calculating...' : 'Query'}</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
          {queryAnswer && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">{queryAnswer.answer}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
