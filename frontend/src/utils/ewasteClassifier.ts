import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';

export interface ElectronicClassMatch {
  categoryId: 'smartphones' | 'laptops' | 'cables' | 'circuit-boards' | 'appliances' | 'batteries';
  deviceLabel: string;
  estimatedWeightKg: number;
}

export interface ClassificationOutcome {
  ok: boolean;
  categoryId?: ElectronicClassMatch['categoryId'];
  detectedObjectName?: string;
  confidence?: number;
  estimatedWeightKg?: number;
  topPredictions: Array<{ label: string; confidence: number }>;
  errorTitle?: string;
  errorMessage?: string;
}

interface ClassRule {
  keywords: string[];
  match: ElectronicClassMatch;
}

const ELECTRONIC_CLASS_RULES: ClassRule[] = [
  // Smartphones, Tablets & Networking / Routers
  {
    keywords: ['cellular telephone', 'cellular phone', 'cellphone', 'mobile phone', 'smartphone'],
    match: {
      categoryId: 'smartphones',
      deviceLabel: 'Smartphone / Mobile Phone',
      estimatedWeightKg: 0.25,
    },
  },
  {
    keywords: ['hand-held computer', 'hand-held microcomputer', 'tablet'],
    match: {
      categoryId: 'smartphones',
      deviceLabel: 'Handheld Device / Tablet',
      estimatedWeightKg: 0.45,
    },
  },
  {
    keywords: ['ipod', 'mp3', 'walkman'],
    match: {
      categoryId: 'smartphones',
      deviceLabel: 'Portable Media Device',
      estimatedWeightKg: 0.2,
    },
  },
  {
    keywords: [
      'modem',
      'router',
      'wireless router',
      'wi-fi',
      'wifi',
      'access point',
      'network switch',
      'antenna',
      'radio, wireless',
    ],
    match: {
      categoryId: 'smartphones',
      deviceLabel: 'Wi-Fi Router / Wireless Modem',
      estimatedWeightKg: 0.6,
    },
  },

  // Laptops & Computers
  {
    keywords: ['laptop', 'notebook computer', 'notebook,'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Laptop / Notebook Computer',
      estimatedWeightKg: 2.2,
    },
  },
  {
    keywords: ['desktop computer', 'server', 'tower'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Desktop Computer Unit',
      estimatedWeightKg: 6.5,
    },
  },
  {
    keywords: ['monitor', 'crt screen', 'screen,', 'lcd', 'led display'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Display Screen / Monitor',
      estimatedWeightKg: 4.0,
    },
  },
  {
    keywords: ['computer keyboard', 'typewriter keyboard', 'space bar', 'keyboard'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Computer Keyboard',
      estimatedWeightKg: 0.8,
    },
  },
  {
    keywords: ['computer mouse', 'mouse,'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Computer Mouse',
      estimatedWeightKg: 0.15,
    },
  },
  {
    keywords: ['hard disc', 'hard disk', 'fixed disk', 'ssd', 'motherboard'],
    match: {
      categoryId: 'laptops',
      deviceLabel: 'Storage Drive / Internal Hardware',
      estimatedWeightKg: 0.6,
    },
  },

  // Cables, Switches & Conductors
  {
    keywords: ['electric switch', 'electrical switch', 'adapter', 'charger', 'cable', 'cord', 'wire'],
    match: {
      categoryId: 'cables',
      deviceLabel: 'Cables, Adapter & Wiring',
      estimatedWeightKg: 0.8,
    },
  },
  {
    keywords: ['coil, spiral', 'copper'],
    match: {
      categoryId: 'cables',
      deviceLabel: 'Coiled Copper Wire / Harness',
      estimatedWeightKg: 1.2,
    },
  },

  // Circuit Boards & Electronics
  {
    keywords: ['oscilloscope', 'circuit', 'pcb', 'board', 'chip'],
    match: {
      categoryId: 'circuit-boards',
      deviceLabel: 'Electronic Circuit / Test Board',
      estimatedWeightKg: 1.5,
    },
  },

  // Batteries
  {
    keywords: ['battery', 'batteries', 'lithium', 'cell'],
    match: {
      categoryId: 'batteries',
      deviceLabel: 'Electronic Battery Pack',
      estimatedWeightKg: 0.5,
    },
  },

  // Appliances & Electrical Equipment
  {
    keywords: ['printer'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Desktop Printer',
      estimatedWeightKg: 5.5,
    },
  },
  {
    keywords: ['photocopier', 'scanner'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Photocopier / Scanner Unit',
      estimatedWeightKg: 12.0,
    },
  },
  {
    keywords: ['television', 'tv'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Television Set',
      estimatedWeightKg: 9.0,
    },
  },
  {
    keywords: ['home theater', 'home theatre', 'soundbar'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Home Theater System',
      estimatedWeightKg: 6.0,
    },
  },
  {
    keywords: ['loudspeaker', 'speaker unit', 'speaker system', 'speaker'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Audio Speaker / Loudspeaker',
      estimatedWeightKg: 2.5,
    },
  },
  {
    keywords: ['microphone', 'headphone', 'earphone'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Audio / Electronic Accessory',
      estimatedWeightKg: 0.4,
    },
  },
  {
    keywords: ['cassette player', 'tape player', 'cd player', 'dvd'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Audio / Media Player',
      estimatedWeightKg: 2.0,
    },
  },
  {
    keywords: ['projector'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Digital Projector',
      estimatedWeightKg: 3.0,
    },
  },
  {
    keywords: ['reflex camera', 'polaroid camera', 'camera'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Digital / Electronic Camera',
      estimatedWeightKg: 0.8,
    },
  },
  {
    keywords: ['microwave'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Microwave Oven',
      estimatedWeightKg: 11.0,
    },
  },
  {
    keywords: ['toaster'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Toaster',
      estimatedWeightKg: 1.8,
    },
  },
  {
    keywords: ['waffle iron'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Waffle Maker',
      estimatedWeightKg: 2.0,
    },
  },
  {
    keywords: ['crock pot'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Slow Cooker',
      estimatedWeightKg: 3.5,
    },
  },
  {
    keywords: ['espresso maker', 'coffee maker'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Coffee / Espresso Maker',
      estimatedWeightKg: 4.0,
    },
  },
  {
    keywords: ['hair dryer', 'hair drier', 'blow dryer', 'blow drier', 'hand blower'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Hair Dryer',
      estimatedWeightKg: 0.7,
    },
  },
  {
    keywords: ['smoothing iron', 'iron, smoothing'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Iron',
      estimatedWeightKg: 1.4,
    },
  },
  {
    keywords: ['electric fan', 'blower', 'fan'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Fan',
      estimatedWeightKg: 3.2,
    },
  },
  {
    keywords: ['space heater', 'heater'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Room Heater',
      estimatedWeightKg: 3.5,
    },
  },
  {
    keywords: ['vacuum, vacuum cleaner', 'vacuum cleaner'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Vacuum Cleaner',
      estimatedWeightKg: 4.8,
    },
  },
  {
    keywords: ['washing machine', 'automatic washer'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Washing Machine',
      estimatedWeightKg: 25.0,
    },
  },
  {
    keywords: ['dishwasher'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Dishwasher',
      estimatedWeightKg: 22.0,
    },
  },
  {
    keywords: ['refrigerator', 'icebox', 'fridge'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Refrigerator',
      estimatedWeightKg: 30.0,
    },
  },
  {
    keywords: ['sewing machine'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Sewing Machine',
      estimatedWeightKg: 6.5,
    },
  },
  {
    keywords: ['power drill', 'drill'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Power Drill',
      estimatedWeightKg: 2.1,
    },
  },
  {
    keywords: ['table lamp', 'lamp'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Table Lamp',
      estimatedWeightKg: 1.4,
    },
  },
  {
    keywords: ['torch', 'flashlight'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'LED Flashlight / Torch',
      estimatedWeightKg: 0.35,
    },
  },
  {
    keywords: ['digital clock', 'digital watch', 'smartwatch'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Digital Clock / Smartwatch',
      estimatedWeightKg: 0.3,
    },
  },
  {
    keywords: ['remote control'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Remote Control',
      estimatedWeightKg: 0.2,
    },
  },
  {
    keywords: ['joystick', 'gamepad', 'controller'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Game Controller / Joystick',
      estimatedWeightKg: 0.45,
    },
  },
  {
    keywords: ['dial telephone', 'pay-phone', 'telephone'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Landline Telephone',
      estimatedWeightKg: 1.1,
    },
  },
  {
    keywords: ['scale, weighing machine', 'weighing scale'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Digital Weighing Scale',
      estimatedWeightKg: 1.5,
    },
  },
  {
    keywords: ['spotlight'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Electric Spotlight Fixture',
      estimatedWeightKg: 1.8,
    },
  },
  {
    keywords: ['solar dish', 'solar collector', 'solar panel'],
    match: {
      categoryId: 'appliances',
      deviceLabel: 'Solar Panel / Collector',
      estimatedWeightKg: 8.0,
    },
  },
];

