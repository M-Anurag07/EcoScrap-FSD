export type EcoScrapCategoryId =
  | "smartphones"
  | "laptops"
  | "cables"
  | "circuit-boards"
  | "appliances"
  | "batteries";

export interface VisionClassificationResult {
  isEwaste: boolean;
  categoryId: EcoScrapCategoryId;
  detectedItem: string;
  confidence: number;
  estimatedWeightKg: number;
  ratePerKg: number;
  estimatedPriceInr: number;
  source: "gemini-backend" | "mobilenet-fallback";
  rejectionReason?: string | null;
  topPredictions?: Array<{ label: string; probability: number }>;
}

export const CATEGORY_BENCHMARK_RATES_INR: Record<EcoScrapCategoryId, number> = {
  "circuit-boards": 340,
  cables: 340,
  laptops: 280,
  smartphones: 190,
  batteries: 150,
  appliances: 115,
};

const NON_EWASTE_LABEL_REGEX =
  /\b(tiger|lion|leopard|cheetah|jaguar|panther|cat|kitten|dog|puppy|wolf|fox|bear|elephant|deer|horse|cow|bull|zebra|monkey|ape|bird|eagle|owl|parrot|snake|lizard|frog|fish|shark|whale|dolphin|insect|butterfly|bee|spider|flower|tree|forest|jungle|leaf|leaves|grass|mountain|river|ocean|sea|beach|sky|cloud|sun|moon|food|pizza|burger|fruit|apple|banana|cake|coffee|person|man|woman|child|baby|face|portrait|human|animal|wildlife|pet)\b/i;

export function resolveDisplayMaterialTitle(
  categoryId: EcoScrapCategoryId,
  detectedItem?: string,
  fallbackCategoryLabel?: string
): string {
  const normalized = (detectedItem || "").toLowerCase();
  if (
    normalized.includes("ram") ||
    normalized.includes("dimm") ||
    normalized.includes("memory module")
  ) {
    return "RAM Sticks / Memory Modules";
  }
  if (normalized.includes("hdd") || normalized.includes("hard disk")) {
    return "Hard Disk Drive (HDD) Scrap";
  }
  if (normalized.includes("router") || normalized.includes("modem")) {
    return "Wi-Fi Router / Networking Hardware";
  }
  if (normalized.includes("tablet") || normalized.includes("ipad")) {
    return "Tablet / Slate Device";
  }
  if (detectedItem && detectedItem.trim().length > 0) {
    return detectedItem.trim();
  }
  return fallbackCategoryLabel || "Printed Circuit Boards (PCBs)";
}

