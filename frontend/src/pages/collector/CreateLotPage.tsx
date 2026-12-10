import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { PriceRecord } from '../../types';
import {
  classifyEwasteImage,
  getEwasteVisionModel,
  ClassificationOutcome,
  EwasteCategoryId,
} from '../../utils/ewasteClassifier';
import {
  Camera,
  Sparkles,
  Scale,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Info,
  WifiOff,
  Save,
  XCircle,
  IndianRupee,
} from 'lucide-react';

const FALLBACK_CATEGORY_RATES: Array<{ keywords: string[]; rate: number }> = [
  { keywords: ['pcb', 'printed circuit', 'circuit board', 'motherboard'], rate: 340 },
  { keywords: ['copper', 'cable', 'wire', 'harness', 'cord'], rate: 340 },
  { keywords: ['lithium', 'battery', 'batteries', 'cell'], rate: 150 },
  { keywords: ['laptop', 'notebook', 'computer', 'server', 'hard disk', 'storage'], rate: 280 },
  { keywords: ['monitor', 'screen', 'lcd', 'led', 'tv', 'television'], rate: 95 },
  {
    keywords: ['smartphone', 'mobile', 'phone', 'tablet', 'ipad', 'router', 'modem', 'wireless', 'network'],
    rate: 190,
  },
  { keywords: ['motor', 'transformer', 'appliance', 'appliances', 'fan', 'iron', 'toaster'], rate: 115 },
];

function getFallbackRate(categoryName?: string): number {
  if (!categoryName) return 160;
  const lower = categoryName.toLowerCase();
  for (const entry of FALLBACK_CATEGORY_RATES) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.rate;
    }
  }
  return 160;
}

function getRecordPrice(record?: PriceRecord, overrideRate?: number): number {
  if (overrideRate && overrideRate > 0) return overrideRate;
  if (!record) return 160;

  const r = record as unknown as Record<string, unknown>;
  const candidates = [
    r.benchmark_price,
    r.base_reference_price,
    r.reference_price,
    r.price_per_kg,
    r.rate_per_kg,
    r.ratePerKg,
    r.price_kg,
    r.base_rate_per_kg,
    r.current_price,
    r.rate,
    r.price,
  ];

  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '') {
      const num = Number(val);
      if (!Number.isNaN(num) && num > 0) {
        return num;
      }
    }
  }

  return getFallbackRate(record.category_name);
}

const DEFAULT_FALLBACK_PRICES: PriceRecord[] = [
  {
    category_id: 1,
    category_name: 'Smartphones, Tablets & Routers',
    benchmark_price: 190,
  } as unknown as PriceRecord,
  {
    category_id: 2,
    category_name: 'Laptops, Storage & IT Hardware',
    benchmark_price: 280,
  } as unknown as PriceRecord,
  {
    category_id: 3,
    category_name: 'Motherboards & Printed Circuit Boards (PCBs)',
    benchmark_price: 340,
  } as unknown as PriceRecord,
  {
    category_id: 4,
    category_name: 'Copper Cables, Wires & Adapters',
    benchmark_price: 340,
  } as unknown as PriceRecord,
  {
    category_id: 5,
    category_name: 'Lithium & E-Waste Batteries',
    benchmark_price: 150,
  } as unknown as PriceRecord,
  {
    category_id: 6,
    category_name: 'Electrical Appliances & Display Panels',
    benchmark_price: 115,
  } as unknown as PriceRecord,
];

const CATEGORY_MAP: Record<EwasteCategoryId, { matchTerms: string[]; safety: string[] }> = {
  smartphones: {
    matchTerms: [
      'smartphone',
      'mobile',
      'phone',
      'tablet',
      'ipad',
      'router',
      'modem',
      'wireless',
      'network',
      'other electronic',
    ],
    safety: [
      'Perform a factory reset and wipe personal data, SIM/SD cards, or router settings before handover.',
      'Do not puncture or bend batteries; keep away from direct heat or moisture.',
    ],
  },
  laptops: {
    matchTerms: [
      'laptop',
      'notebook',
      'computer',
      'storage',
      'hard disk',
      'monitor',
      'screen',
      'it hardware',
    ],
    safety: [
      'Wipe or remove internal storage drives before recycling.',
      'Handle LCD/CRT displays carefully to prevent glass or hazardous backlight breakage.',
    ],
  },
  cables: {
    matchTerms: ['copper', 'cable', 'wire', 'adapter', 'cord'],
    safety: [
      'NEVER burn PVC insulation openly — illegal under Indian E-Waste Rules 2022.',
      'Wear cut-resistant gloves when bundling sharp copper wire or connector ends.',
    ],
  },
  'circuit-boards': {
    matchTerms: ['motherboard', 'pcb', 'printed circuit', 'circuit', 'board'],
    safety: [
      'Wear nitrile gloves and dust masks; avoid dry grinding or open acid leaching.',
      'Keep boards dry and separated from loose metal shards to prevent short circuits.',
    ],
  },
  appliances: {
    matchTerms: ['appliance', 'appliances', 'motor', 'display', 'fan', 'iron', 'toaster'],
    safety: [
      'Discharge capacitors and drain any fluids before dismantling.',
      'Wear heavy protective gloves when lifting appliance or motor assemblies.',
    ],
  },
  batteries: {
    matchTerms: ['battery', 'batteries', 'lithium'],
    safety: [
      'CRITICAL: Tape exposed terminals with insulating tape; never crush or puncture.',
      'Store in dry, fire-retardant sand containers away from sunlight.',
    ],
  },
};

