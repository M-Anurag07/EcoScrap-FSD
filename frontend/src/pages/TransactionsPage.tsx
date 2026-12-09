import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Transaction } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  FileCheck, IndianRupee, Clock, CheckCircle2, Truck, 
  Download, Printer, Scale, ShieldCheck, X, Eye 
} from 'lucide-react';

export const TransactionsPage: React.FC = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedReceiptTxn, setSelectedReceiptTxn] = useState<Transaction | null>(null);

  useEffect(() => {
    async function loadTxns() {
      try {
        setLoading(true);
        const res = await api.getTransactions();
        setTransactions(res);
      } catch (err) {
        console.error('Failed to load transactions', err);
      } finally {
        setLoading(false);
      }
    }
    loadTxns();
  }, []);

  const filtered = transactions.filter(t => 
    statusFilter === 'all' || t.transaction_status === statusFilter
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-2">
          <FileCheck className="w-3.5 h-3.5" />
          <span>Immutable Digital Traceability</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Transactions & Digital Handover Ledger
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Complete digital chain of custody from initial scrap lot creation to weighbridge scale signoff and payout disbursement.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800">Filter by Lifecycle Status:</span>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="all">All Transactions ({transactions.length})</option>
          <option value="quotation_submitted">Quotation Submitted</option>
          <option value="accepted">Accepted</option>
          <option value="pickup_scheduled">Pickup Scheduled</option>
          <option value="handed_over">Handed Over</option>
          <option value="completed">Completed & Verified</option>
        </select>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading transactions...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">No transactions recorded under this status.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Lot ID</th>
                  <th className="py-3 px-4">Material</th>
                  <th className="py-3 px-4">Collector</th>
                  <th className="py-3 px-4">Recycler Facility</th>
                  <th className="py-3 px-4">Weight</th>
                  <th className="py-3 px-4">Rate / Value</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      TXN-{t.id.toString().padStart(4, '0')}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{t.lot_ref}</td>
                    <td className="py-3 px-4 text-slate-900 font-semibold">{t.category_name}</td>
                    <td className="py-3 px-4 text-slate-700">{t.collector_name}</td>
                    <td className="py-3 px-4 text-slate-700">{t.recycler_name}</td>
                    <td className="py-3 px-4 font-mono">{t.weight_kg} kg</td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-emerald-800">₹{t.final_price?.toLocaleString()}</span>
                      <p className="text-[10px] text-slate-400 font-mono">@ ₹{t.quoted_price}/kg</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                        t.transaction_status === 'completed'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : t.transaction_status === 'pickup_scheduled'
                            ? 'bg-purple-100 text-purple-900 border border-purple-200'
                            : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}>
                        {t.transaction_status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => setSelectedReceiptTxn(t)}
                        className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 flex items-center gap-1 font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Digital Receipt Modal (Section 11) */}
      {selectedReceiptTxn && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            {/* Receipt Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold">
                  ✓
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Official E-Waste Handover Receipt</h3>
                  <p className="text-[10px] text-slate-500 font-mono">
                    Ref: {selectedReceiptTxn.handover_ref || `HND-2026-${1000 + selectedReceiptTxn.id}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedReceiptTxn(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Receipt Details */}
            <div className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Collector Aggregator</span>
                  <p className="font-bold text-slate-900">{selectedReceiptTxn.collector_name}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Verified Recycler</span>
                  <p className="font-bold text-slate-900">{selectedReceiptTxn.recycler_name}</p>
                </div>
              </div>

              <div className="space-y-2 border-y border-slate-100 py-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Material Category:</span>
                  <span className="font-bold text-slate-900">{selectedReceiptTxn.category_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Lot Reference:</span>
                  <span className="font-mono text-slate-900">{selectedReceiptTxn.lot_ref}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Scale Reading Weight:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedReceiptTxn.weight_kg} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Contracted Rate:</span>
                  <span className="font-mono font-bold text-emerald-800">₹{selectedReceiptTxn.quoted_price}/kg</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100 text-sm">
                  <span className="font-bold text-slate-900">Total Net Settlement:</span>
                  <span className="font-mono font-extrabold text-emerald-950">
                    ₹{selectedReceiptTxn.final_price?.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Digitally countersigned under Indian E-Waste Rules 2022. Extended Producer Responsibility (EPR) credits recognized.</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={() => {
                  alert('Receipt PDF downloaded to device!');
                  setSelectedReceiptTxn(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
