import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Sparkles, Trash2, Upload } from "lucide-react";
import { api } from "../../services/api";
import {
  CATEGORY_BENCHMARK_RATES_INR,
  classifyEwasteImage,
  EcoScrapCategoryId,
  resolveDisplayMaterialTitle,
  VisionClassificationResult,
} from "../../utils/ewasteClassifier";
import { useLanguage } from "../../i18n/LanguageContext";

const LOCAL_DRAFTS_KEY = "ecoscrap_local_lot_drafts";

interface CategoryRow {
  id: number;
  key: EcoScrapCategoryId;
  name: string;
  rate_per_kg: number;
}

const DEFAULT_CATEGORY_ROWS: CategoryRow[] = [
  {
    id: 1,
    key: "circuit-boards",
    name: "Printed Circuit Boards (PCBs)",
    rate_per_kg: CATEGORY_BENCHMARK_RATES_INR["circuit-boards"],
  },
  {
    id: 2,
    key: "cables",
    name: "Copper Cables",
    rate_per_kg: CATEGORY_BENCHMARK_RATES_INR.cables,
  },
  {
    id: 3,
    key: "batteries",
    name: "Lithium-ion Batteries",
    rate_per_kg: CATEGORY_BENCHMARK_RATES_INR.batteries,
  },
  {
    id: 4,
    key: "laptops",
    name: "Laptops & Computing Hardware",
    rate_per_kg: CATEGORY_BENCHMARK_RATES_INR.laptops,
  },
  {
    id: 5,
    key: "smartphones",
    name: "Smartphones, Routers & Tablets",
    rate_per_kg: CATEGORY_BENCHMARK_RATES_INR.smartphones,
  },
  {
    id: 6,
    key: "appliances",
    name: "Electronic Appliances & Motors",
    rate_per_kg: CATEGORY_BENCHMARK_RATES_INR.appliances,
  },
];

