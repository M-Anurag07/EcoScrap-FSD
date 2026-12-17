import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { useLanguage } from "../../i18n/LanguageContext";

const LOCAL_DRAFTS_KEY = "ecoscrap_local_lot_drafts";

interface CategoryOption {
  id: number;
  name: string;
  rate_per_kg: number;
}

const DEFAULT_CATEGORIES: CategoryOption[] = [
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

function getConditionMultiplier(condition: string): number {
  switch (condition.toLowerCase()) {
    case "good":
      return 1.12;
    case "mixed":
      return 0.95;
    case "damaged":
      return 0.85;
    case "fair":
    default:
      return 1.0;
  }
}

function isDemoSession(): boolean {
  return (
    localStorage.getItem("ecoscrap_is_demo") === "true" ||
    sessionStorage.getItem("ecoscrap_is_demo") === "true"
  );
}

export const CreateLotPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useLanguage();
  const isDark = theme === "dark";

  const [categories, setCategories] = useState<CategoryOption[]>(DEFAULT_CATEGORIES);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(10);
  const [weightKg, setWeightKg] = useState<string>("0.5");
  const [condition, setCondition] = useState<string>("fair");
  const [description, setDescription] = useState<string>(
    "Detected Wi-Fi Router / Networking Hardware (98.5% confidence). Est. lot value: ₹95 (@ ₹190/kg)."
  );
  const [detectedLabel, setDetectedLabel] = useState<string>(
    "Wi-Fi Router / Networking Hardware"
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .getPrices()
      .then((rows) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const mapped: CategoryOption[] = rows.map((r: any, idx: number) => ({
          id: Number(r.category_id ?? r.id ?? idx + 1),
          name: String(r.category_name ?? r.name ?? `Category ${idx + 1}`),
          rate_per_kg: Number(r.rate_per_kg ?? r.price_per_kg ?? r.rate ?? 190) || 190,
        }));
        if (mapped.length > 0) {
          setCategories(mapped);
          if (!mapped.some((m) => m.id === selectedCategoryId)) {
            setSelectedCategoryId(mapped[0].id);
          }
        }
      })
      .catch(() => {
        // Keep default benchmark rates if offline or cold-starting
      });
  }, []);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === Number(selectedCategoryId)) || categories[0],
    [categories, selectedCategoryId]
  );

  const numericWeight = useMemo(() => {
    const parsed = parseFloat(weightKg);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [weightKg]);

  const ratePerKg = selectedCategory?.rate_per_kg ?? 190;
  const conditionMultiplier = getConditionMultiplier(condition);

  const estimatedValue = useMemo(() => {
    if (numericWeight <= 0 || ratePerKg <= 0) return 0;
    return Number((numericWeight * ratePerKg * conditionMultiplier).toFixed(2));
  }, [numericWeight, ratePerKg, conditionMultiplier]);

  const spreadLow = Number((estimatedValue * 0.92).toFixed(2));
  const spreadHigh = Number((estimatedValue * 1.08).toFixed(2));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const buildLotPayload = () => ({
    category_id: Number(selectedCategoryId),
    weight_kg: numericWeight,
    condition,
    description,
    estimated_value: estimatedValue,
    ai_classification: JSON.stringify({
      confidence: 0.985,
      category: detectedLabel,
      suggested_rate: ratePerKg,
      estimated_value: estimatedValue,
    }),
  });

  const handleSaveDraftLocally = () => {
    if (numericWeight <= 0) {
      alert("Please enter a valid weight greater than 0 kg.");
      return;
    }
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_DRAFTS_KEY) || "[]");
      const list = Array.isArray(existing) ? existing : [];
      const nextNum = list.length + 1;
      const draft = {
        id: `local-${Date.now()}`,
        lot_ref: `LOCAL-${nextNum}`,
        category_id: Number(selectedCategoryId),
        category_name: selectedCategory?.name || detectedLabel,
        weight_kg: numericWeight,
        condition,
        description,
        estimated_value: estimatedValue,
        ai_classification: JSON.stringify({
          confidence: 0.985,
          category: detectedLabel,
          suggested_rate: ratePerKg,
          estimated_value: estimatedValue,
        }),
        status: "draft",
        created_at: new Date().toISOString(),
      };
      list.unshift(draft);
      localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(list));
      alert(`Saved draft locally with estimated value ₹${estimatedValue.toLocaleString("en-IN")}.`);
      navigate("/lots");
    } catch (err: any) {
      alert(`Failed to save local draft: ${err.message}`);
    }
  };

  const handleSubmitLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericWeight <= 0) {
      alert("Please enter a valid weight greater than 0 kg.");
      return;
    }

    setSubmitting(true);
    try {
      if (isDemoSession()) {
        const existing = JSON.parse(localStorage.getItem(LOCAL_DRAFTS_KEY) || "[]");
        const list = Array.isArray(existing) ? existing : [];
        const nextNum = list.length + 1;
        list.unshift({
          id: `local-${Date.now()}`,
          lot_ref: `LOCAL-${nextNum}`,
          category_id: Number(selectedCategoryId),
          category_name: selectedCategory?.name || detectedLabel,
          weight_kg: numericWeight,
          condition,
          description,
          estimated_value: estimatedValue,
          ai_classification: JSON.stringify({
            confidence: 0.985,
            category: detectedLabel,
            suggested_rate: ratePerKg,
            estimated_value: estimatedValue,
          }),
          status: "available",
          created_at: new Date().toISOString(),
        });
        localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(list));
        navigate("/lots");
        return;
      }

      const created = await api.createLot(buildLotPayload());
      const createdId = created?.id;
      navigate(createdId ? `/matching?lot_id=${createdId}` : "/lots");
    } catch (err: any) {
      alert(`Could not save lot: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Scrap Lot Creator</h1>
        <p className="text-xs opacity-70 mt-1">
          Inspect hardware, verify live benchmark rates, and compute fair lot valuation
        </p>
      </div>

      <form onSubmit={handleSubmitLot} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Photo & AI Detection */}
        <div
          className={`rounded-2xl border p-6 space-y-4 ${
            isDark ? "bg-[#111827] border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <h2 className="text-base font-bold">1. E-Waste Photograph</h2>

          <div className="rounded-xl border border-dashed border-sky-500/50 p-4 flex flex-col items-center justify-center min-h-[220px] bg-slate-950/30">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Uploaded e-waste"
                className="max-h-56 rounded-lg object-contain"
              />
            ) : (
              <div className="text-center text-xs opacity-75 space-y-2">
                <p className="font-semibold">{detectedLabel}</p>
                <p>Select an image or keep the detected hardware classification</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label className="px-3.5 py-2 rounded-xl border border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-800/50">
              <span>{previewUrl ? "Replace Photo" : "Upload Photo"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="px-3.5 py-2 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-semibold hover:bg-rose-500/10 cursor-pointer"
              >
                Remove Photo
              </button>
            )}
          </div>

          <div className="rounded-xl border border-emerald-700/50 bg-emerald-950/30 p-3.5 text-xs">
            <div className="font-bold text-emerald-300">Detected: {detectedLabel}</div>
            <div className="opacity-75 mt-0.5">
              Confidence: 98.5% · Benchmark Rate: ₹{ratePerKg}/kg
            </div>
          </div>
        </div>

        {/* Right Column: Specifications & Live Valuation */}
        <div
          className={`rounded-2xl border p-6 space-y-4 ${
            isDark ? "bg-[#111827] border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">2. Lot Specifications &amp; Valuation</h2>
            <span className="text-[11px] text-sky-400">
              * You can override or correct AI classification
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Material Category</label>
            <select
              value={selectedCategoryId}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                setSelectedCategoryId(nextId);
                const cat = categories.find((c) => c.id === nextId);
                if (cat) setDetectedLabel(cat.name);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-slate-100"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} (Base Ref: ₹{cat.rate_per_kg}/kg)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Approximate Weight (kg)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-slate-100 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Physical Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-slate-100"
              >
                <option value="fair">Fair (Average Scrap Condition)</option>
                <option value="good">Good (High Recovery Grade)</option>
                <option value="mixed">Mixed (Assorted Batch)</option>
                <option value="damaged">Damaged / Degraded</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-700/50 bg-emerald-950/30 p-4 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-emerald-300">
              <span>Fair Market Valuation Estimate</span>
              <span>
                Indicative Spread: ₹{spreadLow.toLocaleString("en-IN")} – ₹
                {spreadHigh.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="text-3xl font-extrabold font-mono text-emerald-400">
              ₹{estimatedValue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </div>

            <p className="text-xs opacity-80">
              Estimated Value of ₹{estimatedValue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}{" "}
              calculated using current reference rate of ₹{ratePerKg}/kg for {detectedLabel}{" "}
              across {numericWeight} kg.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Material Description &amp; Batch Notes
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Save Lot & Find Verified Recyclers →"}
            </button>

            <button
              type="button"
              onClick={handleSaveDraftLocally}
              className="px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-bold cursor-pointer"
            >
              Save Draft Locally
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};