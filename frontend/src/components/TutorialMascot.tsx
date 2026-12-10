import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Sparkles, ArrowRight, ArrowLeft, X, CheckCircle2 } from 'lucide-react';

interface TourStep {
  id: string;
  title: string;
  description: string;
  targetRect: DOMRect | null;
  placement: 'right' | 'top-left' | 'center';
}

export interface TutorialMascotProps {
  ready?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  demoOnly?: boolean;
}

const SECTION_DESCRIPTIONS: Record<string, { title: string; description: string }> = {
  '/dashboard': {
    title: 'Command Dashboard',
    description:
      'Your mission control center — track total scrap lots, estimated gross value, verified handovers, and live activity metrics at a glance.',
  },
  '/collector': {
    title: 'Collector Dashboard',
    description:
      'Your mission control center — track total scrap lots, estimated gross value, verified handovers, and live activity metrics at a glance.',
  },
  '/recycler': {
    title: 'Recycler Hub',
    description:
      'Review available e-waste lots, place bids, schedule pickups, and track verified recycling handovers.',
  },
  '/admin': {
    title: 'Verifier & Compliance Console',
    description:
      'Audit platform activity, verify recyclers and handovers, and monitor CPCB compliance metrics.',
  },
  '/create-lot': {
    title: 'AI Scrap Lot Creator',
    description:
      'Upload any e-waste photo here. Our on-device MobileNet v2 neural vision identifies electronic hardware, rejects non-e-waste photos, and computes fair valuation.',
  },
  '/lots': {
    title: 'My Scrap Lots',
    description:
      'Manage all your created e-waste batches, inspect offline drafts, track approval status, and monitor recycler bids.',
  },
  '/recyclers': {
    title: 'Verified Recyclers',
    description:
      'Browse CPCB-authorized recycling partners near you, compare material payout rates, and request doorstep pickups.',
  },
  '/matching': {
    title: 'Recycler Matching',
    description:
      'Match your scrap lots with compatible authorized recycling partners based on material type, weight, and location.',
  },
  '/handovers': {
    title: 'Handovers & Receipts',
    description:
      'View verified pickup schedules, digital handover codes, and downloadable compliance receipts for every completed transfer.',
  },
  '/prices': {
    title: 'Live Price Board',
    description:
      'Check real-time benchmark scrap index rates (₹/kg) across PCBs, copper cables, lithium batteries, laptops, and components.',
  },
  '/safety': {
    title: 'Safety Directives',
    description:
      'Review mandatory CPCB & E-Waste Management Rules 2022 handling protocols for lithium batteries, CRT glass, and hazardous circuits.',
  },
  '/transactions': {
    title: 'Transactions & Ledger',
    description:
      'Inspect completed settlements, digital receipts, and scrap transaction history in one place.',
  },
};

function isDemoAccountActive(): boolean {
  try {
    const explicitDemoFlag =
      localStorage.getItem('ecoscrap_is_demo') === 'true' ||
      sessionStorage.getItem('ecoscrap_is_demo') === 'true';
    if (explicitDemoFlag) return true;

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k.startsWith('ecoscrap_tour_')) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;

      const lowerRaw = raw.toLowerCase();
      if (
        k.toLowerCase().includes('demo') ||
        lowerRaw.includes('"is_demo":true') ||
        lowerRaw.includes('"isdemo":true') ||
        lowerRaw.includes('ramesh') ||
        lowerRaw.includes('ecogreen') ||
        lowerRaw.includes('demo')
      ) {
        return true;
      }
    }

    const visibleText = (document.body.innerText || '').toLowerCase();
    if (
      visibleText.includes('ramesh yadav') ||
      visibleText.includes('ecogreen') ||
      visibleText.includes('demo')
    ) {
      return true;
    }
  } catch {
    // ignore storage/DOM errors
  }
  return false;
}

function getDemoSessionKey(): string {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k.startsWith('ecoscrap_tour_')) continue;
      const raw = localStorage.getItem(k);
      if (!raw || !raw.startsWith('{')) continue;
      const parsed = JSON.parse(raw);
      const id = parsed?.email ?? parsed?.id ?? parsed?.user_id ?? parsed?.role ?? parsed?.name;
      if (id) return `demo:${String(id).trim().toLowerCase()}`;
    }
  } catch {
    // ignore JSON errors
  }
  return `demo:${window.location.pathname}`;
}

