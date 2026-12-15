export interface LotValuationInput {
  category_id?: number | string;
  category_name?: string;
  description?: string | null;
  weight_kg?: number | null;
  condition?: string | null;
  estimated_value?: number | null;
  ai_classification?: string | Record<string, unknown> | null;
}

export interface ResolvedLotValuation {
  title: string;
  estimatedValue: number;
  ratePerKg: number | null;
}

const BACKEND_CATEGORY_RATES_INR: Record<number, number> = {
  1: 340, // Printed Circuit Boards (PCBs)
  2: 340, // Copper Cables
  3: 150, // Lithium-ion Batteries
  4: 140, // LCD Panels
  5: 65,  // CRT Monitors
  6: 115, // Electric Motors / Appliances
  7: 280, // Magnet-bearing Assemblies
  8: 45,  // Mixed Electronic Plastics
  9: 340, // Computer Components / RAM Sticks
  10: 190, // Other Electronic Waste
};

function parseAiClassification(
  raw: LotValuationInput["ai_classification"]
): Record<string, unknown> | null {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  if (typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function toFinitePositiveNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value.replace(/[₹,\s]/g, ""));
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return null;
}

function extractRateFromDescription(
  description?: string | null,
  ai?: Record<string, unknown> | null
): number | null {
  const aiRate = toFinitePositiveNumber(ai?.suggested_rate);
  if (aiRate !== null) return aiRate;

  const text = String(description || "");
  const match = text.match(/@\s*[₹INR\s]*([\d,]+(?:\.\d+)?)\s*\/\s*kg/i);
  if (match?.[1]) {
    return toFinitePositiveNumber(match[1]);
  }
  return null;
}

export function resolveLotTitle(lot: LotValuationInput): string {
  const ai = parseAiClassification(lot.ai_classification);
  const aiCategory = typeof ai?.category === "string" ? ai.category.trim() : "";
  const desc = lot.description || "";
  const combined = `${aiCategory} ${desc} ${lot.category_name || ""}`.toLowerCase();

  if (
    combined.includes("ram sticks") ||
    combined.includes("memory modules") ||
    /\bram\b/.test(combined)
  ) {
    return "RAM Sticks / Memory Modules";
  }

  if (aiCategory.length > 0) return aiCategory;
  if (lot.category_name && lot.category_name.trim().length > 0) {
    return lot.category_name.trim();
  }
  return "Electronic Scrap Lot";
}

export function resolveLotDisplayValuation(lot: LotValuationInput): ResolvedLotValuation {
  const title = resolveLotTitle(lot);
  const weightKg = toFinitePositiveNumber(lot.weight_kg) ?? 0;
  const backendValue = toFinitePositiveNumber(lot.estimated_value) ?? 0;

  const ai = parseAiClassification(lot.ai_classification);
  const aiEstimatedValue = toFinitePositiveNumber(ai?.estimated_value);
  const aiRate = extractRateFromDescription(lot.description, ai);

  if (aiEstimatedValue !== null) {
    return {
      title,
      estimatedValue: Number(aiEstimatedValue.toFixed(2)),
      ratePerKg: aiRate,
    };
  }

  const condition = String(lot.condition || "fair").toLowerCase();
  const factor =
    condition === "good"
      ? 1.12
      : condition === "mixed"
        ? 0.95
        : condition === "damaged"
          ? 0.85
          : 1.0;

  if (aiRate !== null && weightKg > 0) {
    return {
      title,
      estimatedValue: Number((weightKg * aiRate * factor).toFixed(2)),
      ratePerKg: aiRate,
    };
  }

  if (backendValue > 0) {
    return {
      title,
      estimatedValue: Number(backendValue.toFixed(2)),
      ratePerKg: aiRate,
    };
  }

  const numericCatId = Number(lot.category_id);
  const fallbackRate =
    title === "RAM Sticks / Memory Modules"
      ? 340
      : BACKEND_CATEGORY_RATES_INR[numericCatId] ?? null;

  if (fallbackRate !== null && weightKg > 0) {
    return {
      title,
      estimatedValue: Number((weightKg * fallbackRate * factor).toFixed(2)),
      ratePerKg: fallbackRate,
    };
  }

  return {
    title,
    estimatedValue: 0,
    ratePerKg: fallbackRate,
  };
}