export const CreateLotPage: React.FC = () => {
  const navigate = useNavigate();
  const [prices, setPrices] = useState<PriceRecord[]>(DEFAULT_FALLBACK_PRICES);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(1);
  const [weightKg, setWeightKg] = useState<string>('10');
  const [condition, setCondition] = useState<string>('Fair (Average Scrap Condition)');
  const [description, setDescription] = useState<string>('');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [scanOutcome, setScanOutcome] = useState<ClassificationOutcome | null>(null);
  const [aiSuggestedRate, setAiSuggestedRate] = useState<number | undefined>(undefined);

  const [submitting, setSubmitting] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);

  useEffect(() => {
    getEwasteVisionModel()
      .then(() => setModelReady(true))
      .catch(() => setModelReady(false));

    api
      .getPrices()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const hasAnyPositivePrice = data.some((item) => getRecordPrice(item) > 0);
          if (hasAnyPositivePrice) {
            setPrices(data);
            setSelectedCategoryId(data[0].category_id);
          }
        }
      })
      .catch(() => {
        // Keep DEFAULT_FALLBACK_PRICES when API is sleeping or unreachable
      });
  }, []);

  const selectedCategory = prices.find((p) => p.category_id === selectedCategoryId) || prices[0];
  const baseRate = getRecordPrice(selectedCategory, aiSuggestedRate);
  const numWeight = parseFloat(weightKg) || 0;
  const estimatedValue = Math.round(baseRate * numWeight * 100) / 100;
  const spreadMin = Math.round(estimatedValue * 0.92 * 100) / 100;
  const spreadMax = Math.round(estimatedValue * 1.08 * 100) / 100;

  const isInvalidNonEwaste = scanOutcome !== null && !scanOutcome.ok;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setAiLoading(true);
    setScanOutcome(null);
    setAiSuggestedRate(undefined);

    try {
      const outcome = await classifyEwasteImage(url);
      setScanOutcome(outcome);
      setModelReady(true);

      if (outcome.ok && outcome.categoryId) {
        const mapping = CATEGORY_MAP[outcome.categoryId];
        if (mapping && prices.length > 0) {
          const matched = prices.find((p) =>
            mapping.matchTerms.some((term) => p.category_name.toLowerCase().includes(term))
          );
          if (matched) {
            setSelectedCategoryId(matched.category_id);
          }
        }

        if (outcome.ratePerKg && outcome.ratePerKg > 0) {
          setAiSuggestedRate(outcome.ratePerKg);
        }

        if (outcome.estimatedWeightKg && outcome.estimatedWeightKg > 0) {
          setWeightKg(String(outcome.estimatedWeightKg));
        }

        const priceNote = outcome.estimatedPriceInr
          ? ` Est. lot value: ₹${outcome.estimatedPriceInr} (@ ₹${outcome.ratePerKg ?? baseRate}/kg).`
          : '';

        setDescription(
          `Detected ${outcome.detectedObjectName} (${outcome.confidence}% neural confidence) via on-device MobileNet v2 vision.${priceNote}`
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to analyze image.';
      alert(`Vision analysis failed: ${msg}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numWeight <= 0) {
      alert('Please enter a valid positive weight in kg.');
      return;
    }
    if (isInvalidNonEwaste) {
      alert('Non-e-waste image detected. Please upload an electronic waste photo before saving.');
      return;
    }

    setSubmitting(true);

    const payload = {
      category_id: selectedCategory?.category_id ?? selectedCategoryId,
      weight_kg: numWeight,
      condition,
      description:
        description ||
        `${selectedCategory?.category_name} batch collected at local scrap hub.`,
      ai_classification: scanOutcome ? JSON.stringify(scanOutcome) : undefined,
    };

    if (!navigator.onLine) {
      api.saveOfflineDraft(payload);
      setOfflineSaved(true);
      setSubmitting(false);
      return;
    }

    try {
      await api.createLot(payload);
      navigate('/lots');
    } catch {
      api.saveOfflineDraft(payload);
      setOfflineSaved(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (offlineSaved) {
    return (
      <div className="p-6 max-w-xl mx-auto mt-12 bg-white rounded-3xl border p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
          <WifiOff className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold">Scrap Lot Cached Offline!</h2>
        <p className="text-xs leading-relaxed">
          Your device appears offline. EcoScrap AI saved your lot locally so zero data is lost.
        </p>
        <div className="pt-2 flex gap-3 justify-center">
          <button
            onClick={() => navigate('/lots')}
            className="px-5 py-2.5 rounded-xl bg-sky-400 text-slate-950 font-bold text-xs"
          >
            View My Lots & Drafts
          </button>
        </div>
      </div>
    );
  }

  const activeSafetyProtocols =
    (scanOutcome?.ok && scanOutcome.categoryId && CATEGORY_MAP[scanOutcome.categoryId]?.safety) || [
      'Store e-waste in a dry, covered area away from open flames or moisture.',
      'Wear protective gloves when handling sharp metal or circuit edges.',
    ];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 border border-sky-400/30 text-xs font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>On-Device Neural Vision (MobileNet v2) & Valuation Engine</span>
          <span
            className={`w-2 h-2 rounded-full ${modelReady ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`}
          />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Create New Scrap Lot</h1>
        <p className="text-xs mt-1">
          Upload a photograph of collected e-waste. Our browser-based neural network identifies electronic hardware, rejects non-e-waste objects, and calculates benchmark valuation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: AI Vision Uploader & Results */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border p-5 space-y-4">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Camera className="w-4 h-4 text-sky-400" />
              <span>1. E-Waste Photograph</span>
            </h2>

            <label className="block border-2 border-dashed border-sky-400/40 hover:border-sky-400 rounded-2xl p-6 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
              {previewUrl ? (
                <div className="space-y-3">
                  <img
                    src={previewUrl}
                    alt="Scrap preview"
                    className="max-h-48 mx-auto rounded-xl object-cover shadow-sm"
                  />
                  <p className="text-xs font-semibold text-sky-400">Replace Photo</p>
                </div>
              ) : (
                <div className="space-y-2 py-4">
                  <div className="w-12 h-12 rounded-2xl bg-sky-500/15 text-sky-400 flex items-center justify-center mx-auto">
                    <Camera className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold">Tap to snap or upload photo</p>
                  <p className="text-[11px]">
                    Supports JPG, PNG, WEBP (Motherboards, hard disks, pendrives, routers, tablets, cables)
                  </p>
                </div>
              )}
            </label>

            {aiLoading && (
              <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-400/30 flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
                <div className="text-xs">
                  <p className="font-bold text-sky-400">Running Neural Vision (MobileNet v2)...</p>
                  <p className="text-[11px]">Analyzing pixel features & scrap valuation on-device</p>
                </div>
              </div>
            )}

            {/* Non-E-Waste Rejection Card */}
            {scanOutcome && !scanOutcome.ok && (
              <div className="p-4 rounded-2xl bg-rose-950/90 border border-rose-500/60 text-rose-100 space-y-3">
                <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{scanOutcome.errorTitle || 'NON-E-WASTE IMAGE DETECTED'}</span>
                </div>

                <p className="text-xs bg-black/40 p-2.5 rounded-xl border border-rose-500/30 leading-relaxed text-rose-100">
                  {scanOutcome.errorMessage}
                </p>

                {scanOutcome.topPredictions.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-amber-300">
                      What Neural Vision Detected:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {scanOutcome.topPredictions.map((pred, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/50 border border-rose-500/30 text-rose-200"
                        >
                          {pred.label}: {pred.confidence}%
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Valid E-Waste AI Result Card */}
            {scanOutcome && scanOutcome.ok && (
              <div className="p-4 rounded-2xl bg-[#0D1E26] border border-emerald-400/40 text-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Neural Vision Result
                  </span>
                  <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full font-bold">
                    {scanOutcome.confidence}% Confidence
                  </span>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Detected Asset</p>
                  <p className="text-base font-extrabold text-white">{scanOutcome.detectedObjectName}</p>
                  <p className="text-xs text-emerald-300 capitalize">Group: {scanOutcome.categoryId}</p>
                </div>

                {/* Scrap Price & Weight Indicator */}
                <div className="grid grid-cols-2 gap-2 bg-slate-950/80 p-2.5 rounded-xl border border-emerald-400/25">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 block">Est. Weight</span>
                    <span className="text-xs font-mono font-bold text-sky-300">
                      {scanOutcome.estimatedWeightKg ?? numWeight} kg
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 flex items-center gap-0.5">
                      <IndianRupee className="w-2.5 h-2.5 text-emerald-400" />
                      Price Indicator
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      ₹{scanOutcome.ratePerKg ?? baseRate}/kg (≈₹
                      {scanOutcome.estimatedPriceInr ??
                        Math.round(
                          (scanOutcome.ratePerKg ?? baseRate) *
                            (scanOutcome.estimatedWeightKg ?? numWeight)
                        )}
                      )
                    </span>
                  </div>
                </div>

                {scanOutcome.topPredictions.length > 0 && (
                  <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-700 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-sky-400">Top Classifications</p>
                    {scanOutcome.topPredictions.slice(0, 3).map((p, i) => (
                      <div key={i} className="flex justify-between text-[11px] text-slate-300">
                        <span>
                          {i + 1}. {p.label}
                        </span>
                        <span className="font-mono text-emerald-300">{p.confidence}%</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold text-amber-400 uppercase flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Handling Safety Protocols
                  </p>
                  <ul className="space-y-1">
                    {activeSafetyProtocols.map((p, i) => (
                      <li key={i} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                        <span className="text-amber-400 font-bold">•</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Lot Details & Dynamic Pricing Engine */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border p-6 space-y-5">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Scale className="w-4 h-4 text-sky-400" />
              <span>2. Lot Specifications & Valuation</span>
            </h2>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold">Material Category</label>
                <span className="text-[11px] text-sky-400 font-medium">
                  * You can override or correct AI classification
                </span>
              </div>
              <select
                value={selectedCategory?.category_id ?? selectedCategoryId}
                onChange={(e) => {
                  setAiSuggestedRate(undefined);
                  setSelectedCategoryId(Number(e.target.value));
                }}
                className="w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                {prices.map((p) => (
                  <option key={p.category_id} value={p.category_id}>
                    {p.category_name} (Base Ref: ₹{getRecordPrice(p)}/kg)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  Approximate Weight (kg)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    required
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-xl pl-3.5 pr-10 py-2.5 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold">
                    kg
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">Physical Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  <option value="Good (Clean, Sorted, Intact)">Good (Clean, Sorted, Intact)</option>
                  <option value="Fair (Average Scrap Condition)">Fair (Average Scrap Condition)</option>
                  <option value="Mixed / Unsorted Batch">Mixed / Unsorted Batch</option>
                  <option value="Damaged / Dismantled">Damaged / Dismantled</option>
                </select>
              </div>
            </div>

            {/* Live Pricing Benchmark Box */}
            <div className="p-5 rounded-2xl bg-[#0D1E26] border border-sky-400/35 text-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider">
                    Fair Market Valuation Estimate
                  </span>
                  <p className="text-3xl font-extrabold text-white mt-0.5 font-mono">
                    ₹{estimatedValue.toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">Indicative Spread</span>
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    ₹{spreadMin.toLocaleString()} – ₹{spreadMax.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="text-xs bg-slate-950/70 p-3 rounded-xl border border-slate-700 leading-relaxed text-slate-200">
                Estimated Value of ₹{estimatedValue.toLocaleString()} calculated using current reference rate of ₹{baseRate}/kg for {selectedCategory?.category_name} across {numWeight} kg.
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <Info className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                <span>
                  Formula: Weight ({numWeight} kg) × Reference Index (₹{baseRate}/kg). Final binding offer is confirmed by recycler quotation.
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                Material Description & Batch Notes
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe source, purity, or sorting notes..."
                className="w-full rounded-xl p-3 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={submitting || isInvalidNonEwaste}
                className="flex-1 py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Saving Scrap Lot...'
                    : isInvalidNonEwaste
                      ? 'Upload Valid E-Waste Photo to Continue'
                      : 'Save Lot & Find Verified Recyclers'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={isInvalidNonEwaste}
                onClick={() => {
                  api.saveOfflineDraft({
                    category_id: selectedCategory?.category_id ?? selectedCategoryId,
                    weight_kg: numWeight,
                    condition,
                    description,
                  });
                  setOfflineSaved(true);
                }}
                className="py-3 px-4 rounded-xl border border-slate-600 hover:bg-slate-800 disabled:opacity-45 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft Locally</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};