import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { RecyclerMatchItem, ScrapLot, MaterialCategory } from '../../types';
import { 
  Building2, ShieldCheck, MapPin, Truck, IndianRupee, 
  ArrowRight, Sparkles, TrendingUp, CheckCircle2, ChevronRight, AlertCircle 
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';

export const MatchingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const lotIdParam = searchParams.get('lot_id');

  const [lots, setLots] = useState<ScrapLot[]>([]);
  const [categories, setCategories] = useState<MaterialCategory[]>([]);
  const [selectedLotId, setSelectedLotId] = useState<number | null>(lotIdParam ? Number(lotIdParam) : null);
  
  // Matching parameters
  const [categoryId, setCategoryId] = useState<number>(1);
  const [weightKg, setWeightKg] = useState<number>(15);

  const [matches, setMatches] = useState<RecyclerMatchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [requestingId, setRequestingId] = useState<number | null>(null);

  useEffect(() => {
    async function loadMeta() {
      try {
        const [lotsRes, pricesRes] = await Promise.all([
          api.getLots(),
          api.getPrices()
        ]);
        setLots(lotsRes);
        const cats = pricesRes.map(p => ({
          id: p.category_id,
          name: p.category_name,
          hazard_level: p.hazard_level as any,
          base_reference_price: p.current_reference_price
        }));
        setCategories(cats);

        if (lotIdParam) {
          const matchedLot = lotsRes.find(l => l.id === Number(lotIdParam));
          if (matchedLot) {
            setCategoryId(matchedLot.category_id);
            setWeightKg(matchedLot.weight_kg);
          }
        }
      } catch (err) {
        console.error('Failed to load matching metadata', err);
      }
    }
    loadMeta();
  }, [lotIdParam]);

  const runMatching = async () => {
    setLoading(true);
    try {
      const res = await api.getRecommendations({
        lot_id: selectedLotId || undefined,
        category_id: categoryId,
        weight_kg: weightKg,
        collector_latitude: 19.0760,
        collector_longitude: 72.8777
      });
      setMatches(res);
    } catch (err: any) {
      alert(`Matching failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runMatching();
  }, [selectedLotId, categoryId, weightKg]);

  const handleLotSelect = (idStr: string) => {
    if (!idStr) {
      setSelectedLotId(null);
      return;
    }
    const id = Number(idStr);
    setSelectedLotId(id);
    const chosen = lots.find(l => l.id === id);
    if (chosen) {
      setCategoryId(chosen.category_id);
      setWeightKg(chosen.weight_kg);
    }
  };

  const handleRequestPickup = async (recycler: RecyclerMatchItem) => {
    if (!selectedLotId) {
      alert('Please link an existing scrap lot or create one first before requesting pickup.');
      return;
    }
    setRequestingId(recycler.recycler_id);
    try {
      await api.submitQuotation(selectedLotId, recycler.rate_per_kg);
      alert(`Pickup request successfully submitted to ${recycler.facility_name}! Status updated to quotation accepted.`);
      navigate('/transactions');
    } catch (err: any) {
      alert(`Failed to request pickup: ${err.message}`);
    } finally {
      setRequestingId(null);
    }
  };

  // Find top offer and comparison insights (Section 6: AI Fair-Price Assistant)
  const topMatch = matches.length > 0 ? matches[0] : null;
  const secondMatch = matches.length > 1 ? matches[1] : null;
  const difference = topMatch && secondMatch 
    ? Math.round(topMatch.total_quoted_value - secondMatch.total_quoted_value) 
    : 0;

  const chartData = matches.map(m => ({
    name: m.facility_name.split(' ')[0] + ' ' + (m.facility_name.split(' ')[1] || ''),
    rate: m.rate_per_kg,
    total: m.total_quoted_value
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
          <span>Intelligent Matching Engine</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Verified Recycler Matching & Offers
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Only CPCB/State Pollution Control Board authorized facilities are recommended. Compare competitive rates and schedule pickups.
        </p>
      </div>

      {/* Lot / Parameter Selector Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Link Existing Scrap Lot
          </label>
          <select
            value={selectedLotId || ''}
            onChange={(e) => handleLotSelect(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">Manual Material Calculation</option>
            {lots.map(l => (
              <option key={l.id} value={l.id}>
                {l.lot_ref} — {l.category_name} ({l.weight_kg}kg)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Material Category
          </label>
          <select
            disabled={!!selectedLotId}
            value={categoryId}
            onChange={(e) => setCategoryId(Number(e.target.value))}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Weight (kg)
          </label>
          <input
            type="number"
            disabled={!!selectedLotId}
            value={weightKg}
            onChange={(e) => setWeightKg(parseFloat(e.target.value) || 1)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
          />
        </div>
      </div>

      {/* AI Fair-Price Assistant Summary Banner (Section 6) */}
      {topMatch && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-sky-900 text-white border border-sky-400/30 shadow-md space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 flex items-center justify-center text-sky-300">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">AI Fair-Price Assistant Insight</h2>
              <p className="text-[11px] text-sky-200">Database-backed evaluation of all verified buyer quotations</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-100 leading-relaxed font-sans">
            "<strong>{topMatch.facility_name}</strong> currently offers the highest quoted rate at <strong className="text-emerald-300 font-mono">₹{topMatch.rate_per_kg.toFixed(2)}/kg</strong>. 
            Your estimated gross lot payout is <strong className="text-emerald-300 font-mono">₹{topMatch.total_quoted_value.toLocaleString()}</strong>.
            {secondMatch ? ` This is ₹${difference.toLocaleString()} higher than the next competitor's offer.` : ''}"
          </p>
        </div>
      )}

      {/* Main Content: Recycler Cards + Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recycler Cards List */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
            <span>Verified Recycler Quotations ({matches.length})</span>
            <span className="text-[11px] font-normal text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Ranked by Net Value & Service Area
            </span>
          </h2>

          {loading ? (
            <div className="p-12 text-center text-xs text-slate-500">Searching verified facilities...</div>
          ) : matches.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No verified recyclers currently accepting this category in your radius.
            </div>
          ) : (
            matches.map((item) => (
              <div
                key={item.recycler_id}
                className={`bg-white rounded-2xl border p-5 shadow-xs transition-all ${
                  item.rank === 1 ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-400">#{item.rank}</span>
                      <h4 className="text-sm font-bold text-slate-900">{item.facility_name}</h4>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.2 rounded-full flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-700" />
                        <span>Verified</span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{item.address} • <strong>{item.distance_km} km away</strong></span>
                    </p>

                    <div className="flex items-center gap-2 pt-1 text-xs">
                      {item.pickup_available ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          <Truck className="w-3 h-3" />
                          Doorstep Pickup Included
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500">Self Drop-off Facility</span>
                      )}
                    </div>
                  </div>

                  {/* Quoted Payout */}
                  <div className="text-right shrink-0">
                    <span className="text-xs font-mono font-extrabold text-emerald-800 text-lg sm:text-xl">
                      ₹{item.total_quoted_value?.toLocaleString()}
                    </span>
                    <p className="text-[11px] text-slate-500 font-mono">
                      @ ₹{item.rate_per_kg}/kg
                    </p>
                  </div>
                </div>

                {/* Transparent Recommendation Reason */}
                <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700 leading-relaxed font-sans">
                  💡 {item.recommendation_reason}
                </div>

                {/* Request Pickup Button */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">
                    Payment via UPI or Cash upon scale signoff
                  </span>

                  <button
                    onClick={() => handleRequestPickup(item)}
                    disabled={requestingId === item.recycler_id}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <span>{requestingId === item.recycler_id ? 'Requesting...' : 'Request Doorstep Pickup'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Side: Rate Comparison Bar Chart */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Quoted Rate Comparison (₹/kg)</h3>
            <p className="text-xs text-slate-500">Visual comparison across authorized recycling facilities</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-25} textAnchor="end" />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip 
                  formatter={(val: any) => [`₹${val}/kg`, 'Buying Rate']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                />
                <Bar dataKey="rate" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#15803d' : '#86efac'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
            <p className="font-bold text-slate-800">Why are rates different?</p>
            <p className="text-[11px] leading-relaxed">
              Facilities equipped with hydrometallurgical leaching extract higher purities of precious metals, allowing them to pay collectors 10-15% above traditional open-furnace smelters.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
