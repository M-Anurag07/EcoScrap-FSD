import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';

export type EwasteCategoryId =
  | 'smartphones'
  | 'laptops'
  | 'cables'
  | 'circuit-boards'
  | 'appliances'
  | 'batteries';

export interface ElectronicClassMatch {
  categoryId: EwasteCategoryId;
  deviceLabel: string;
  estimatedWeightKg: number;
  ratePerKg: number;
}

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

interface ClassRule {
  keywords: string[];
  match: ElectronicClassMatch;
}

const ELECTRONIC_CLASS_RULES: ClassRule[] = [
  // Tablets & iPads (checked before generic monitors/screens)
  {
    keywords: ['ipad', 'tablet', 'hand-held computer', 'hand-held microcomputer'],
    match: {
      categoryId: 'smartphones',
      deviceLabel: 'Tablet / iPad Device',
      estimatedWeightKg: 0.45,
      ratePerKg: 190,
    },
  },

  // Wi-Fi Routers, Modems & Networking Gear (checked before generic radio)
  {
    keywords: [
      'router',
      'wireless router',
      'modem',
      'wi-fi',
      'wifi',
      'access point',
      'network switch',
      'antenna',
      'radio, wireless',
    ],
    match: {
      categoryId: 'smartphones',
      deviceLabel: 'Wi-Fi Router / Network Modem',
      estimatedWeightKg: 0.6,
      ratePerKg: 160,
    },
  },

  // Smartphones & Portable Devices
  {
    keywords: ['cellular telephone', 'cellular phone', 'cellphone', 'mobile phone', 'smartphone', 'ipod'],
    match: {
      categoryId: 'smartphones',
      deviceLabel: 'Smartphone / Mobile Device',
      estimatedWeightKg: 0.25,
      ratePerKg: 210,
    },
  },

  // Pendrives, USB Sticks, Memory Cards, Hard Disks & SSDs
  {
    keywords: [
      'pendrive',
      'pen drive',
      'usb',
      'flash drive',
      'thumb drive',
      'hard disc',
      'hard disk',
      'fixed disk',
      'floppy disk',
      'cd-rom',
      'optical disc',
      'ssd',
      'memory stick',
    ],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Hard Disk / Pendrive / Storage Scrap',
      estimatedWeightKg: 0.35,
      ratePerKg: 260,
    },
  },

  // Motherboards, RAM, Circuit Boards & Electronic Modules
  {
    keywords: [
      'motherboard',
      'circuit board',
      'printed circuit',
      'pcb',
      'oscilloscope',
      'silicon',
      'microchip',
      'processor',
      'ram',
    ],
    match: {
      categoryId: 'circuit-boards',
      deviceLabel: 'Motherboard / PCB Scrap',
      estimatedWeightKg: 0.85,
      ratePerKg: 340,
    },
  },

  // Laptops & Desktops
  {
    keywords: ['laptop', 'notebook computer', 'notebook,'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Laptop / Notebook Scrap',
      estimatedWeightKg: 2.2,
      ratePerKg: 280,
    },
  },
  {
    keywords: ['desktop computer', 'server', 'computer tower', 'case,'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Desktop / CPU Hardware Scrap',
      estimatedWeightKg: 6.5,
      ratePerKg: 240,
    },
  },
  {
    keywords: ['monitor', 'crt screen', 'screen,', 'television', 'tv'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Display Monitor / TV Panel',
      estimatedWeightKg: 4.5,
      ratePerKg: 95,
    },
  },
  {
    keywords: ['computer keyboard', 'typewriter keyboard', 'space bar', 'computer mouse', 'mouse,', 'joystick'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Computer Peripheral (Keyboard / Mouse)',
      estimatedWeightKg: 0.5,
      ratePerKg: 130,
    },
  },

  // Cables, Wires & Adapters
  {
    keywords: ['electric switch', 'electrical switch', 'coil, spiral', 'cable', 'cord', 'wire', 'plug', 'connector'],
    match: {
      categoryId: 'cables',
      deviceLabel: 'Copper Cables / Wires / Adapters',
      estimatedWeightKg: 1.0,
      ratePerKg: 340,
    },
  },

  // Batteries
  {
    keywords: ['battery', 'batteries', 'lithium'],
    match: {
      categoryId: 'batteries',
      deviceLabel: 'Battery / Cell Scrap',
      estimatedWeightKg: 0.5,
      ratePerKg: 150,
    },
  },

  // Appliances & Electrical Equipment
  {
    keywords: [
      'printer',
      'photocopier',
      'scanner',
      'home theater',
      'home theatre',
      'loudspeaker',
      'speaker unit',
      'speaker system',
      'microphone',
      'cassette player',
      'tape player',
      'cd player',
      'projector',
      'reflex camera',
      'polaroid camera',
      'microwave',
      'toaster',
      'waffle iron',
      'crock pot',
      'espresso maker',
      'hair dryer',
      'hair drier',
      'blow dryer',
      'blow drier',
      'hand blower',
      'smoothing iron',
      'iron, smoothing',
      'electric fan',
      'blower',
      'space heater',
      'vacuum, vacuum cleaner',
      'washing machine',
      'automatic washer',
      'dishwasher',
      'refrigerator',
      'icebox',
      'sewing machine',
      'power drill',
      'table lamp',
      'torch',
      'digital clock',
      'digital watch',
      'remote control',
      'dial telephone',
      'pay-phone',
      'scale, weighing machine',
      'spotlight',
      'solar dish',
      'solar collector',
    ],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electrical Appliance / Hardware',
      estimatedWeightKg: 2.5,
      ratePerKg: 115,
    },
  },
];

