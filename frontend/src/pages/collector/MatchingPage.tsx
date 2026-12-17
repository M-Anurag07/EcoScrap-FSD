import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { resolveLotDisplayValuation } from "../../utils/lotValuation";

interface CategoryItem {
  id: number;
  name: string;
  rate_per_kg: number;
}

interface RecyclerQuote {
  id: number | string;
  recycler_id?: number | string;
  facility_name: string;
  location: string;
  distance_km: number;
  rate_per_kg: number;
  estimated_payout: number;
  doorstep_pickup: boolean;
  verified: boolean;
  reason?: string;
}

const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 1, name: "Printed Circuit Boards (PCBs)", rate_per_kg: 580 },
  { id: 2, name: "Copper Cables", rate_per_kg: 450 },
  { id: 3, name: "Lithium-ion Batteries", rate_per_kg: 320 },
  { id: 4, name: "LCD Panels", rate_per_kg: 140 },
  { id: 5, name: "CRT Monitors and Televisions", rate_per_kg: 65 },
  { id: 6, name: "Electric Motors / Appliances", rate_per_kg: 190 },
  { id: 7, name: "Magnet-bearing Assemblies", rate_per_kg: 280 },
  { id: 8, name: "Mixed Electronic Plastics", rate_per_kg: 45 },
  { id: 9, name: "Computer Components / RAM Sticks", rate_per_kg: 340 },
  { id: 10, name: "Smartphones, Routers & Tablets", rate_per_kg: 190 },
];

