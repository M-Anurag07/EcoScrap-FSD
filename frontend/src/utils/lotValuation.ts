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
  const weightKg = typeof lot.weight_kg === "number" && lot.weight_kg > 0 ? lot.weight_kg : 0;
  const backendValue =
    typeof lot.estimated_value === "number" && Number.isFinite(lot.estimated_value)
      ? lot.estimated_value
      : 0;

  const ai = parseAiClassification(lot.ai_classification);
  const aiRate =
    ai && typeof ai.suggested_rate === "number" && ai.suggested_rate > 0
      ? ai.suggested_rate
      : null;
  const aiEstimatedValue =
    ai && typeof ai.estimated_value === "number" && ai.estimated_value > 0
      ? ai.estimated_value
      : null;

  if (aiEstimatedValue !== null) {
    return {
      title,
      estimatedValue: Number(aiEstimatedValue.toFixed(2)),
      ratePerKg: aiRate,
    };
  }

  if (aiRate !== null && weightKg > 0) {
    const condition = (lot.condition || "fair").toLowerCase();
    const factor =
      condition === "good"
        ? 1.12
        : condition === "mixed"
          ? 0.95
          : condition === "damaged"
            ? 0.85
            : 1.0;
    return {
      title,
      estimatedValue: Number((weightKg * aiRate * factor).toFixed(2)),
      ratePerKg: aiRate,
    };
  }

  return {
    title,
    estimatedValue: Number(backendValue.toFixed(2)),
    ratePerKg: aiRate,
  };
}