const NON_PCB_NATURAL_KEYWORDS = [
  'lion', 'tiger', 'leopard', 'cheetah', 'jaguar', 'cougar', 'lynx', 'bear', 'wolf', 'fox',
  'elephant', 'zebra', 'giraffe', 'horse', 'cow', 'deer', 'monkey', 'gorilla', 'chimpanzee',
  'frog', 'snake', 'lizard', 'gecko', 'chameleon', 'iguana', 'turtle', 'crocodile', 'alligator',
  'bird', 'parrot', 'macaw', 'peacock', 'cock', 'hen', 'duck', 'goose', 'owl', 'eagle',
  'dog', 'terrier', 'retriever', 'spaniel', 'hound', 'shepherd', 'poodle', 'pug', 'husky', 'cat',
  'apple', 'granny smith', 'banana', 'orange', 'lemon', 'broccoli', 'cabbage', 'cauliflower',
  'cucumber', 'pepper', 'mushroom', 'corn', 'strawberry', 'pineapple', 'pizza', 'burger',
  'daisy', 'flower', 'rapeseed', 'acorn', 'fungus', 'coral', 'reef', 'alp', 'valley', 'cliff',
  'lakeside', 'seashore', 'sandbar', 'forest', 'park bench', 'grasshopper', 'mantis', 'beetle',
  'butterfly', 'dragonfly', 'spider', 'car', 'truck', 'bus', 'tractor', 'bicycle', 'jersey', 'shirt',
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

function analyzePcbVisualSignature(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): {
  pcbScore: number;
  solderMaskRatio: number;
  edgeDensity: number;
} {
  const { data } = ctx.getImageData(0, 0, width, height);
  const totalPixels = width * height;
  let greenPcbPixels = 0;
  let bluePcbPixels = 0;
  let metallicGoldPixels = 0;
  let highContrastEdges = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      if (g > 45 && g < 190 && g > r * 1.25 && g > b * 1.15 && r < 130) {
        greenPcbPixels++;
      }

      if (b > 65 && b < 200 && b > r * 1.4 && b > g * 1.15) {
        bluePcbPixels++;
      }

      if (
        (r > 150 && g > 110 && b < 90) ||
        (Math.abs(r - g) < 12 && Math.abs(g - b) < 12 && r > 170)
      ) {
        metallicGoldPixels++;
      }

      if (x > 0 && y > 0) {
        const leftIdx = idx - 4;
        const topIdx = idx - width * 4;
        const diff =
          Math.abs(r - data[leftIdx]) +
          Math.abs(g - data[leftIdx + 1]) +
          Math.abs(r - data[topIdx]) +
          Math.abs(g - data[topIdx + 1]);
        if (diff > 110) {
          highContrastEdges++;
        }
      }
    }
  }

  const solderMaskRatio = (greenPcbPixels + bluePcbPixels) / totalPixels;
  const metallicRatio = metallicGoldPixels / totalPixels;
  const edgeDensity = highContrastEdges / totalPixels;

  let pcbScore = 0;
  if (solderMaskRatio > 0.16 && edgeDensity > 0.15 && metallicRatio > 0.03) {
    pcbScore = Math.min(0.91, 0.55 + solderMaskRatio * 0.6 + edgeDensity * 0.4);
  }

  return { pcbScore, solderMaskRatio, edgeDensity };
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
        'No recognizable object was detected in this image. Please upload a clear photo of an electronic or electrical device.',
    };
  }

  const top1 = predictions[0];
  const top1Label = formatPrimaryLabel(top1.className);
  const top1Pct = Number((top1.probability * 100).toFixed(1));

  // 1. Check top predictions for a matching electronic/electrical device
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
    const topTwoLower = predictions
      .slice(0, 2)
      .map((p) => p.className.toLowerCase())
      .join(' ');
    const stronglyNatural =
      bestElectronic.index > 0 &&
      top1.probability > 0.65 &&
      NON_PCB_NATURAL_KEYWORDS.some((kw) => topTwoLower.includes(kw));

    if (!stronglyNatural && bestElectronic.probability >= 0.05) {
      return {
        ok: true,
        categoryId: bestElectronic.match.categoryId,
        detectedObjectName: bestElectronic.match.deviceLabel,
        confidence: Number((bestElectronic.probability * 100).toFixed(1)),
        estimatedWeightKg: bestElectronic.match.estimatedWeightKg,
        topPredictions,
      };
    }
  }

  // 2. Check PCB visual signature if not an obvious natural/animal/food/vehicle subject
  const topTwoLower = predictions
    .slice(0, 2)
    .map((p) => p.className.toLowerCase())
    .join(' ');
  const looksNaturalOrNonPcb = NON_PCB_NATURAL_KEYWORDS.some((kw) => topTwoLower.includes(kw));

  if (!looksNaturalOrNonPcb && top1.probability < 0.65) {
    const pcbCheck = analyzePcbVisualSignature(ctx, size, size);
    if (pcbCheck.pcbScore >= 0.62) {
      return {
        ok: true,
        categoryId: 'circuit-boards',
        detectedObjectName: 'Printed Circuit Board (PCB)',
        confidence: Number((pcbCheck.pcbScore * 100).toFixed(1)),
        estimatedWeightKg: 1.2,
        topPredictions,
      };
    }
  }

  // 3. Reject clearly non-e-waste images
  if (top1.probability >= 0.2) {
    return {
      ok: false,
      topPredictions,
      errorTitle: 'Non-E-Waste Image Detected',
      errorMessage: `Detected "${top1Label}" (${top1Pct}% confidence), which does not appear to be an electronic or electrical scrap item. Please upload a clear photo of a smartphone, laptop, router, circuit board, cable, battery, or appliance.`,
    };
  }

  return {
    ok: false,
    topPredictions,
    errorTitle: 'Could Not Identify Electrical Device',
    errorMessage:
      'The uploaded image is too unclear or does not match a known electrical/electronic device. Please upload a sharper, well-lit photo or choose a category manually.',
  };
}