function mapCategoryIdToKey(categoryId: EcoScrapCategoryId): EcoScrapCategoryId {
  return categoryId || "circuit-boards";
}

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

  const [categories, setCategories] = useState<CategoryRow[]>(DEFAULT_CATEGORY_ROWS);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(1);
  const [weightKg, setWeightKg] = useState<string>("0");
  const [condition, setCondition] = useState<string>("fair");
  const [description, setDescription] = useState<string>("");

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [visionResult, setVisionResult] = useState<VisionClassificationResult | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    api
      .getPrices()
      .then((rows) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const mapped: CategoryRow[] = rows.map((r: any, idx: number) => {
          const fallback = DEFAULT_CATEGORY_ROWS[idx % DEFAULT_CATEGORY_ROWS.length];
          const name = String(r.category_name ?? r.name ?? fallback.name);
          const lower = name.toLowerCase();

          let key: EcoScrapCategoryId = fallback.key;
          if (/cable|wire|cord/.test(lower)) key = "cables";
          else if (/battery|lithium/.test(lower)) key = "batteries";
          else if (/laptop|notebook/.test(lower)) key = "laptops";
          else if (/phone|router|tablet|mobile/.test(lower)) key = "smartphones";
          else if (/pcb|board|circuit|ram|memory|component/.test(lower)) key = "circuit-boards";
          else if (/motor|appliance|monitor|tv|lcd|crt|plastic/.test(lower)) key = "appliances";

          const rate =
            Number(r.rate_per_kg ?? r.price_per_kg ?? r.rate ?? fallback.rate_per_kg) ||
            fallback.rate_per_kg;

          return {
            id: Number(r.category_id ?? r.id ?? idx + 1),
            key,
            name,
            rate_per_kg: rate,
          };
        });
        if (mapped.length > 0) {
          setCategories(mapped);
        }
      })
      .catch(() => {
        // Keep default benchmark rates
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

  const ratePerKg = selectedCategory?.rate_per_kg ?? 0;
  const conditionMultiplier = getConditionMultiplier(condition);

  const estimatedValue = useMemo(() => {
    if (!previewUrl || visionResult?.isEwaste === false) return 0;
    if (numericWeight <= 0 || ratePerKg <= 0) return 0;
    return Number((numericWeight * ratePerKg * conditionMultiplier).toFixed(2));
  }, [previewUrl, visionResult, numericWeight, ratePerKg, conditionMultiplier]);

  const spreadLow = Number((estimatedValue * 0.92).toFixed(2));
  const spreadHigh = Number((estimatedValue * 1.08).toFixed(2));

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setAnalyzing(true);
    setVisionResult(null);

    try {
      const result = await classifyEwasteImage(file);
      setVisionResult(result);

      if (!result.isEwaste) {
        setWeightKg("0");
        setDescription(
          result.rejectionReason ||
            `Rejected non-e-waste image: ${result.detectedItem}.`
        );
        return;
      }

      const targetKey = mapCategoryIdToKey(result.categoryId);
      const matchedCat =
        categories.find((c) => c.key === targetKey) || categories[0];

      setSelectedCategoryId(matchedCat.id);
      setWeightKg(String(result.estimatedWeightKg));

      const displayTitle = resolveDisplayMaterialTitle(
        result.categoryId,
        result.detectedItem,
        matchedCat.name
      );
      const calcVal = Number(
        (result.estimatedWeightKg * matchedCat.rate_per_kg * conditionMultiplier).toFixed(2)
      );

      setDescription(
        `Detected ${displayTitle} (${result.confidence}% confidence) via ${result.source}. Est. weight: ${result.estimatedWeightKg} kg · Est. value: ₹${calcVal.toLocaleString("en-IN")} (@ ₹${matchedCat.rate_per_kg}/kg).`
      );
    } catch (err) {
      console.error("Failed to classify image:", err);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRemovePhoto = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setVisionResult(null);
    setWeightKg("0");
    setDescription("");
  };

  const resolvedTitle = resolveDisplayMaterialTitle(
    mapCategoryIdToKey(visionResult?.categoryId || selectedCategory?.key || "circuit-boards"),
    visionResult?.detectedItem,
    selectedCategory?.name
  );

  const buildLotPayload = () => ({
    category_id: Number(selectedCategoryId),
    weight_kg: numericWeight,
    condition,
    description:
      description ||
      `Detected ${resolvedTitle}. Weight: ${numericWeight} kg · Est. value: ₹${estimatedValue}.`,
    estimated_value: estimatedValue,
    ai_classification: JSON.stringify({
      is_ewaste: true,
      confidence: visionResult ? Number((visionResult.confidence / 100).toFixed(3)) : 0.85,
      category: resolvedTitle,
      estimated_weight_kg: numericWeight,
      suggested_rate: ratePerKg,
      estimated_value: estimatedValue,
    }),
  });

  const handleSaveDraftLocally = () => {
    if (!previewUrl) {
      alert("Please upload an e-waste photograph first.");
      return;
    }
    if (visionResult && !visionResult.isEwaste) {
      alert(
        visionResult.rejectionReason ||
          "Non-e-waste images cannot be saved as scrap lots."
      );
      return;
    }
    if (numericWeight <= 0) {
      alert("Please enter or detect a weight greater than 0 kg.");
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
        category_name: selectedCategory?.name || resolvedTitle,
        weight_kg: numericWeight,
        condition,
        description,
        estimated_value: estimatedValue,
        ai_classification: JSON.stringify({
          is_ewaste: true,
          confidence: visionResult ? Number((visionResult.confidence / 100).toFixed(3)) : 0.85,
          category: resolvedTitle,
          estimated_weight_kg: numericWeight,
          suggested_rate: ratePerKg,
          estimated_value: estimatedValue,
        }),
        status: "draft",
        created_at: new Date().toISOString(),
      };

      list.unshift(draft);
      localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(list));
      alert(`Saved draft locally (₹${estimatedValue.toLocaleString("en-IN")}).`);
      navigate("/lots");
    } catch (err: any) {
      alert(`Failed to save draft: ${err.message}`);
    }
  };

  const handleSubmitLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewUrl) {
      alert("Please upload an e-waste photograph first.");
      return;
    }
    if (visionResult && !visionResult.isEwaste) {
      alert(
        visionResult.rejectionReason ||
          "Non-e-waste images cannot be listed as scrap lots."
      );
      return;
    }
    if (numericWeight <= 0) {
      alert("Weight must be greater than 0 kg to calculate valuation and create a lot.");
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
          category_name: selectedCategory?.name || resolvedTitle,
          weight_kg: numericWeight,
          condition,
          description,
          estimated_value: estimatedValue,
          ai_classification: JSON.stringify({
            is_ewaste: true,
            confidence: visionResult ? Number((visionResult.confidence / 100).toFixed(3)) : 0.85,
            category: resolvedTitle,
            estimated_weight_kg: numericWeight,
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
      navigate(created?.id ? `/matching?lot_id=${created.id}` : "/lots");
    } catch (err: any) {
      alert(`Failed to save lot: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const isNonEWasteDetected = Boolean(previewUrl && visionResult && !visionResult.isEwaste);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Scrap Lot Creator</h1>
        <p className="text-xs opacity-70 mt-1">
          Upload a scrap image to auto-detect components, estimate weight, filter non-e-waste, and
          calculate real-time cost
        </p>
      </div>

      <form onSubmit={handleSubmitLot} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div
          className={`rounded-2xl border p-6 space-y-4 ${
            isDark ? "bg-[#111827] border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <h2 className="text-base font-bold">1. E-Waste Photograph</h2>

          <div className="rounded-xl border border-dashed border-sky-500/50 p-4 flex flex-col items-center justify-center min-h-[230px] bg-slate-950/30">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Uploaded scrap preview"
                className="max-h-56 rounded-lg object-contain"
              />
            ) : (
              <div className="text-center text-xs opacity-70 space-y-2">
                <Sparkles className="w-6 h-6 mx-auto text-emerald-400" />
                <p className="font-semibold">No photo uploaded yet — valuation is ₹0</p>
                <p>Upload a scrap photo to detect components, weight &amp; cost</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label className="px-3.5 py-2 rounded-xl border border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-800/50 inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>{previewUrl ? "Replace Photo" : "Upload Photo"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="px-3.5 py-2 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-semibold hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Photo</span>
              </button>
            )}
          </div>

          {analyzing && (
            <div className="rounded-xl border border-sky-500/40 bg-sky-950/30 p-3.5 text-xs text-sky-300 font-semibold">
              Analyzing image with AI vision...
            </div>
          )}

          {!analyzing && isNonEWasteDetected && visionResult && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-950/35 p-3.5 text-xs text-rose-300 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-rose-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Non-E-Waste Detected: {visionResult.detectedItem}</span>
              </div>
              <p className="opacity-90">
                {visionResult.rejectionReason ||
                  "Uploaded image is not electronic scrap."}
              </p>
            </div>
          )}

          {!analyzing && previewUrl && visionResult && visionResult.isEwaste && (
            <div className="rounded-xl border border-emerald-700/50 bg-emerald-950/30 p-3.5 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Detected Component: {resolvedTitle}</span>
              </div>
              <div className="opacity-80">
                Confidence: {visionResult.confidence}% · Est. Weight:{" "}
                {visionResult.estimatedWeightKg} kg · Rate: ₹{ratePerKg}/kg ({visionResult.source})
              </div>
            </div>
          )}
        </div>

        <div
          className={`rounded-2xl border p-6 space-y-4 ${
            isDark ? "bg-[#111827] border-slate-800" : "bg-white border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">2. Lot Specifications &amp; Valuation</h2>
            <span className="text-[11px] text-sky-400">
              * You can override detected category or weight
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Material Category</label>
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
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
                Estimated / Approximate Weight (kg)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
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
              {!previewUrl
                ? "Upload a scrap photo to auto-calculate weight and real-time valuation (currently ₹0)."
                : isNonEWasteDetected
                  ? "Valuation set to ₹0 because the uploaded image is not e-waste."
                  : `Estimated Value of ₹${estimatedValue.toLocaleString(
                      "en-IN",
                      { maximumFractionDigits: 2 }
                    )} at ₹${ratePerKg}/kg across ${numericWeight} kg (${condition} condition).`}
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
              placeholder="Upload a scrap image to auto-populate detected component, weight, and valuation notes..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting || isNonEWasteDetected}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Saving..." : "Save Lot & Find Verified Recyclers →"}
            </button>

            <button
              type="button"
              onClick={handleSaveDraftLocally}
              disabled={isNonEWasteDetected}
              className="px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save Draft Locally
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};