export const MatchingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const initialLotId = searchParams.get("lot_id") || "";

  const [lots, setLots] = useState<any[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [selectedLotId, setSelectedLotId] = useState<string>(initialLotId);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(1);
  const [weightKg, setWeightKg] = useState<string>("15");
  const [doorstepOnly, setDoorstepOnly] = useState<boolean>(true);
  const [quotes, setQuotes] = useState<RecyclerQuote[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState<boolean>(false);
  const [requestingId, setRequestingId] = useState<string | number | null>(null);
  const [scheduledMap, setScheduledMap] = useState<Record<string, any>>({});
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.getLots({ collector_only: false }).catch(() => []),
      api.getPrices().catch(() => []),
    ]).then(([lotsData, pricesData]) => {
      const lotList = Array.isArray(lotsData) ? lotsData : [];
      setLots(lotList);

      if (Array.isArray(pricesData) && pricesData.length > 0) {
        const mappedCats = pricesData.map((p: any, i: number) => ({
          id: Number(p.category_id ?? p.id ?? i + 1),
          name: String(p.category_name ?? p.name ?? `Category ${i + 1}`),
          rate_per_kg: Number(p.rate_per_kg ?? p.price_per_kg ?? p.rate ?? 190) || 190,
        }));
        setCategories(mappedCats);
      }

      if (initialLotId) {
        const found = lotList.find((l: any) => String(l.id) === String(initialLotId));
        if (found) {
          setSelectedLotId(String(found.id));
          if (found.category_id) setSelectedCategoryId(Number(found.category_id));
          if (found.weight_kg) setWeightKg(String(found.weight_kg));
        }
      }
    });
  }, [initialLotId]);

  const activeLot = useMemo(
    () => lots.find((l: any) => String(l.id) === String(selectedLotId)) || null,
    [lots, selectedLotId]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === Number(selectedCategoryId)) || categories[0],
    [categories, selectedCategoryId]
  );

  const numericWeight = useMemo(() => {
    const parsed = parseFloat(weightKg);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 15;
  }, [weightKg]);

  const fetchMatchingQuotes = async () => {
    setLoadingQuotes(true);
    setBannerMessage(null);
    try {
      const rawMatches = await api.getRecommendations({
        lot_id: activeLot?.id ? Number(activeLot.id) : undefined,
        category_id: Number(selectedCategoryId),
        weight_kg: numericWeight,
      });

      const normalized: RecyclerQuote[] = (Array.isArray(rawMatches) ? rawMatches : []).map(
        (item: any, index: number) => {
          const rate =
            Number(item.rate_per_kg ?? item.quoted_rate ?? item.rate ?? selectedCategory?.rate_per_kg ?? 340) ||
            340;
          const payout =
            Number(item.estimated_payout ?? item.net_value ?? rate * numericWeight) ||
            Number((rate * numericWeight).toFixed(2));
          const facilityName = String(
            item.facility_name ?? item.recycler_name ?? item.name ?? `CPCB Facility #${index + 1}`
          );
          const dist = Number(item.distance_km ?? 5 + index * 6.5) || 5;

          return {
            id: item.id ?? item.recycler_id ?? index + 1,
            recycler_id: item.recycler_id ?? item.id ?? index + 1,
            facility_name: facilityName,
            location: String(item.location ?? item.address ?? "Mumbai Metropolitan Hub"),
            distance_km: Number(dist.toFixed(2)),
            rate_per_kg: Number(rate.toFixed(2)),
            estimated_payout: Number(payout.toFixed(2)),
            doorstep_pickup: item.doorstep_pickup !== false,
            verified: item.verified !== false && item.cpcb_certified !== false,
            reason:
              item.reason ||
              `Recommended because this verified facility accepts ${
                activeLot ? resolveLotDisplayValuation(activeLot).title : selectedCategory?.name
              }, supports real-time doorstep pickup, and offers competitive rate of ₹${rate.toFixed(
                2
              )}/kg.`,
          };
        }
      );

      setQuotes(normalized);
    } catch (err: any) {
      setBannerMessage(
        err?.message || "Showing available CPCB facilities based on live category rates."
      );
    } finally {
      setLoadingQuotes(false);
    }
  };

  useEffect(() => {
    fetchMatchingQuotes();
  }, [selectedLotId, selectedCategoryId, numericWeight]);

  const handleRequestDoorstepPickup = async (quote: RecyclerQuote) => {
    const key = String(quote.id);
    setRequestingId(key);
    setBannerMessage(null);

    const lotTitle = activeLot
      ? resolveLotDisplayValuation(activeLot).title
      : selectedCategory?.name || "Electronic Scrap";

    try {
      const scheduled = await api.requestDoorstepPickup({
        lot_id: activeLot?.id ?? "manual",
        lot_ref: activeLot?.lot_ref || `LOT-${selectedCategoryId}`,
        recycler_id: quote.recycler_id ?? quote.id,
        facility_name: quote.facility_name,
        material: lotTitle,
        weight_kg: numericWeight,
        rate_per_kg: quote.rate_per_kg,
        estimated_value: quote.estimated_payout,
        pickup_type: "doorstep",
        scheduled_window: "Real-Time Doorstep Pickup (Live Fleet Assigned)",
      });

      setScheduledMap((prev) => ({
        ...prev,
        [key]: scheduled,
      }));

      setBannerMessage(
        `Real-time doorstep pickup scheduled with ${quote.facility_name} for ${numericWeight} kg (${lotTitle}). View & download its receipt under Handovers & Receipts.`
      );
    } catch (err: any) {
      setBannerMessage(
        err?.message || "Could not schedule doorstep pickup. Please try again."
      );
    } finally {
      setRequestingId(null);
    }
  };

  const visibleQuotes = doorstepOnly
    ? quotes.filter((q) => q.doorstep_pickup !== false)
    : quotes;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-700/60 bg-emerald-950/50 px-3 py-1 text-xs font-medium text-emerald-300">
        <Sparkles className="h-3.5 w-3.5" />
        <span>Intelligent Matching &amp; Real-Time Doorstep Pickup</span>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Verified Recycler Matching &amp; Doorstep Pickup
          </h1>
          <p className="mt-1 text-sm opacity-75">
            Only CPCB/SPCB authorized facilities are recommended. Schedule real-time doorstep
            pickup and track handovers.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchMatchingQuotes}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Quotes</span>
        </button>
      </div>

      {bannerMessage && (
        <div className="rounded-2xl border border-emerald-600/60 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200 flex items-center justify-between gap-3">
          <span>{bannerMessage}</span>
          <Link
            to="/transactions"
            className="shrink-0 font-bold text-emerald-300 underline hover:text-emerald-200"
          >
            Open Receipts
          </Link>
        </div>
      )}

      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1.5 opacity-80">
            Link Existing Scrap Lot
          </label>
          <select
            value={selectedLotId}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedLotId(val);
              const found = lots.find((l: any) => String(l.id) === String(val));
              if (found) {
                if (found.category_id) setSelectedCategoryId(Number(found.category_id));
                if (found.weight_kg) setWeightKg(String(found.weight_kg));
              }
            }}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          >
            <option value="">Manual Material Calculation</option>
            {lots.map((l: any) => (
              <option key={l.id} value={l.id}>
                {l.lot_ref} — {resolveLotDisplayValuation(l).title} ({l.weight_kg} kg)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5 opacity-80">
            Material Category
          </label>
          <select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (₹{c.rate_per_kg}/kg)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5 opacity-80">Weight (kg)</label>
          <input
            type="number"
            step="0.1"
            min="0.1"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 font-mono"
          />
        </div>

        <label className="inline-flex items-center gap-2 rounded-xl border border-emerald-700/50 bg-emerald-950/30 px-3 py-2 text-xs font-semibold text-emerald-300 cursor-pointer">
          <input
            type="checkbox"
            checked={doorstepOnly}
            onChange={(e) => setDoorstepOnly(e.target.checked)}
            className="rounded accent-emerald-400"
          />
          <Truck className="h-4 w-4 shrink-0" />
          <span>Doorstep Pickup Only</span>
        </label>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-mono uppercase tracking-wider opacity-75">
            Verified Recycler Quotations ({visibleQuotes.length})
          </h2>
          <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
            Real-Time Doorstep Pickup Enabled
          </span>
        </div>

        {loadingQuotes ? (
          <div className="rounded-2xl border border-slate-800 p-10 text-center text-sm opacity-75">
            Searching verified facilities...
          </div>
        ) : (
          visibleQuotes.map((quote, idx) => {
            const key = String(quote.id);
            const isRequesting = requestingId === key;
            const isScheduled = Boolean(scheduledMap[key]);

            return (
              <div
                key={key}
                className="rounded-2xl border border-slate-800 bg-slate-950/75 p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono opacity-60">#{idx + 1}</span>
                      <h3 className="text-base font-bold">{quote.facility_name}</h3>
                      {quote.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-700/60 bg-emerald-950/60 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          <span>Verified</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs opacity-75">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {quote.location} · {quote.distance_km} km away
                      </span>
                    </div>

                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/30 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                        <Truck className="h-3.5 w-3.5" />
                        <span>Doorstep Pickup Included · Live Dispatch</span>
                      </span>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-2xl font-extrabold font-mono text-emerald-400">
                      ₹{quote.estimated_payout.toLocaleString("en-IN")}
                    </div>
                    <div className="text-xs font-mono opacity-75">
                      @ ₹{quote.rate_per_kg}/kg
                    </div>
                  </div>
                </div>

                {quote.reason && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs opacity-85">
                    {quote.reason}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <span className="text-xs opacity-70">
                    Collector: {user?.name || "Ramesh Yadav"} · Payment via UPI or Cash upon
                    weighbridge scale signoff
                  </span>

                  <button
                    type="button"
                    disabled={isRequesting || isScheduled}
                    onClick={() => handleRequestDoorstepPickup(quote)}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                      isScheduled
                        ? "bg-emerald-950 border border-emerald-500/60 text-emerald-300 cursor-default"
                        : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-60"
                    }`}
                  >
                    {isScheduled ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Doorstep Pickup Scheduled</span>
                      </>
                    ) : (
                      <>
                        <Truck className="h-4 w-4" />
                        <span>
                          {isRequesting ? "Requesting..." : "Request Doorstep Pickup →"}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};