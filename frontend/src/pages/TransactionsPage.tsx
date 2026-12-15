import React, { useState } from "react";
import { Download, Eye, FileText, X } from "lucide-react";
import { downloadReceiptPdf, ReceiptData } from "../utils/receiptPdf";

const DEMO_TRANSACTIONS: ReceiptData[] = [
  {
    transactionId: "TXN-0003",
    lotRef: "LOT-2026-1003",
    material: "Lithium-ion Batteries",
    collectorName: "Ramesh Yadav (EcoCollector)",
    recyclerFacility: "Sahyadri Advanced Li-ion Clean Recovery",
    weightKg: 8.2,
    ratePerKg: 330,
    estimatedValueInr: 2706,
    status: "Pickup Scheduled",
    createdAt: "2026-12-15",
  },
  {
    transactionId: "TXN-0001",
    lotRef: "LOT-2026-1002",
    material: "Copper Cables",
    collectorName: "Ramesh Yadav (EcoCollector)",
    recyclerFacility: "EcoGreen Certified Metals & E-Waste Ltd",
    weightKg: 28,
    ratePerKg: 460,
    estimatedValueInr: 12880,
    status: "Completed",
    createdAt: "2026-12-12",
  },
];

export const TransactionsPage: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptData | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const visibleTransactions = DEMO_TRANSACTIONS.filter((tx) =>
    statusFilter === "all" ? true : tx.status === statusFilter
  );

  const handleDownloadPdf = (tx: ReceiptData) => {
    downloadReceiptPdf(tx);
    setDownloadNotice(
      `Downloaded ${tx.transactionId}-${tx.lotRef}-Receipt.pdf to your device.`
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-700/60 bg-emerald-950/50 px-3 py-1 text-xs font-medium text-emerald-300">
        <FileText className="h-3.5 w-3.5" />
        <span>Immutable Digital Traceability</span>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Transactions &amp; Digital Handover Ledger
          </h1>
          <p className="mt-1 text-sm opacity-75">
            Complete digital chain of custody from initial scrap lot creation to weighbridge
            scale signoff and payout disbursement.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="all">All Transactions ({DEMO_TRANSACTIONS.length})</option>
          <option value="Pickup Scheduled">Pickup Scheduled</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      {downloadNotice && (
        <div className="rounded-xl border border-emerald-700/70 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-200">
          {downloadNotice}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs uppercase tracking-wider opacity-70">
            <tr>
              <th className="px-4 py-3">Transaction ID</th>
              <th className="px-4 py-3">Lot ID</th>
              <th className="px-4 py-3">Material</th>
              <th className="px-4 py-3">Collector</th>
              <th className="px-4 py-3">Recycler Facility</th>
              <th className="px-4 py-3">Weight</th>
              <th className="px-4 py-3">Rate / Value</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {visibleTransactions.map((tx) => (
              <tr key={tx.transactionId} className="hover:bg-slate-900/50">
                <td className="px-4 py-3 font-mono font-semibold">{tx.transactionId}</td>
                <td className="px-4 py-3 font-mono text-xs">{tx.lotRef}</td>
                <td className="px-4 py-3 font-medium">{tx.material}</td>
                <td className="px-4 py-3 text-xs opacity-85">{tx.collectorName}</td>
                <td className="px-4 py-3 text-xs opacity-85">{tx.recyclerFacility}</td>
                <td className="px-4 py-3 font-mono text-xs">{tx.weightKg} kg</td>
                <td className="px-4 py-3 text-xs">
                  <div className="font-semibold text-emerald-300">
                    ₹{tx.estimatedValueInr.toLocaleString("en-IN")}
                  </div>
                  <div className="opacity-70">@ ₹{tx.ratePerKg}/kg</div>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-900">
                    {tx.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(tx)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-700 bg-slate-950 p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold">Digital Handover Receipt</h2>
                <p className="font-mono text-xs opacity-70">
                  {selectedReceipt.transactionId} · {selectedReceipt.lotRef}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="rounded-lg p-1.5 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="opacity-70">Material</span>
                <span className="font-medium">{selectedReceipt.material}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">Collector</span>
                <span>{selectedReceipt.collectorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">Recycler Facility</span>
                <span>{selectedReceipt.recyclerFacility}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">Declared Weight</span>
                <span className="font-mono">{selectedReceipt.weightKg} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">Estimated Value</span>
                <span className="font-mono font-bold text-emerald-300">
                  ₹{selectedReceipt.estimatedValueInr.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm hover:bg-slate-900"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleDownloadPdf(selectedReceipt)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <Download className="h-4 w-4" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};