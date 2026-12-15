import React, { useMemo, useRef, useState } from "react";
import {
  CATEGORY_BENCHMARK_RATES_INR,
  classifyEwasteImage,
  EcoScrapCategoryId,
  resolveDisplayMaterialTitle,
  VisionClassificationResult,
} from "../../utils/ewasteClassifier";

type ConditionKey = "fair" | "good" | "mixed" | "damaged";

interface CategoryOption {
  id: EcoScrapCategoryId;
  backendCategoryId: number;
  label: string;
  baseRate: number;
}

const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    id: "circuit-boards",
    backendCategoryId: 1,
    label: "Printed Circuit Boards (PCBs)",
    baseRate: 340,
  },
  {
    id: "cables",
    backendCategoryId: 2,
    label: "Copper Cables & Harnesses",
    baseRate: 340,
  },
  {
    id: "laptops",
    backendCategoryId: 9,
    label: "Computer Components & Laptops",
    baseRate: 280,
  },
  {
    id: "smartphones",
    backendCategoryId: 10,
    label: "Smartphones, Routers & Tablets",
    baseRate: 190,
  },
  {
    id: "batteries",
    backendCategoryId: 3,
    label: "Lithium-ion Batteries",
    baseRate: 150,
  },
  {
    id: "appliances",
    backendCategoryId: 6,
    label: "Small Appliances & Electric Motors",
    baseRate: 115,
  },
];

const CONDITION_MULTIPLIERS: Record<ConditionKey, { label: string; factor: number }> = {
  fair: { label: "Fair (Average Scrap Condition)", factor: 1.0 },
  good: { label: "Good (Sorted / Clean Hardware)", factor: 1.12 },
  mixed: { label: "Mixed (Unsorted Batch)", factor: 0.95 },
  damaged: { label: "Damaged / Broken Housing", factor: 0.85 },
};

function getApiBaseUrl(): string {
  const rawBase =
    (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
    "https://ecoscrap-fsd.onrender.com/api";
  return rawBase.replace(/\/+$/, "");
}

function getStoredAuthToken(): string {
  const directKeys = ["token", "access_token", "ecoscrap_token", "auth_token"];
  for (const key of directKeys) {
    const value = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (value && value !== "null" && value !== "undefined") {
      return value.replace(/^Bearer\s+/i, "").trim();
    }
  }

  const jsonKeys = ["user", "ecoscrap_user", "auth", "session"];
  for (const key of jsonKeys) {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const nested = parsed.token ?? parsed.access_token ?? parsed.accessToken;
      if (typeof nested === "string" && nested.trim().length > 0) {
        return nested.replace(/^Bearer\s+/i, "").trim();
      }
    } catch {
      // Ignore non-JSON storage entries
    }
  }

  return "";
}

function isDemoSessionActive(): boolean {
  return (
    localStorage.getItem("ecoscrap_is_demo") === "true" ||
    sessionStorage.getItem("ecoscrap_is_demo") === "true"
  );
}