const NON_EWASTE_BLOCKLIST = [
  'web site',
  'website',
  'hamster',
  'lion',
  'tiger',
  'leopard',
  'cheetah',
  'jaguar',
  'cougar',
  'lynx',
  'bear',
  'wolf',
  'fox',
  'elephant',
  'zebra',
  'giraffe',
  'horse',
  'cow',
  'deer',
  'monkey',
  'gorilla',
  'chimpanzee',
  'frog',
  'snake',
  'lizard',
  'gecko',
  'chameleon',
  'iguana',
  'turtle',
  'crocodile',
  'alligator',
  'bird',
  'parrot',
  'macaw',
  'peacock',
  'cock',
  'hen',
  'duck',
  'goose',
  'owl',
  'eagle',
  'dog',
  'terrier',
  'retriever',
  'spaniel',
  'hound',
  'shepherd',
  'poodle',
  'pug',
  'husky',
  'cat',
  'apple',
  'granny smith',
  'banana',
  'orange',
  'lemon',
  'broccoli',
  'cabbage',
  'cauliflower',
  'cucumber',
  'pepper',
  'mushroom',
  'corn',
  'strawberry',
  'pineapple',
  'pizza',
  'burger',
  'daisy',
  'flower',
  'rapeseed',
  'acorn',
  'fungus',
  'coral',
  'reef',
  'alp',
  'valley',
  'cliff',
  'lakeside',
  'seashore',
  'sandbar',
  'forest',
  'park bench',
  'grasshopper',
  'mantis',
  'beetle',
  'butterfly',
  'dragonfly',
  'spider',
  'car',
  'truck',
  'bus',
  'tractor',
  'bicycle',
  'jersey',
  'shirt',
];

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
      } catch (localErr) {
        console.warn('Local MobileNet load failed, falling back to TFHub CDN:', localErr);
        return await mobilenet.load({ version: 2, alpha: 1.0 });
      }
    })().catch((err) => {
      modelPromise = null;
      throw err;
    });
  }
  return modelPromise;
}

function matchElectronicClass(className: string): ElectronicClassMatch | null {
  const lower = className.toLowerCase();
  for (const rule of ELECTRONIC_CLASS_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return rule.match;
    }
  }
  return null;
}

function formatPrimaryLabel(className: string): string {
  const first = className.split(',')[0].trim();
  return first.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

// Detects scrap PCB / motherboard / hard-drive circuit features (solder mask + metallic traces/pins)
function analyzeScrapBoardSignature(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): {
  boardScore: number;
  solderMaskRatio: number;
  metallicRatio: number;
  edgeDensity: number;
} {
  const { data } = ctx.getImageData(0, 0, width, height);
  const totalPixels = width * height;
  let greenBoardPixels = 0;
  let blueBoardPixels = 0;
  let metallicPixels = 0;
  let highContrastEdges = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      if (g > 40 && g < 195 && g > r * 1.18 && g > b * 1.1 && r < 140) {
        greenBoardPixels++;
      }

      if (b > 55 && b < 205 && b > r * 1.25 && b > g * 1.08) {
        blueBoardPixels++;
      }

      if (
        (r > 145 && g > 105 && b < 95) ||
        (Math.abs(r - g) < 16 && Math.abs(g - b) < 16 && r > 140)
      ) {
        metallicPixels++;
      }

      if (x > 0 && y > 0) {
        const leftIdx = idx - 4;
        const topIdx = idx - width * 4;
        const diff =
          Math.abs(r - data[leftIdx]) +
          Math.abs(g - data[leftIdx + 1]) +
          Math.abs(r - data[topIdx]) +
          Math.abs(g - data[topIdx + 1]);
        if (diff > 95) {
          highContrastEdges++;
        }
      }
    }
  }

  const solderMaskRatio = (greenBoardPixels + blueBoardPixels) / totalPixels;
  const metallicRatio = metallicPixels / totalPixels;
  const edgeDensity = highContrastEdges / totalPixels;

  let boardScore = 0;
  if (solderMaskRatio > 0.1 && metallicRatio > 0.04 && edgeDensity > 0.12) {
    boardScore = Math.min(0.92, 0.52 + solderMaskRatio * 0.65 + metallicRatio * 0.5 + edgeDensity * 0.35);
  }

  return { boardScore, solderMaskRatio, metallicRatio, edgeDensity };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the uploaded image file.'));
    img.src = src;
  });
}