function getDescriptionForItem(
  href: string,
  labelText: string
): { title: string; description: string } {
  const cleanPath = href.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  if (SECTION_DESCRIPTIONS[cleanPath]) {
    return SECTION_DESCRIPTIONS[cleanPath];
  }
  const lower = labelText.toLowerCase();
  if (lower.includes('dashboard')) return SECTION_DESCRIPTIONS['/dashboard'];
  if (lower.includes('creator') || lower.includes('create')) return SECTION_DESCRIPTIONS['/create-lot'];
  if (lower.includes('lot')) return SECTION_DESCRIPTIONS['/lots'];
  if (lower.includes('recycler')) return SECTION_DESCRIPTIONS['/recyclers'];
  if (lower.includes('handover') || lower.includes('receipt')) return SECTION_DESCRIPTIONS['/handovers'];
  if (lower.includes('price')) return SECTION_DESCRIPTIONS['/prices'];
  if (lower.includes('safety') || lower.includes('directive')) return SECTION_DESCRIPTIONS['/safety'];

  return {
    title: labelText || 'Sidebar Section',
    description: `Explore ${labelText || 'this section'} to manage your e-waste workflow and live records.`,
  };
}

const RobotCharacter: React.FC = () => (
  <svg
    viewBox="0 0 96 112"
    className="w-20 h-24 shrink-0 drop-shadow-[0_10px_18px_rgba(16,185,129,0.45)]"
    aria-hidden="true"
  >
    <style>{`
      @keyframes botHover {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-6px); }
      }
      @keyframes botWave {
        0%, 100% { transform: rotate(0deg); }
        30% { transform: rotate(-22deg); }
        60% { transform: rotate(12deg); }
      }
      @keyframes botBlink {
        0%, 92%, 100% { transform: scaleY(1); }
        96% { transform: scaleY(0.12); }
      }
      .bot-hover {
        animation: botHover 2.2s ease-in-out infinite;
        transform-origin: center;
      }
      .bot-wave {
        animation: botWave 1.6s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: top center;
      }
      .bot-eyes {
        animation: botBlink 3.8s infinite;
        transform-box: fill-box;
        transform-origin: center;
      }
    `}</style>
    <g className="bot-hover">
      <line x1="48" y1="8" x2="48" y2="22" stroke="#34D399" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="48" cy="7" r="5" fill="#38BDF8" />

      <rect
        x="22"
        y="22"
        width="52"
        height="38"
        rx="14"
        fill="#0F2936"
        stroke="#34D399"
        strokeWidth="3"
      />
      <rect x="28" y="30" width="40" height="20" rx="9" fill="#061218" />
      <g className="bot-eyes">
        <circle cx="39" cy="40" r="4.5" fill="#34D399" />
        <circle cx="57" cy="40" r="4.5" fill="#34D399" />
      </g>

      <g className="bot-wave">
        <rect x="8" y="66" width="11" height="24" rx="5.5" fill="#1E3A4C" stroke="#34D399" strokeWidth="2" />
        <circle cx="13.5" cy="93" r="5.5" fill="#38BDF8" />
      </g>

      <rect x="77" y="68" width="11" height="22" rx="5.5" fill="#1E3A4C" stroke="#34D399" strokeWidth="2" />
      <circle cx="82.5" cy="93" r="5" fill="#34D399" />

      <rect
        x="24"
        y="63"
        width="48"
        height="34"
        rx="12"
        fill="#132E3D"
        stroke="#38BDF8"
        strokeWidth="2.5"
      />
      <circle cx="48" cy="80" r="8" fill="#10B981" fillOpacity="0.22" stroke="#34D399" strokeWidth="2" />
      <circle cx="48" cy="80" r="3.5" fill="#34D399" />

      <ellipse cx="48" cy="103" rx="16" ry="4" fill="#34D399" fillOpacity="0.45" />
    </g>
  </svg>
);