function getApiBaseUrl(): string {
  const rawBase =
    (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
    "https://ecoscrap-fsd.onrender.com/api";
  return rawBase.replace(/\/+\$/, "");
}

function mapLabelToCategory(label: string): {
  categoryId: EcoScrapCategoryId;
  detectedItem: string;
} {
  const lower = label.toLowerCase();
  if (lower.includes("ram") || lower.includes("memory") || lower.includes("dimm")) {
    return {
      categoryId: "circuit-boards",
      detectedItem: "RAM Sticks / Memory Modules",
    };
  }
  if (lower.includes("hard disc") || lower.includes("hard disk") || lower.includes("ssd")) {
    return {
      categoryId: "circuit-boards",
      detectedItem: "Hard Disk Drive (HDD) Scrap",
    };
  }
  if (lower.includes("board") || lower.includes("chip") || lower.includes("oscilloscope")) {
    return {
      categoryId: "circuit-boards",
      detectedItem: "Printed Circuit Boards (PCBs)",
    };
  }
  if (lower.includes("router") || lower.includes("modem") || lower.includes("cellular")) {
    return {
      categoryId: "smartphones",
      detectedItem: "Wi-Fi Router / Mobile Hardware",
    };
  }
  if (lower.includes("laptop") || lower.includes("notebook") || lower.includes("keyboard")) {
    return {
      categoryId: "laptops",
      detectedItem: "Laptop / Computing Hardware",
    };
  }
  if (lower.includes("cable") || lower.includes("cord") || lower.includes("plug")) {
    return {
      categoryId: "cables",
      detectedItem: "Copper Cables & Harnesses",
    };
  }
  if (lower.includes("battery")) {
    return {
      categoryId: "batteries",
      detectedItem: "Battery Pack Scrap",
    };
  }
  return {
    categoryId: "appliances",
    detectedItem: "Electronic Appliance Scrap",
  };
}

async function classifyOfflineFallback(file: File): Promise<VisionClassificationResult> {
  const predictions: Array<{ label: string; probability: number }> = [];

  try {
    const tf = await import("@tensorflow/tfjs");
    const mobilenet = await import("@tensorflow-models/mobilenet");
    await tf.ready();
    const model = await mobilenet.load({ version: 2, alpha: 1.0 });

    const img = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);
    try {
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to decode uploaded image."));
        img.src = objectUrl;
      });
      const rawPreds = await model.classify(img, 4);
      for (const p of rawPreds) {
        predictions.push({
          label: p.className,
          probability: Number((p.probability * 100).toFixed(1)),
        });
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    // Keep empty predictions when offline model cannot load
  }

  const combinedLabels = predictions.map((p) => p.label).join(" ");
  const topLabel = predictions[0]?.label || file.name.replace(/\.[^.]+\$/, "");
  const isNonEwaste =
    NON_EWASTE_LABEL_REGEX.test(combinedLabels) ||
    NON_EWASTE_LABEL_REGEX.test(file.name) ||
    (/screenshot|meme|cartoon|comic|text/i.test(file.name) && predictions.length === 0);

  if (isNonEwaste) {
    const cleanSubject = topLabel.split(",")[0].trim() || "Non-E-Waste Item";
    return {
      isEwaste: false,
      categoryId: "appliances",
      detectedItem: cleanSubject,
      confidence: predictions[0]?.probability ?? 88,
      estimatedWeightKg: 0,
      ratePerKg: 0,
      estimatedPriceInr: 0,
      source: "mobilenet-fallback",
      rejectionReason: `Detected "${cleanSubject}", which is not electronic scrap. Please upload an e-waste photograph.`,
      topPredictions: predictions,
    };
  }

  const mapped = mapLabelToCategory(topLabel);
  const ratePerKg = CATEGORY_BENCHMARK_RATES_INR[mapped.categoryId];

  return {
    isEwaste: true,
    categoryId: mapped.categoryId,
    detectedItem: mapped.detectedItem,
    confidence: predictions[0]?.probability ?? 65,
    estimatedWeightKg: 0.5,
    ratePerKg,
    estimatedPriceInr: Number((0.5 * ratePerKg).toFixed(2)),
    source: "mobilenet-fallback",
    rejectionReason: null,
    topPredictions: predictions,
  };
}

export async function classifyEwasteImage(file: File): Promise<VisionClassificationResult> {
  const formData = new FormData();
  formData.append("file", file);

  const endpoint = `${getApiBaseUrl()}/vision/classify`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Vision API HTTP ${response.status}: ${errorText}`);
    }

    const data = (await response.json()) as {
      is_ewaste: boolean;
      category_id: EcoScrapCategoryId;
      detected_item: string;
      confidence: number;
      estimated_weight_kg: number;
      rate_per_kg: number;
      rejection_reason?: string | null;
    };

    const categoryId = data.category_id || "circuit-boards";
    const ratePerKg =
      typeof data.rate_per_kg === "number" && data.rate_per_kg > 0
        ? data.rate_per_kg
        : CATEGORY_BENCHMARK_RATES_INR[categoryId];
    const estimatedWeightKg =
      typeof data.estimated_weight_kg === "number" && data.estimated_weight_kg > 0
        ? data.estimated_weight_kg
        : 0.5;
    const detectedItem = resolveDisplayMaterialTitle(categoryId, data.detected_item);
    const isEwaste = Boolean(data.is_ewaste);

    return {
      isEwaste,
      categoryId,
      detectedItem,
      confidence: Number(data.confidence ?? 90),
      estimatedWeightKg: isEwaste ? estimatedWeightKg : 0,
      ratePerKg: isEwaste ? ratePerKg : 0,
      estimatedPriceInr: isEwaste ? Number((estimatedWeightKg * ratePerKg).toFixed(2)) : 0,
      source: "gemini-backend",
      rejectionReason: data.rejection_reason ?? null,
    };
  } catch (err) {
    console.warn("Backend multimodal vision unavailable, using offline fallback:", err);
    return classifyOfflineFallback(file);
  }
}