export async function classifyEwasteImage(imageSrc: string): Promise<ClassificationOutcome> {
  const img = await loadImageElement(imageSrc);
  const canvas = document.createElement('canvas');
  const size = 224;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);

  const model = await getEwasteVisionModel();
  const predictions = await model.classify(canvas, 5);

  const topPredictions = predictions.slice(0, 4).map((p) => ({
    label: formatPrimaryLabel(p.className),
    confidence: Number((p.probability * 100).toFixed(1)),
  }));

  if (predictions.length === 0) {
    return {
      ok: false,
      topPredictions: [],
      errorTitle: 'Unrecognized Image',
      errorMessage:
        'No recognizable object was detected in this image. Please upload a clear photo of scrap electronics, motherboards, hard disks, pendrives, routers, or cables.',
    };
  }

  const top1 = predictions[0];
  const top1Lower = top1.className.toLowerCase();
  const top1Label = formatPrimaryLabel(top1.className);
  const top1Pct = Number((top1.probability * 100).toFixed(1));

  // Reject clear phone screenshots / memes / non-e-waste subjects when dominant
  const top1IsBlocked = NON_EWASTE_BLOCKLIST.some((kw) => top1Lower.includes(kw));

  let bestElectronic: { match: ElectronicClassMatch; probability: number; index: number } | null =
    null;
  for (let i = 0; i < predictions.length; i++) {
    const matched = matchElectronicClass(predictions[i].className);
    if (matched) {
      bestElectronic = { match: matched, probability: predictions[i].probability, index: i };
      break;
    }
  }

  if (bestElectronic) {
    const isOverriddenByBlockedTop1 =
      bestElectronic.index > 0 &&
      top1IsBlocked &&
      top1.probability > 0.22 &&
      bestElectronic.probability < top1.probability;

    if (!isOverriddenByBlockedTop1 && bestElectronic.probability >= 0.06) {
      const ratePerKg = bestElectronic.match.ratePerKg;
      const estimatedWeightKg = bestElectronic.match.estimatedWeightKg;
      const estimatedPriceInr = Math.round(ratePerKg * estimatedWeightKg);

      return {
        ok: true,
        categoryId: bestElectronic.match.categoryId,
        detectedObjectName: bestElectronic.match.deviceLabel,
        confidence: Number((bestElectronic.probability * 100).toFixed(1)),
        estimatedWeightKg,
        ratePerKg,
        estimatedPriceInr,
        topPredictions,
      };
    }
  }

  // Fallback check for bare motherboard / PCB / hard-disk circuit scrap
  if (!top1IsBlocked || top1.probability < 0.35) {
    const boardCheck = analyzeScrapBoardSignature(ctx, size, size);
    if (boardCheck.boardScore >= 0.6) {
      const ratePerKg = 340;
      const estimatedWeightKg = 0.85;
      return {
        ok: true,
        categoryId: 'circuit-boards',
        detectedObjectName: 'Scrap Motherboard / Circuit Board (PCB)',
        confidence: Number((boardCheck.boardScore * 100).toFixed(1)),
        estimatedWeightKg,
        ratePerKg,
        estimatedPriceInr: Math.round(ratePerKg * estimatedWeightKg),
        topPredictions,
      };
    }
  }

  if (top1.probability >= 0.15 || top1IsBlocked) {
    return {
      ok: false,
      topPredictions,
      errorTitle: 'Non-E-Waste Image Detected',
      errorMessage: `Detected "${top1Label}" (${top1Pct}% confidence). Please upload a clear photo of actual e-waste scrap such as a motherboard, hard disk, pendrive, Wi-Fi router, tablet, cable, or appliance.`,
    };
  }

  return {
    ok: false,
    topPredictions,
    errorTitle: 'Could Not Identify E-Waste Item',
    errorMessage:
      'Could not confidently identify the electronic scrap item. Try a closer, well-lit photo of the hardware or select the category manually.',
  };
}