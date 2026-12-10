import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';

export type EwasteCategoryId =
  | 'smartphones'
  | 'laptops'
  | 'cables'
  | 'circuit-boards'
  | 'appliances'
  | 'batteries';

export interface ClassificationOutcome {
  ok: boolean;
  categoryId?: EwasteCategoryId;
  detectedObjectName?: string;
  confidence?: number;
  estimatedWeightKg?: number;
  ratePerKg?: number;
  estimatedPriceInr?: number;
  topPredictions: Array<{ label: string; confidence: number }>;
  errorTitle?: string;
  errorMessage?: string;
}

interface BackendVisionResult {
  is_ewaste: boolean;
  category_id: EwasteCategoryId;
  detected_item: string;
  confidence: number;
  estimated_weight_kg: number;
  rate_per_kg: number;
  rejection_reason?: string | null;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://ecoscrap-fsd.onrender.com/api'
).replace(/\/$/, '');

let modelPromise: Promise<mobilenet.MobileNet> | null = null;

export async function getEwasteVisionModel(): Promise<mobilenet.MobileNet> {
  if (!modelPromise) {
    modelPromise = (async () => {
      await tf.ready();
      try {
        return await mobilenet.load({
          version: 2,
          alpha: 1.0,
          modelUrl: '/models/mobilenet/model.json',
          inputRange: [0, 1],
        });
      } catch {
        return await mobilenet.load({ version: 2, alpha: 1.0 });
      }
    })().catch((err) => {
      modelPromise = null;
      throw err;
    });
  }
  return modelPromise;
}

async function imageUrlToJpegBlob(imageSrc: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxDim = 1024;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to encode JPEG blob'));
        },
        'image/jpeg',
        0.85
      );
    };
    img.onerror = () => reject(new Error('Unable to decode image'));
    img.src = imageSrc;
  });
}

async function classifyViaBackendVision(imageSrc: string): Promise<ClassificationOutcome> {
  const blob = await imageUrlToJpegBlob(imageSrc);
  const formData = new FormData();
  formData.append('file', blob, 'scrap.jpg');

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(`${API_BASE_URL}/vision/classify`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Vision API HTTP ${res.status}`);
    }

    const data: BackendVisionResult = await res.json();
    const confidence = Number((data.confidence || 0).toFixed(1));

    if (!data.is_ewaste) {
      return {
        ok: false,
        topPredictions: [{ label: data.detected_item || 'Non-E-Waste', confidence }],
        errorTitle: 'Non-E-Waste Image Detected',
        errorMessage:
          data.rejection_reason ||
          `Detected "${data.detected_item}", which is not a valid electronic or electrical scrap item.`,
      };
    }

    const weight = Number(data.estimated_weight_kg) || 1.0;
    const rate = Number(data.rate_per_kg) || 190;

    return {
      ok: true,
      categoryId: data.category_id,
      detectedObjectName: data.detected_item,
      confidence,
      estimatedWeightKg: weight,
      ratePerKg: rate,
      estimatedPriceInr: Math.round(weight * rate),
      topPredictions: [{ label: data.detected_item, confidence }],
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function classifyOfflineFallback(imageSrc: string): Promise<ClassificationOutcome> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode uploaded image'));
    el.src = imageSrc;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 224;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(img, 0, 0, 224, 224);

  const model = await getEwasteVisionModel();
  const predictions = await model.classify(canvas, 4);
  const topPredictions = predictions.map((p) => ({
    label: p.className.split(',')[0].trim(),
    confidence: Number((p.probability * 100).toFixed(1)),
  }));

  const combined = predictions.map((p) => p.className.toLowerCase()).join(' ');

  if (combined.includes('web site') || combined.includes('hamster') || combined.includes('dog') || combined.includes('cat')) {
    return {
      ok: false,
      topPredictions,
      errorTitle: 'Non-E-Waste Image Detected',
      errorMessage: 'This appears to be a screenshot or non-electronic image. Please upload an actual e-waste photograph.',
    };
  }

  let categoryId: EwasteCategoryId = 'circuit-boards';
  let label = 'Electronic Scrap Batch (Offline Estimate)';
  let rate = 280;
  let weight = 1.5;

  if (combined.includes('router') || combined.includes('modem') || combined.includes('radio')) {
    categoryId = 'smartphones';
    label = 'Wi-Fi Router / Networking Device';
    rate = 190;
    weight = 0.6;
  } else if (combined.includes('ipad') || combined.includes('tablet') || combined.includes('phone')) {
    categoryId = 'smartphones';
    label = 'Tablet / Mobile Device';
    rate = 190;
    weight = 0.45;
  } else if (combined.includes('laptop') || combined.includes('disk') || combined.includes('usb') || combined.includes('keyboard')) {
    categoryId = 'laptops';
    label = 'Computer / Storage Hardware';
    rate = 280;
    weight = 1.2;
  } else if (combined.includes('cable') || combined.includes('wire') || combined.includes('switch')) {
    categoryId = 'cables';
    label = 'Cables & Wiring Scrap';
    rate = 340;
    weight = 1.0;
  }

  return {
    ok: true,
    categoryId,
    detectedObjectName: label,
    confidence: topPredictions[0]?.confidence ?? 70,
    estimatedWeightKg: weight,
    ratePerKg: rate,
    estimatedPriceInr: Math.round(weight * rate),
    topPredictions,
  };
}

export async function classifyEwasteImage(imageSrc: string): Promise<ClassificationOutcome> {
  if (navigator.onLine) {
    try {
      return await classifyViaBackendVision(imageSrc);
    } catch (err) {
      console.warn('Backend multimodal vision unavailable, using offline fallback:', err);
    }
  }
  return classifyOfflineFallback(imageSrc);
}