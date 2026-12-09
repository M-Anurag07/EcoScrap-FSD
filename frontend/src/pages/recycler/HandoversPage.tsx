import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Transaction } from '../../types';
import { 
  CheckCircle2, Scale, ShieldCheck, FileText, Camera, 
  IndianRupee, AlertCircle, Clock, Check, Download 
} from 'lucide-react';

export const HandoversPage: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeHandoverTxn, setActiveHandoverTxn] = useState<Transaction | null>(null);
  const [scaleWeight, setScaleWeight] = useState<number>(0);
  const [confirming, setConfirming] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.getTransactions();
      setTransactions(res);
    } catch (err) {
      console.error('Failed to load transactions for handover', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openSignoffModal = (txn: Transaction) => {
    setActiveHandoverTxn(txn);
    setScaleWeight(txn.weight_kg || 10);
  };

  const handleConfirmWeighbridge = async () => {
    if (!activeHandoverTxn) return;
    setConfirming(true);
    try {
      // 1. Create or update handover record with verified scale weight
      const handover = await api.createHandover({
        transaction_id: activeHandoverTxn.id,
        confirmed_weight: Number(scaleWeight),
        photograph_path: '/uploads/demo_scale_receipt.jpg'
      });

      // 2. Complete two-sided signoff
      await api.confirmHandover(handover.id);

      alert(`Scale signoff confirmed! Generated Digital Handover Receipt: ${handover.reference_number}. Payment marked completed.`);
      setActiveHandoverTxn(null);
      await loadData();
    } catch (err: any) {
      alert(`Handover signoff failed: ${err.message}`);
    } finally {
      setConfirming(false);
    }
  };

  // Transactions requiring physical signoff: accepted, pickup_scheduled, handed_over
  const pendingSignoff = transactions.filter(t => 
    ['accepted', 'pickup_scheduled', 'handed_over'].includes(t.transaction_status)
  );
  const completedHandovers = transactions.filter(t => t.transaction_status === 'completed');

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold mb-2">
          <Scale className="w-3.5 h-3.5" />
          <span>Digital Traceability & Weighbridge Verification</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Weighbridge & Handover Signoffs
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Verify physical scale weights upon vehicle arrival. Two-sided digital confirmation enforces fair compensation and prevents fraud.
        </p>
      </div>

      {/* Pending Scale Signoffs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Consignments Awaiting Weighbridge Signoff ({pendingSignoff.length})</h2>
          <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            Physical Scale Verification Required
          </span>
        </div>

        {pendingSignoff.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No active consignments pending weighbridge signoff.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingSignoff.map((txn) => (
              <div
                key={txn.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-blue-400 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">{txn.lot_ref}</span>
                    <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {txn.category_name}
                    </span>
                    <span className="text-xs text-slate-500">
                      Collector: <strong>{txn.collector_name}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-600 pt-0.5">
                    <span>Declared Weight: <strong className="font-mono text-slate-900">{txn.weight_kg} kg</strong></span>
                    <span>•</span>
                    <span>Agreed Quoted Rate: <strong className="font-mono text-emerald-800">₹{txn.quoted_price}/kg</strong></span>
                    <span>•</span>
                    <span>Indicative Payout: <strong className="font-mono text-slate-900">₹{txn.final_price?.toLocaleString()}</strong></span>
                  </div>
                </div>

                <button
                  onClick={() => openSignoffModal(txn)}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 self-end md:self-auto"
                >
                  <Scale className="w-4 h-4" />
                  <span>Verify Scale & Sign Off</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completed Handover Receipts Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Completed Digital Handover Certificates ({completedHandovers.length})</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Handover Ref</th>
                <th className="py-3 px-4">Lot ID</th>
                <th className="py-3 px-4">Material</th>
                <th className="py-3 px-4">Confirmed Scale Weight</th>
                <th className="py-3 px-4">Final Value</th>
                <th className="py-3 px-4">Signoff Status</th>
                <th className="py-3 px-4">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {completedHandovers.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-mono font-bold text-blue-900">
                    {t.handover_ref || `HND-2026-${1000 + t.id}`}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700">{t.lot_ref}</td>
                  <td className="py-3 px-4 text-slate-900">{t.category_name}</td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{t.weight_kg} kg</td>
                  <td className="py-3 px-4 font-mono font-bold text-emerald-800">₹{t.final_price?.toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                      Two-Sided Verified
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => alert(`Downloading verified certificate for ${t.handover_ref || t.lot_ref}...`)}
                      className="text-xs text-blue-700 hover:underline flex items-center gap-1 font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Certificate</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Weighbridge Signoff Modal */}
      {activeHandoverTxn && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-blue-700" />
                <h3 className="text-base font-bold text-slate-900">Digital Scale Receipt Verification</h3>
              </div>
              <button
                onClick={() => setActiveHandoverTxn(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p>Lot Reference: <strong className="font-mono text-slate-900">{activeHandoverTxn.lot_ref}</strong></p>
                <p>Material: <strong className="text-slate-900">{activeHandoverTxn.category_name}</strong></p>
                <p>Agreed Quoted Rate: <strong className="text-emerald-800 font-mono">₹{activeHandoverTxn.quoted_price}/kg</strong></p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Verified Weighbridge Scale Reading (kg)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    value={scaleWeight}
                    onChange={(e) => setScaleWeight(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">kg</span>
                </div>
              </div>

              {/* Real-time recalculated payout */}
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                <span className="text-[10px] text-emerald-800 uppercase font-semibold">Final Disbursed Payout</span>
                <p className="text-xl font-extrabold text-emerald-950 font-mono">
                  ₹{Math.round(scaleWeight * activeHandoverTxn.quoted_price).toLocaleString()}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-900 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>By signing off, you confirm that physical material inspection is complete and compliant with CPCB hazardous e-waste storage regulations.</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveHandoverTxn(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmWeighbridge}
                disabled={confirming || scaleWeight <= 0}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
              >
                <span>{confirming ? 'Recording Signoff...' : 'Confirm Weighbridge Signoff'}</span>
                <Check className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