export const CreateLotPage: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [classification, setClassification] = useState<VisionClassificationResult | null>(null);

  const [categoryId, setCategoryId] = useState<EcoScrapCategoryId>("circuit-boards");
  const [detectedItemLabel, setDetectedItemLabel] = useState<string>("");
  const [weightKg, setWeightKg] = useState<number>(0);
  const [condition, setCondition] = useState<ConditionKey>("fair");
  const [ratePerKg, setRatePerKg] = useState<number>(0);
  const [notes, setNotes] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedCategoryOption = useMemo(
    () => CATEGORY_OPTIONS.find((opt) => opt.id === categoryId) ?? CATEGORY_OPTIONS[0],
    [categoryId]
  );

  const effectiveRatePerKg = useMemo(() => {
    if (!previewUrl) return 0;
    if (ratePerKg > 0) return ratePerKg;
    return CATEGORY_BENCHMARK_RATES_INR[categoryId] ?? selectedCategoryOption.baseRate;
  }, [previewUrl, ratePerKg, categoryId, selectedCategoryOption.baseRate]);

  const conditionFactor = CONDITION_MULTIPLIERS[condition].factor;

  const estimatedValueInr = useMemo(() => {
    if (!previewUrl || weightKg <= 0 || effectiveRatePerKg <= 0) return 0;
    return Number((weightKg * effectiveRatePerKg * conditionFactor).toFixed(2));
  }, [previewUrl, weightKg, effectiveRatePerKg, conditionFactor]);

  const indicativeLowInr = Number((estimatedValueInr * 0.92).toFixed(2));
  const indicativeHighInr = Number((estimatedValueInr * 1.08).toFixed(2));

  const displayMaterialTitle = useMemo(
    () =>
      resolveDisplayMaterialTitle(
        categoryId,
        detectedItemLabel || classification?.detectedItem,
        selectedCategoryOption.label
      ),
    [categoryId, detectedItemLabel, classification?.detectedItem, selectedCategoryOption.label]
  );

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    const objectUrl = URL.createObjectURL(file);

    setPreviewUrl(objectUrl);
    setStatusMessage(null);
    setErrorMessage(null);
    setIsAnalyzing(true);

    try {
      const result: VisionClassificationResult = await classifyEwasteImage(file);
      setClassification(result);
      setCategoryId(result.categoryId);
      setDetectedItemLabel(result.detectedItem);
      setRatePerKg(result.ratePerKg);

      if (result.isEwaste && result.estimatedWeightKg > 0) {
        setWeightKg(result.estimatedWeightKg);
      } else {
        setWeightKg(0);
      }

      const sourceLabel =
        result.source === "gemini-backend"
          ? "Gemini multimodal vision"
          : "on-device MobileNet v2 vision";

      if (result.isEwaste) {
        const computedEst = Number(
          (
            (result.estimatedWeightKg > 0 ? result.estimatedWeightKg : 0) *
            result.ratePerKg *
            conditionFactor
          ).toFixed(2)
        );
        setNotes((prev) =>
          prev.trim().length > 0
            ? prev
            : `Detected ${result.detectedItem} (${result.confidence}% confidence) via ${sourceLabel}. Est. lot value: ₹${computedEst} (@ ₹${result.ratePerKg}/kg).`
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to classify uploaded image."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClearPhoto = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setPreviewUrl(null);
    setClassification(null);
    setDetectedItemLabel("");
    setWeightKg(0);
    setRatePerKg(0);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleCategorySelect = (nextId: EcoScrapCategoryId) => {
    setCategoryId(nextId);
    const option = CATEGORY_OPTIONS.find((opt) => opt.id === nextId);
    if (previewUrl) {
      setRatePerKg(option?.baseRate ?? CATEGORY_BENCHMARK_RATES_INR[nextId]);
    }
    if (
      detectedItemLabel &&
      !detectedItemLabel.toLowerCase().includes("ram") &&
      option
    ) {
      setDetectedItemLabel(option.label);
    }
  };

  const buildLotPayload = (isDraft: boolean) => {
    const isRam = displayMaterialTitle.toLowerCase().includes("ram");
    const backendCategoryId = isRam ? 9 : selectedCategoryOption.backendCategoryId;
    const rawConfidence = classification?.confidence ?? 90;
    const confidenceNormalized = Number(
      (rawConfidence > 1 ? rawConfidence / 100 : rawConfidence).toFixed(3)
    );

    return {
      category_id: backendCategoryId,
      description:
        notes.trim() ||
        `Detected ${displayMaterialTitle} (${rawConfidence}% confidence). Est. lot value: ₹${estimatedValueInr} (@ ₹${effectiveRatePerKg}/kg).`,
      weight_kg: Number(weightKg.toFixed(3)),
      condition,
      latitude: 19.041,
      longitude: 72.853,
      estimated_value: estimatedValueInr,
      status: isDraft ? "draft" : "available",
      ai_classification: JSON.stringify({
        confidence: confidenceNormalized,
        category: displayMaterialTitle,
        suggested_rate: effectiveRatePerKg,
        estimated_value: estimatedValueInr,
      }),
    };
  };

  const saveDraftLocally = (payload: ReturnType<typeof buildLotPayload>) => {
    const draftKey = "ecoscrap_local_lot_drafts";
    const existing = JSON.parse(localStorage.getItem(draftKey) || "[]");
    existing.unshift({
      id: `LOT-${Date.now()}`,
      lot_ref: `LOT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      category_name: displayMaterialTitle,
      ...payload,
    });
    localStorage.setItem(draftKey, JSON.stringify(existing));
  };

  const handleSubmitLot = async (isDraft: boolean) => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!isDraft && classification && !classification.isEwaste) {
      setErrorMessage(
        classification.rejectionReason ||
          "Please upload a valid e-waste photograph before publishing."
      );
      return;
    }

    if (!isDraft && (!previewUrl || weightKg <= 0)) {
      setErrorMessage("Upload an e-waste photo and enter a weight greater than 0 kg.");
      return;
    }

    const token = getStoredAuthToken();
    const payload = buildLotPayload(isDraft);

    if (!token && isDemoSessionActive()) {
      saveDraftLocally(payload);
      setStatusMessage(
        isDraft
          ? "Demo draft saved locally."
          : "Demo lot saved locally (sign in with a real account to sync to backend)."
      );
      return;
    }

    if (!token && !isDraft) {
      setErrorMessage(
        "You are not signed in with a backend account. Sign in to publish a lot to the server, or click Save Draft Locally."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${getApiBaseUrl()}/lots`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        saveDraftLocally(payload);
        setErrorMessage(
          "Session expired or unauthorized (401). Saved locally—please sign in again to sync to the backend."
        );
        return;
      }

      if (!response.ok) {
        saveDraftLocally(payload);
        setStatusMessage(
          isDraft
            ? "Draft saved locally."
            : "Lot queued locally (backend returned a non-OK status)."
        );
        return;
      }

      setStatusMessage(
        isDraft ? "Draft saved to your account." : "Scrap lot published successfully."
      );
    } catch {
      saveDraftLocally(payload);
      setStatusMessage("Saved locally while offline.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRejected = Boolean(classification && !classification.isEwaste);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create New Scrap Lot</h1>
        <p className="mt-1 text-sm opacity-80">
          Upload a photograph of collected e-waste to classify hardware, estimate weight,
          and calculate benchmark valuation.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 lg:col-span-5">
          <h2 className="text-lg font-semibold">1. E-Waste Photograph</h2>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
            }}
            className="flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-cyan-700/70 bg-slate-900/50 p-4 text-center transition hover:border-cyan-400"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={displayMaterialTitle}
                className="max-h-60 rounded-lg object-contain"
              />
            ) : (
              <div className="space-y-2">
                <p className="font-medium">Tap to snap or upload photo</p>
                <p className="text-xs opacity-70">
                  Supports JPG, PNG, WEBP (RAM sticks, motherboards, hard disks, routers,
                  tablets, cables)
                </p>
              </div>
            )}
          </div>

          {previewUrl && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-900"
              >
                Replace Photo
              </button>
              <button
                type="button"
                onClick={handleClearPhoto}
                className="rounded-lg border border-rose-800/70 px-3 py-2 text-sm text-rose-300 hover:bg-rose-950/50"
              >
                Remove Photo
              </button>
            </div>
          )}

          {isAnalyzing && (
            <div className="rounded-xl border border-cyan-800/60 bg-cyan-950/30 p-3 text-sm text-cyan-200">
              Analyzing hardware with multimodal vision...
            </div>
          )}

          {isRejected && (
            <div className="space-y-2 rounded-xl border border-rose-800/70 bg-rose-950/40 p-4 text-sm text-rose-200">
              <p className="font-semibold">Non-E-Waste Image Detected</p>
              <p>
                {classification?.rejectionReason ||
                  "This appears to be a screenshot or non-electronic image. Please upload an actual e-waste photograph."}
              </p>
            </div>
          )}

          {classification && classification.isEwaste && (
            <div className="space-y-1 rounded-xl border border-emerald-800/60 bg-emerald-950/30 p-3 text-sm text-emerald-200">
              <p className="font-semibold">Detected: {displayMaterialTitle}</p>
              <p className="text-xs opacity-90">
                Confidence: {classification.confidence}% · Benchmark Rate: ₹
                {effectiveRatePerKg}/kg
              </p>
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">2. Lot Specifications &amp; Valuation</h2>
            <span className="text-xs text-sky-400">
              * You can override or correct AI classification
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Material Category</label>
              <select
                value={categoryId}
                onChange={(e) => handleCategorySelect(e.target.value as EcoScrapCategoryId)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm"
              >
                {CATEGORY_OPTIONS.map((opt) => {
                  const isActiveRamOverride =
                    opt.id === categoryId &&
                    displayMaterialTitle.toLowerCase().includes("ram");
                  const label = isActiveRamOverride
                    ? `${displayMaterialTitle} (Base Ref: ₹${opt.baseRate}/kg)`
                    : `${opt.label} (Base Ref: ₹${opt.baseRate}/kg)`;
                  return (
                    <option key={opt.id} value={opt.id}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Approximate Weight (kg)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={weightKg}
                onChange={(e) => setWeightKg(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Physical Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ConditionKey)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm"
              >
                {(Object.keys(CONDITION_MULTIPLIERS) as ConditionKey[]).map((key) => (
                  <option key={key} value={key}>
                    {CONDITION_MULTIPLIERS[key].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-teal-800/60 bg-teal-950/25 p-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-teal-300">
              <span>Fair Market Valuation Estimate</span>
              <span>
                Indicative Spread: ₹{indicativeLowInr.toLocaleString("en-IN")} – ₹
                {indicativeHighInr.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="text-3xl font-bold text-emerald-300">
              ₹{estimatedValueInr.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </div>

            <p className="text-xs opacity-85">
              {previewUrl && weightKg > 0
                ? `Estimated Value of ₹${estimatedValueInr.toLocaleString("en-IN")} calculated using current reference rate of ₹${effectiveRatePerKg}/kg for ${displayMaterialTitle} across ${weightKg} kg.`
                : "Upload an e-waste photograph (and enter weight > 0 kg) to calculate valuation. Default value is ₹0 before upload."}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Material Description &amp; Batch Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe source, purity, or sorting notes..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm"
            />
          </div>

          {errorMessage && (
            <div className="rounded-xl border border-rose-800/70 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
              {errorMessage}
            </div>
          )}

          {statusMessage && (
            <div className="rounded-xl border border-emerald-800/70 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
              {statusMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isSubmitting || isAnalyzing || isRejected}
              onClick={() => handleSubmitLot(false)}
              className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRejected
                ? "Upload Valid E-Waste Photo to Continue"
                : isSubmitting
                  ? "Saving Lot..."
                  : "Save Lot & Find Verified Recyclers →"}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmitLot(true)}
              className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium hover:bg-slate-900 disabled:opacity-50"
            >
              Save Draft Locally
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};