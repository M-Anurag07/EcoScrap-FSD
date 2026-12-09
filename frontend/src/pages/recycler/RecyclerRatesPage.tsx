import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { MaterialCategory, RecyclerFacility } from '../../types';
import { Sliders, Save, CheckCircle2, Truck, MapPin, IndianRupee, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const RecyclerRatesPage: React.FC = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<MaterialCategory[]>([]);
  const [rates, setRates] = useState<Record<number, number>>({});
  const [pickupAvailable, setPickupAvailable] = useState<boolean>(true);
  const [serviceRadius, setServiceRadius] = useState<number>(30);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const prices = await api.getPrices();
        const cats: MaterialCategory[] = prices.map(p => ({
          id: p.category_id,
          name: p.category_name,
          subcategory: p.subcategory,
          hazard_level: p.hazard_level as any,
          base_reference_price: p.current_reference_price
        }));
        setCategories(cats);

        // Pre-fill existing rates or reference prices
        const initialRates: Record<number, number> = {};
        cats.forEach(c => {
          initialRates[c.id] = c.base_reference_price;
        });
        setRates(initialRates);
      } catch (err) {
        console.error('Failed to load rates metadata', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleRateChange = (catId: number, val: number) => {
    setRates(prev => ({ ...prev, [catId]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    try {
      const ratePayload = Object.entries(rates).map(([cId, r]) => ({
        category_id: Number(cId),
        rate_per_kg: Number(r)
      }));

      await api.updateRecyclerRates(ratePayload);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      alert(`Failed to save rates: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Title */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold mb-2">
          <Sliders className="w-3.5 h-3.5" />
          <span>Procurement Configuration</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Set Material Buying Rates & Coverage
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Published rates are fed into the Intelligent Recycler Matching Engine. Competitive rates win more collector allocations.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Logistics & Service Coverage */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Logistics & Service Parameters</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  <span>Doorstep Pickup Fleet</span>
                </span>
                <p className="text-[11px] text-slate-500">Provide vehicles for collection from collector scrap yards</p>
              </div>
              <input
                type="checkbox"
                checked={pickupAvailable}
                onChange={(e) => setPickupAvailable(e.target.checked)}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <label className="text-xs font-bold text-slate-900 flex items-center justify-between">
                <span>Service Radius (km)</span>
                <span className="font-mono text-emerald-800">{serviceRadius} km</span>
              </label>
              <input
                type="range"
                min="5"
                max="100"
                step="5"
                value={serviceRadius}
                onChange={(e) => setServiceRadius(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <p className="text-[10px] text-slate-400">Collectors outside this radius will be notified of self-delivery</p>
            </div>
          </div>
        </div>

        {/* Material Category Rates Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Per-Kilogram Material Buying Rates (INR)</h2>
              <p className="text-xs text-slate-500">Configure what your facility pays for sorted grades</p>
            </div>
            {savedSuccess && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1 animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Rates Published Successfully!</span>
              </span>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {categories.map((cat) => (
              <div key={cat.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{cat.name}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.2 rounded-full uppercase ${
                      cat.hazard_level === 'critical' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {cat.hazard_level} hazard
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Reference Benchmark: ₹{cat.base_reference_price}/kg</p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <div className="relative">
                    <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      step="5"
                      min="10"
                      value={rates[cat.id] || cat.base_reference_price}
                      onChange={(e) => handleRateChange(cat.id, parseFloat(e.target.value) || 0)}
                      className="w-32 bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 font-bold font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <span className="text-xs text-slate-500 font-medium">/ kg</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Publishing...' : 'Save & Publish Rates'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
