import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';
import { PriceRecord } from '../types';
import { TrendingUp, Search, Info } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const PriceBoardPage: React.FC = () => {
  const { t, theme } = useLanguage();
  const isDark = theme === 'dark';

  const [prices, setPrices] = useState<PriceRecord[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function loadPrices() {
      try {
        setLoading(true);
        const [pRes, hRes] = await Promise.all([api.getPrices(), api.getPriceHistory()]);
        setPrices(pRes);
        setHistory(hRes);
        if (pRes.length > 0) {
          setSelectedCatId(pRes[0].category_id);
        }
      } catch (err) {
        console.error('Failed to load prices', err);
      } finally {
        setLoading(false);
      }
    }
    loadPrices();
  }, []);

  const filteredPrices = prices.filter(
    (p) =>
      p.category_name.toLowerCase().includes(search.toLowerCase()) ||
      (p.subcategory && p.subcategory.toLowerCase().includes(search.toLowerCase()))
  );

  const selectedCategoryObj = prices.find((p) => p.category_id === selectedCatId);
  const categoryHistory = history.filter((h) => h.category_id === selectedCatId);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-2">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>{t('pb_badge')}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {t('pb_title')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">{t('pb_sub')}</p>
      </div>

      {/* Notice Banner */}
      <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>{t('pb_notice_title')}</strong> {t('pb_notice_body')}
        </div>
      </div>

      {/* Main Grid: Interactive Chart + Price Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Price Trend Chart */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                <span>{selectedCategoryObj ? selectedCategoryObj.category_name : 'Material'}</span>{' '}
                <span>{t('pb_trend_suffix')}</span>
              </h2>
              <p className="text-xs text-slate-500">{t('pb_trend_sub')}</p>
            </div>
            {selectedCategoryObj && (
              <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
                ₹{selectedCategoryObj.current_reference_price}/kg
              </span>
            )}
          </div>

          <div className="h-64 w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={categoryHistory} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#1e293b' : '#f1f5f9'} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: isDark ? '#94a3b8' : '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => [`₹${val}/kg`, t('pb_trend_suffix')]}
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      color: isDark ? '#f8fafc' : '#0f172a',
                      borderRadius: '12px',
                      border: isDark ? '1px solid rgba(56,189,248,0.3)' : '1px solid #e2e8f0',
                      fontSize: '11px',
                    }}
                  />
                  <Line type="monotone" dataKey="price_per_kg" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 4, fill: '#10b981' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="text-[11px] text-slate-500">{t('pb_trend_hint')}</div>
        </div>

        {/* Right: Material Price Table */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">
              {t('pb_table_title')} ({prices.length})
            </h2>
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('pb_search_ph')}
                className="w-full border rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredPrices.map((p) => {
              const isSelected = selectedCatId === p.category_id;
              return (
                <div
                  key={p.category_id}
                  onClick={() => setSelectedCatId(p.category_id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                    isSelected
                      ? isDark
                        ? 'border-sky-400 bg-sky-500/10'
                        : 'border-sky-500 bg-sky-50/70 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{p.category_name}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.2 rounded-full uppercase ${
                          p.hazard_level === 'critical'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.hazard_level}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">{p.subcategory || 'Electronic scrap'}</p>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-extrabold text-emerald-800 font-mono">
                      ₹{p.current_reference_price}/kg
                    </span>
                    <p className="text-[10px] text-slate-400">
                      {t('pb_spread')}: ₹{p.indicative_min} - ₹{p.indicative_max}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