export const TutorialMascot: React.FC<TutorialMascotProps> = ({
  ready = true,
  isOpen: controlledOpen,
  onClose,
  demoOnly = true,
}) => {
  const [internalOpen, setInternalOpen] = useState<boolean>(false);
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [botPos, setBotPos] = useState<{ x: number; y: number }>({ x: 300, y: 150 });
  const rafRef = useRef<number | null>(null);
  const lastTriggeredSessionRef = useRef<string | null>(null);
  const dismissedSessionRef = useRef<string | null>(null);

  const isVisible = ready && (controlledOpen !== undefined ? controlledOpen : internalOpen);

  const buildTourSteps = useCallback(() => {
    const collected: TourStep[] = [];

    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        'aside a, aside button, [class*="sidebar"] a, [class*="sidebar"] button'
      )
    ).filter((el) => {
      const rect = el.getBoundingClientRect();
      const text = (el.innerText || '').trim().toLowerCase();
      if (!text || text.includes('sign out') || text.includes('switch account')) return false;
      return rect.width > 36 && rect.height >= 20 && rect.left < 340 && rect.top >= 64;
    });

    const seenKeys = new Set<string>();
    candidates.forEach((el, idx) => {
      const rect = el.getBoundingClientRect();
      const href = el.getAttribute('href') || '';
      const rawText = (el.innerText || '').replace(/\bAI\b/g, '').trim();
      const dedupeKey = href || rawText.toLowerCase();
      if (!dedupeKey || seenKeys.has(dedupeKey)) return;
      seenKeys.add(dedupeKey);

      const info = getDescriptionForItem(href, rawText);
      collected.push({
        id: `sidebar-${idx}-${dedupeKey}`,
        title: info.title,
        description: info.description,
        targetRect: rect,
        placement: 'right',
      });
    });

    const aiBtn =
      document.querySelector<HTMLElement>('[data-tour="ecoscrap-ai-button"]') ||
      document.querySelector<HTMLElement>('#ecoscrap-ai-fab') ||
      Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
        (b.innerText || '').includes('EcoScrap AI')
      );

    if (aiBtn) {
      const aiRect = aiBtn.getBoundingClientRect();
      if (aiRect.width > 0 && aiRect.height > 0) {
        collected.push({
          id: 'ecoscrap-ai-assistant',
          title: 'EcoScrap AI Smart Assistant',
          description:
            'Click this jumping EcoScrap AI button anytime to ask questions about e-waste rules, material pricing, battery safety, or recycling workflows in your chosen language!',
          targetRect: aiRect,
          placement: 'top-left',
        });
      }
    }

    if (collected.length === 0) {
      collected.push({
        id: 'welcome-fallback',
        title: 'Welcome to EcoScrap AI',
        description:
          'Use the left sidebar to create AI scrap lots, browse verified recyclers, check live ₹/kg prices, or ask EcoScrap AI in the bottom-right corner.',
        targetRect: null,
        placement: 'center',
      });
    }

    setSteps(collected);
  }, []);

  const evaluateDemoTour = useCallback(() => {
    if (!ready) return;

    const sidebarEl = document.querySelector('aside, [class*="sidebar"]');
    if (!sidebarEl) return;

    const demoActive = demoOnly ? isDemoAccountActive() : true;
    if (!demoActive) {
      setInternalOpen(false);
      return;
    }

    const sessionKey = getDemoSessionKey();
    if (dismissedSessionRef.current === sessionKey) return;

    if (lastTriggeredSessionRef.current !== sessionKey) {
      lastTriggeredSessionRef.current = sessionKey;
      setCurrentStep(0);
      setInternalOpen(true);
      buildTourSteps();
    }
  }, [ready, demoOnly, buildTourSteps]);

  useEffect(() => {
    const pauseForMenu = () => {
      dismissedSessionRef.current = getDemoSessionKey();
      setInternalOpen(false);
    };

    const startAfterRoleSelect = () => {
      localStorage.setItem('ecoscrap_is_demo', 'true');
      dismissedSessionRef.current = null;
      lastTriggeredSessionRef.current = null;
      setCurrentStep(0);
      setInternalOpen(true);
      buildTourSteps();
    };

    (window as unknown as { restartEcoScrapTour?: () => void }).restartEcoScrapTour = () => {
      startAfterRoleSelect();
    };

    window.addEventListener('ecoscrap:pause-tour', pauseForMenu);
    window.addEventListener('ecoscrap:start-demo-tour', startAfterRoleSelect);

    const origPushState = window.history.pushState.bind(window.history);
    const origReplaceState = window.history.replaceState.bind(window.history);

    window.history.pushState = function (...args) {
      origPushState(...args);
      window.setTimeout(evaluateDemoTour, 150);
    };
    window.history.replaceState = function (...args) {
      origReplaceState(...args);
      window.setTimeout(evaluateDemoTour, 150);
    };

    const observer = new MutationObserver(() => {
      evaluateDemoTour();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const intervalId = window.setInterval(evaluateDemoTour, 900);
    evaluateDemoTour();

    return () => {
      window.removeEventListener('ecoscrap:pause-tour', pauseForMenu);
      window.removeEventListener('ecoscrap:start-demo-tour', startAfterRoleSelect);
      window.history.pushState = origPushState;
      window.history.replaceState = origReplaceState;
      observer.disconnect();
      window.clearInterval(intervalId);
    };
  }, [evaluateDemoTour, buildTourSteps]);

  useEffect(() => {
    if (!isVisible) return;
    buildTourSteps();
    const timer = window.setTimeout(buildTourSteps, 250);
    window.addEventListener('resize', buildTourSteps);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', buildTourSteps);
    };
  }, [isVisible, buildTourSteps]);

  useEffect(() => {
    if (!isVisible || steps.length === 0) return;
    const step = steps[currentStep] || steps[0];
    const containerWidth = 420;
    const containerHeight = 230;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let targetX = Math.max(24, (vw - containerWidth) / 2);
    let targetY = Math.max(84, (vh - containerHeight) / 2);

    if (step.targetRect) {
      const r = step.targetRect;
      if (step.placement === 'top-left') {
        targetX = Math.max(24, r.left - containerWidth - 28);
        targetY = Math.max(80, r.top - containerHeight - 20);
      } else {
        targetX = Math.min(vw - containerWidth - 24, r.right + 22);
        targetY = Math.min(vh - containerHeight - 24, Math.max(76, r.top - 24));
      }
    }

    rafRef.current = window.requestAnimationFrame(() => {
      setBotPos({ x: targetX, y: targetY });
    });

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [isVisible, steps, currentStep]);

  const finishTour = () => {
    dismissedSessionRef.current = getDemoSessionKey();
    setInternalOpen(false);
    setCurrentStep(0);
    if (onClose) onClose();
  };

  if (!isVisible) return null;

  const safeSteps: TourStep[] =
    steps.length > 0
      ? steps
      : [
          {
            id: 'init',
            title: 'EcoScrap AI Guided Tour',
            description: 'Exploring your sidebar tools and AI assistant.',
            targetRect: null,
            placement: 'center',
          },
        ];

  const active = safeSteps[Math.min(currentStep, safeSteps.length - 1)];
  const isLast = currentStep >= safeSteps.length - 1;
  const rect = active.targetRect;

  return (
    <div className="fixed inset-x-0 bottom-0 top-16 z-[9995] pointer-events-none">
      <div
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-[1px] pointer-events-auto"
        onClick={finishTour}
      />

      {rect && (
        <div
          style={{
            position: 'fixed',
            left: rect.left - 6,
            top: rect.top - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            transition: 'all 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="rounded-2xl border-2 border-emerald-400 shadow-[0_0_28px_rgba(16,185,129,0.8)] bg-emerald-400/10 pointer-events-none z-[9996]"
        />
      )}

      <div
        style={{
          position: 'fixed',
          left: botPos.x,
          top: botPos.y,
          transition: 'left 0.5s cubic-bezier(0.22, 1, 0.36, 1), top 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="flex items-start gap-2 pointer-events-auto z-[9997]"
      >
        <RobotCharacter />

        <div className="w-[300px] sm:w-[325px] rounded-3xl bg-[#0B1922] border border-emerald-400/50 shadow-[0_20px_50px_rgba(0,0,0,0.7)] p-5 text-slate-100">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  Step {Math.min(currentStep + 1, safeSteps.length)} of {safeSteps.length}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-white">{active.title}</h3>
            </div>

            <button
              onClick={finishTour}
              aria-label="Close tutorial"
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs leading-relaxed text-slate-300 mb-4">{active.description}</p>

          <div className="flex items-center gap-1.5 mb-4 flex-wrap">
            {safeSteps.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setCurrentStep(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === currentStep ? 'w-6 bg-emerald-400' : 'w-1.5 bg-slate-700 hover:bg-slate-500'
                }`}
                aria-label={`Go to step ${i + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              onClick={finishTour}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-200 px-2 py-1"
            >
              Skip Tour
            </button>

            <div className="flex items-center gap-2">
              {currentStep > 0 && (
                <button
                  onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}

              <button
                onClick={() => {
                  if (isLast) {
                    finishTour();
                  } else {
                    setCurrentStep((prev) => Math.min(safeSteps.length - 1, prev + 1));
                  }
                }}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-all"
              >
                {isLast ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Finish Tour</span>
                  </>
                ) : (
                  <>
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};