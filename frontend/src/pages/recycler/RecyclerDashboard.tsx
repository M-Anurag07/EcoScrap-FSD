import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { api } from '../../services/api';
import { ScrapLot, Transaction } from '../../types';
import { Building2, CheckCircle2, Sliders } from 'lucide-react';

export const RecyclerDashboard: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useLanguage();
  const isDark = theme === 'dark';

  const [openLots, setOpenLots] = useState<ScrapLot[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [quotingLotId, setQuotingLotId] = useState<number | null>(null);
  const [quoteRate, setQuoteRate] = useState<number>(500);

  useEffect(() => {
    async function loadData() {
      try {
        const [lotsRes, txnsRes] = await Promise.all([
          api.getLots({ status: 'available' }),
          api.getTransactions(),
        ]);
        setOpenLots(lotsRes);
        setTransactions(txnsRes);
      } catch (err) {
        console.error('Failed to load recycler dashboard data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSendQuotation = async (lot: ScrapLot) => {
    try {
      await api.submitQuotation(lot.id, quoteRate);
      alert(`Quotation of ₹${quoteRate}/kg submitted for lot ${lot.lot_ref}!`);
      setQuotingLotId(null);
      const [lotsRes, txnsRes] = await Promise.all([
        api.getLots({ status: 'available' }),
        api.getTransactions(),
      ]);
      setOpenLots(lotsRes);
      setTransactions(txnsRes);
    } catch (err: any) {
      alert(`Quotation error: ${err.message}`);
    }
  };

  const completed = transactions.filter((t) => t.transaction_status === 'completed');
  const activePickups = transactions.filter((t) =>
    ['accepted', 'pickup_scheduled', 'handed_over'].includes(t.transaction_status)
  );
  const totalSpent = completed.reduce((sum, t) => sum + t.final_price, 0);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-sky-500">
          <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold">Loading recycler portal...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div
        data-tour="welcome-banner"
        className={`rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border ${
          isDark
            ? 'bg-gradient-to-r from-[#0F172A] via-[#111C2E] to-[#1E293B] border-sky-400/30'
            : 'bg-gradient-to-r from-slate-900 via-slate-800 to-sky-900 border-slate-700'
        }`}
      >
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-semibold mb-2 border border-sky-400/30">
            <Building2 className="w-3.5 h-3.5" />
            <span>Authorized Circular Facility Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {user?.name || 'Recycling Hub'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Authorization:{' '}
            <strong className="text-white font-mono">
              {user?.authorization_status?.toUpperCase() || 'VERIFIED'}
            </strong>{' '}
            • Direct scrap lots available for immediate purchase bidding.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/recycler/rates"
            className="px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
          >
            <Sliders className="w-4 h-4" />
            <span>Configure Buying Rates</span>
          </Link>
          <Link
            to="/recycler/handovers"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Weighbridge Signoffs</span>
          </Link>
        </div>
      </div>

      {/* Recycler Metrics Cards */}
      <div data-tour="kpi-grid" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Available Collector Lots
          </span>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{openLots.length}</p>
          <span className="text-[11px] text-blue-700 font-medium">Ready for quotations</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Active Pickup Dispatches
          </span>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{activePickups.length}</p>
          <span className="text-[11px] text-purple-700 font-medium">Vehicles assigned</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Completed Purchases
          </span>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">{completed.length}</p>
          <span className="text-[11px] text-emerald-700 font-medium">Certified scale handovers</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Total Procurement Spend
          </span>
          <p className="text-2xl font-bold text-slate-900 mt-2 font-mono">₹{totalSpent.toLocaleString()}</p>
          <span className="text-[11px] text-slate-500 font-medium">Disbursed to collectors</span>
        </div>
      </div>

      {/* Open Scrap Lots Available for Bidding */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Direct Collector Scrap Lots Open for Procurement
            </h2>
            <p className="text-xs text-slate-500">
              Submit competitive per-kg purchase rates to secure doorstep collection
            </p>
          </div>
          <span className="text-xs font-semibold text-blue-800 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            {openLots.length} Lots Available
          </span>
        </div>

        {openLots.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No unallocated scrap lots currently available.
          </div>
        ) : (
          <div className="space-y-3">
            {openLots.map((lot) => (
              <div
                key={lot.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-sky-400 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">{lot.lot_ref}</span>
                    <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {lot.category_name}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      <strong>{lot.collector_name}</strong> ({lot.collector_location || 'Mumbai'})
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-1">
                    {lot.description || 'Verified scrap material lot ready for inspection and transport.'}
                  </p>

                  <div className="flex items-center gap-3 text-xs text-slate-500 pt-1">
                    <span>
                      Weight: <strong className="text-slate-800 font-mono">{lot.weight_kg} kg</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Estimated Gross:{' '}
                      <strong className="text-emerald-700 font-mono">
                        ₹{lot.estimated_value?.toLocaleString()}
                      </strong>
                    </span>
                    <span>•</span>
                    <span className="capitalize">Condition: {lot.condition}</span>
                  </div>
                </div>

                {/* Quick Quote Submission */}
                <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                  {quotingLotId === lot.id ? (
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <input
                          type="number"
                          value={quoteRate}
                          onChange={(e) => setQuoteRate(Number(e.target.value))}
                          placeholder="Rate/kg"
                          className="w-24 border rounded-xl px-2 py-1.5 text-xs font-bold font-mono"
                        />
                        <span className="text-[10px] text-slate-400 absolute right-2 top-1/2 -translate-y-1/2">
                          ₹/kg
                        </span>
                      </div>
                      <button
                        onClick={() => handleSendQuotation(lot)}
                        className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
                      >
                        Submit
                      </button>
                      <button
                        onClick={() => setQuotingLotId(null)}
                        className="text-xs text-slate-400 hover:text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setQuotingLotId(lot.id);
                        setQuoteRate(lot.estimated_value / lot.weight_kg);
                      }}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-sky-50 hover:text-blue-700 font-bold text-xs text-slate-700 transition-colors"
                    >
                      Submit Quotation
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
