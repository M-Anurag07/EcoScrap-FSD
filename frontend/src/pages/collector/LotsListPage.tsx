import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { ScrapLot } from "../../types";
import { resolveLotDisplayValuation, resolveLotTitle } from "../../utils/lotValuation";
import {
  Package,
  Search,
  Filter,
  PlusCircle,
  ArrowUpRight,
  Trash2,
  ChevronRight,
  WifiOff,
  RefreshCw,
} from "lucide-react";

const LOCAL_DRAFTS_KEY = "ecoscrap_local_lot_drafts";

function readLocalLotDrafts(): any[] {
  try {
    const raw = localStorage.getItem(LOCAL_DRAFTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function removeLocalLotDraft(id: string | number): void {
  const updated = readLocalLotDrafts().filter((item) => String(item.id) !== String(id));
  localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(updated));
}

export const LotsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [lots, setLots] = useState<ScrapLot[]>([]);
  const [localLots, setLocalLots] = useState<any[]>([]);
  const [offlineDrafts, setOfflineDrafts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const loadLots = async () => {
    try {
      setLoading(true);
      const serviceDrafts =
        typeof api.getOfflineDrafts === "function" ? api.getOfflineDrafts() : [];
      const localEntries = readLocalLotDrafts();

      setLocalLots(localEntries);
      setOfflineDrafts(serviceDrafts);

      const res = await api.getLots({ collector_only: false });
      setLots(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Failed to load lots", err);
      setLocalLots(readLocalLotDrafts());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLots();
  }, []);

  const handleDelete = async (lot: any) => {
    if (!confirm("Are you sure you want to delete this scrap lot?")) return;

    if (lot.__isLocal) {
      removeLocalLotDraft(lot.id);
      setLocalLots(readLocalLotDrafts());
      return;
    }

    try {
      await api.deleteLot(lot.id);
      setLots((prev) => prev.filter((l) => l.id !== lot.id));
    } catch (err: any) {
      alert(`Failed to delete lot: ${err.message}`);
    }
  };

  const syncOfflineDraft = async (draft: any) => {
    try {
      await api.createLot({
        category_id: draft.category_id,
        weight_kg: draft.weight_kg,
        condition: draft.condition,
        description: draft.description,
      });
      if (typeof api.removeOfflineDraft === "function") {
        api.removeOfflineDraft(draft.id);
      }
      removeLocalLotDraft(draft.id);
      await loadLots();
      alert("Offline draft synced successfully to live database!");
    } catch (err: any) {
      alert(`Sync failed: ${err.message}`);
    }
  };

  const mergedLots: any[] = [
    ...localLots.map((draft, idx) => ({
      id: draft.id ?? `local-${idx}`,
      lot_ref: draft.lot_ref ?? `LOCAL-${idx + 1}`,
      category_id: draft.category_id ?? 9,
      category_name: draft.category_name ?? "RAM Sticks / Memory Modules",
      collector_name: "Ramesh Yadav (Demo / Local)",
      weight_kg: draft.weight_kg ?? 0,
      condition: draft.condition ?? "fair",
      description: draft.description ?? "",
      estimated_value: draft.estimated_value ?? 0,
      ai_classification: draft.ai_classification ?? null,
      status: draft.status === "draft" ? "draft" : "available",
      created_at: new Date().toISOString(),
      __isLocal: true,
    })),
    ...lots,
  ];

  const filteredLots = mergedLots.filter((lot) => {
    const matchesStatus = statusFilter === "all" || lot.status === statusFilter;
    const displayTitle = resolveLotTitle(lot);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      String(lot.lot_ref || "").toLowerCase().includes(q) ||
      displayTitle.toLowerCase().includes(q) ||
      (lot.category_name && lot.category_name.toLowerCase().includes(q)) ||
      (lot.collector_name && lot.collector_name.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const combinedDraftsCount = offlineDrafts.length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Scrap Lots Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse, track valuations, and connect lots with verified CPCB recyclers
          </p>
        </div>
        <Link
          to="/create-lot"
          className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-md shadow-emerald-800/20 transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create New Scrap Lot</span>
        </Link>
      </div>

      {combinedDraftsCount > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-900">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold">
                You have {combinedDraftsCount} offline draft(s) preserved locally:
              </span>
              <p className="text-[11px] text-amber-800">
                Created while disconnected. Click sync to upload when online.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {offlineDrafts.map((d) => (
              <button
                key={d.id}
                onClick={() => syncOfflineDraft(d)}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sync Draft ({d.weight_kg}kg)</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center gap-3 justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by lot ID, material, collector..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Statuses ({mergedLots.length})</option>
            <option value="available">Available for Bids</option>
            <option value="draft">Local Demo Drafts</option>
            <option value="offers_received">Offers Received</option>
            <option value="accepted">Accepted / Scheduled</option>
            <option value="handed_over">Handed Over</option>
            <option value="completed">Completed &amp; Paid</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading scrap lots...</div>
      ) : filteredLots.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            No scrap lots found matching your filter
          </p>
          <Link
            to="/create-lot"
            className="inline-flex items-center gap-1 text-xs text-emerald-700 font-semibold hover:underline"
          >
            <span>Create a new scrap lot now</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLots.map((lot) => {
            const statusColors: Record<string, string> = {
              available: "bg-emerald-50 text-emerald-800 border-emerald-200",
              draft: "bg-amber-50 text-amber-800 border-amber-200",
              offers_received: "bg-blue-50 text-blue-800 border-blue-200",
              accepted: "bg-indigo-50 text-indigo-800 border-indigo-200",
              pickup_scheduled: "bg-purple-50 text-purple-800 border-purple-200",
              handed_over: "bg-amber-50 text-amber-800 border-amber-200",
              completed: "bg-green-100 text-green-900 border-green-300",
              cancelled: "bg-rose-50 text-rose-800 border-rose-200",
            };

            const { title, estimatedValue } = resolveLotDisplayValuation(lot);

            return (
              <div
                key={lot.id}
                onClick={() => {
                  if (!lot.__isLocal) navigate(`/matching?lot_id=${lot.id}`);
                }}
                className="bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-400 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {lot.lot_ref}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {lot.__isLocal && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-slate-100 text-slate-700 border-slate-200">
                          Local Demo
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${
                          statusColors[lot.status] ||
                          "bg-slate-100 text-slate-800 border-slate-200"
                        }`}
                      >
                        {String(lot.status || "available").replace("_", " ")}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      {title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Collector:{" "}
                      <strong className="text-slate-700">{lot.collector_name}</strong>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">
                        Declared Weight
                      </span>
                      <p className="text-xs font-bold text-slate-900 font-mono">
                        {lot.weight_kg} kg
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">
                        Estimated Value
                      </span>
                      <p className="text-xs font-bold text-emerald-800 font-mono">
                        ₹
                        {estimatedValue.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>
                  </div>

                  {lot.description && (
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                      {lot.description}
                    </p>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400">
                    {new Date(lot.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(lot);
                      }}
                      title="Delete Lot"
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {!lot.__isLocal && (
                      <Link
                        to={`/matching?lot_id=${lot.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs transition-colors flex items-center gap-1"
                      >
                        <span>Find Recyclers</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};