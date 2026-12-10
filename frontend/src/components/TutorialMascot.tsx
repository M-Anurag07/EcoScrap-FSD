import React, { useEffect, useState, useCallback, useRef } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';

interface TourStep {
  id: string;
  title: string;
  description: string;
  targetEl: HTMLElement | null;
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

const TOUR_SEEN_KEY = 'ecoscrap_demo_tour_seen_sessions';
const TOUR_ACTIVE_SESSION_KEY = 'ecoscrap_demo_active_session';

function getSeenSessions(): Set<string> {
  try {
    const raw = sessionStorage.getItem(TOUR_SEEN_KEY);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set<string>(parsed.map(String)) : new Set<string>();
  } catch {
    return new Set<string>();
  }
}

function markSessionSeen(sessionKey: string): void {
  try {
    const seen = getSeenSessions();
    seen.add(sessionKey);
    sessionStorage.setItem(TOUR_SEEN_KEY, JSON.stringify(Array.from(seen)));
  } catch {
    // ignore storage errors
  }
}

function clearSessionSeen(sessionKey?: string): void {
  try {
    if (!sessionKey) {
      sessionStorage.removeItem(TOUR_SEEN_KEY);
      return;
    }
    const seen = getSeenSessions();
    seen.delete(sessionKey);
    sessionStorage.setItem(TOUR_SEEN_KEY, JSON.stringify(Array.from(seen)));
  } catch {
    // ignore storage errors
  }
}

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
        lowerRaw.includes('deshmukh') ||
        lowerRaw.includes('demo')
      ) {
        return true;
      }
    }

    const visibleText = (document.body.innerText || '').toLowerCase();
    if (
      visibleText.includes('ramesh yadav') ||
      visibleText.includes('ecogreen') ||
      visibleText.includes('deshmukh') ||
      visibleText.includes('demo')
    ) {
      return true;
    }
  } catch {
    // ignore storage/DOM errors
  }
  return false;
}

// Stable per-demo-user/role session key (independent of sub-route like /create-lot)
function getDemoSessionKey(): string {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k.startsWith('ecoscrap_tour_')) continue;
      const raw = localStorage.getItem(k);
      if (!raw || !raw.startsWith('{')) continue;
      const parsed = JSON.parse(raw);
      const userObj = parsed?.user && typeof parsed.user === 'object' ? parsed.user : parsed;
      const id =
        userObj?.email ??
        userObj?.id ??
        userObj?.user_id ??
        userObj?.role ??
        userObj?.name;
      if (id) return `demo-user:${String(id).trim().toLowerCase()}`;
    }
  } catch {
    // ignore JSON errors
  }

  try {
    const saved = sessionStorage.getItem(TOUR_ACTIVE_SESSION_KEY);
    if (saved) return saved;

    const text = (document.body.innerText || '').toLowerCase();
    let inferred = 'demo-role:default';
    if (text.includes('ramesh') || text.includes('collector')) inferred = 'demo-role:collector';
    else if (text.includes('ecogreen') || text.includes('deshmukh') || text.includes('recycler'))
      inferred = 'demo-role:recycler';
    else if (text.includes('verifier') || text.includes('admin')) inferred = 'demo-role:admin';

    sessionStorage.setItem(TOUR_ACTIVE_SESSION_KEY, inferred);
    return inferred;
  } catch {
    return 'demo-role:default';
  }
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

const PointingRobotCharacter: React.FC<{ pointLeft?: boolean }> = ({ pointLeft = true }) => (
  <svg
    viewBox="0 0 110 120"
    className="w-24 h-28 shrink-0 drop-shadow-[0_12px_22px_rgba(34,211,238,0.45)]"
    aria-hidden="true"
  >
    <style>{`
      @keyframes ecoBotFloat {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-5px); }
      }
      @keyframes ecoBotPoint {
        0%, 100% { transform: translateX(0px); }
        50% { transform: translateX(-4px); }
      }
      @keyframes ecoBotBlink {
        0%, 92%, 100% { transform: scaleY(1); }
        96% { transform: scaleY(0.12); }
      }
      .eco-bot-float {
        animation: ecoBotFloat 2.4s ease-in-out infinite;
        transform-origin: center;
      }
      .eco-bot-point {
        animation: ecoBotPoint 1.4s ease-in-out infinite;
      }
      .eco-bot-eyes {
        animation: ecoBotBlink 3.8s infinite;
        transform-box: fill-box;
        transform-origin: center;
      }
    `}</style>
    <g className="eco-bot-float">
      <line x1="62" y1="8" x2="62" y2="21" stroke="#22D3EE" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="62" cy="7" r="5" fill="#34D399" />

      <rect
        x="36"
        y="21"
        width="52"
        height="36"
        rx="12"
        fill="#0F2936"
        stroke="#22D3EE"
        strokeWidth="3"
      />
      <rect x="30" y="32" width="6" height="14" rx="3" fill="#22D3EE" />
      <rect x="88" y="32" width="6" height="14" rx="3" fill="#22D3EE" />

      <rect x="42" y="28" width="40" height="20" rx="8" fill="#061218" />
      <g className="eco-bot-eyes">
        <circle cx="53" cy="38" r="4.5" fill="#22D3EE" />
        <circle cx="71" cy="38" r="4.5" fill="#22D3EE" />
      </g>

      {pointLeft ? (
        <g className="eco-bot-point">
          <rect
            x="8"
            y="62"
            width="30"
            height="10"
            rx="5"
            fill="#163849"
            stroke="#22D3EE"
            strokeWidth="2.2"
          />
          <circle cx="8" cy="67" r="5.5" fill="#34D399" />
        </g>
      ) : (
        <g>
          <rect x="24" y="64" width="10" height="22" rx="5" fill="#163849" stroke="#22D3EE" strokeWidth="2" />
          <circle cx="29" cy="89" r="5" fill="#34D399" />
        </g>
      )}

      <rect x="88" y="64" width="10" height="22" rx="5" fill="#163849" stroke="#22D3EE" strokeWidth="2" />
      <circle cx="93" cy="89" r="5" fill="#22D3EE" />

      <rect
        x="38"
        y="61"
        width="48"
        height="34"
        rx="11"
        fill="#112B39"
        stroke="#22D3EE"
        strokeWidth="2.5"
      />
      <circle cx="62" cy="78" r="9" fill="#10B981" fillOpacity="0.2" stroke="#34D399" strokeWidth="2" />
      <text
        x="62"
        y="82"
        textAnchor="middle"
        fill="#34D399"
        fontSize="11"
        fontWeight="bold"
        fontFamily="monospace"
      >
        ♻
      </text>

      <rect x="48" y="95" width="9" height="13" rx="4" fill="#163849" stroke="#22D3EE" strokeWidth="2" />
      <rect x="67" y="95" width="9" height="13" rx="4" fill="#163849" stroke="#22D3EE" strokeWidth="2" />
      <ellipse cx="62" cy="113" rx="20" ry="4" fill="#22D3EE" fillOpacity="0.4" />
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
  const [liveRect, setLiveRect] = useState<DOMRect | null>(null);
  const [botPos, setBotPos] = useState<{ x: number; y: number }>({ x: 300, y: 150 });
  const evaluatedSessionRef = useRef<string | null>(null);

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
        targetEl: el,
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
          targetEl: aiBtn,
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
        targetEl: null,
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
    if (evaluatedSessionRef.current === sessionKey) return;
    evaluatedSessionRef.current = sessionKey;

    const seenSessions = getSeenSessions();
    if (seenSessions.has(sessionKey)) {
      setInternalOpen(false);
      return;
    }

    markSessionSeen(sessionKey);
    setCurrentStep(0);
    setInternalOpen(true);
    buildTourSteps();
  }, [ready, demoOnly, buildTourSteps]);

  useEffect(() => {
    const pauseForMenu = () => {
      markSessionSeen(getDemoSessionKey());
      setInternalOpen(false);
    };

    const startAfterRoleSelect = (evt?: Event) => {
      localStorage.setItem('ecoscrap_is_demo', 'true');
      const customEvt = evt as CustomEvent<{ role?: string }> | undefined;
      const roleKey = customEvt?.detail?.role
        ? `demo-role:${customEvt.detail.role.toLowerCase()}`
        : null;

      try {
        sessionStorage.removeItem(TOUR_ACTIVE_SESSION_KEY);
      } catch {
        // ignore storage errors
      }

      window.setTimeout(() => {
        const nextKey = roleKey || getDemoSessionKey();
        try {
          sessionStorage.setItem(TOUR_ACTIVE_SESSION_KEY, nextKey);
        } catch {
          // ignore storage errors
        }
        clearSessionSeen(nextKey);
        evaluatedSessionRef.current = nextKey;
        markSessionSeen(nextKey);
        setCurrentStep(0);
        setInternalOpen(true);
        buildTourSteps();
      }, 120);
    };

    (window as unknown as { restartEcoScrapTour?: () => void }).restartEcoScrapTour = () => {
      clearSessionSeen();
      evaluatedSessionRef.current = null;
      evaluateDemoTour();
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

    const intervalId = window.setInterval(evaluateDemoTour, 1200);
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
    if (!isVisible || steps.length === 0) {
      setLiveRect(null);
      return;
    }

    const syncPosition = () => {
      const step = steps[currentStep] || steps[0];
      const freshRect =
        step.targetEl && document.body.contains(step.targetEl)
          ? step.targetEl.getBoundingClientRect()
          : step.targetRect;

      setLiveRect(freshRect || null);

      const containerWidth = 445;
      const containerHeight = 225;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let targetX = Math.max(24, (vw - containerWidth) / 2);
      let targetY = Math.max(84, (vh - containerHeight) / 2);

      if (freshRect) {
        if (step.placement === 'top-left') {
          targetX = Math.max(24, freshRect.left - containerWidth - 24);
          targetY = Math.max(80, freshRect.top - containerHeight - 16);
        } else {
          targetX = Math.min(vw - containerWidth - 24, freshRect.right + 18);
          targetY = Math.min(vh - containerHeight - 24, Math.max(76, freshRect.top - 36));
        }
      }

      setBotPos({ x: targetX, y: targetY });
    };

    syncPosition();
    const syncTimer = window.setTimeout(syncPosition, 120);
    window.addEventListener('scroll', syncPosition, true);
    window.addEventListener('resize', syncPosition);

    return () => {
      window.clearTimeout(syncTimer);
      window.removeEventListener('scroll', syncPosition, true);
      window.removeEventListener('resize', syncPosition);
    };
  }, [isVisible, steps, currentStep]);

  const finishTour = () => {
    markSessionSeen(getDemoSessionKey());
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
            targetEl: null,
            targetRect: null,
            placement: 'center',
          },
        ];

  const active = safeSteps[Math.min(currentStep, safeSteps.length - 1)];
  const isLast = currentStep >= safeSteps.length - 1;
  const pad = 4;

  return (
    <div className="fixed inset-x-0 bottom-0 top-16 z-[9995] overflow-hidden pointer-events-none">
      <div className="absolute inset-0 pointer-events-auto" onClick={finishTour} />

      {liveRect ? (
        <div
          style={{
            position: 'fixed',
            left: Math.max(0, liveRect.left - pad),
            top: Math.max(64, liveRect.top - pad),
            width: liveRect.width + pad * 2,
            height: liveRect.height + pad * 2,
            boxShadow:
              '0 0 0 9999px rgba(2, 6, 23, 0.72), 0 0 26px rgba(34, 211, 238, 0.85), inset 0 0 12px rgba(34, 211, 238, 0.25)',
            transition: 'all 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="rounded-2xl border-2 border-cyan-400 pointer-events-none z-[9996]"
        />
      ) : (
        <div
          className="absolute inset-0 bg-slate-950/72 pointer-events-auto"
          onClick={finishTour}
        />
      )}

      <div
        style={{
          position: 'fixed',
          left: botPos.x,
          top: botPos.y,
          transition: 'left 0.45s cubic-bezier(0.22, 1, 0.36, 1), top 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="flex items-center gap-2.5 pointer-events-auto z-[9997]"
      >
        <PointingRobotCharacter pointLeft={active.placement === 'right'} />

        <div className="w-[315px] sm:w-[345px] rounded-2xl bg-[#07131D]/95 border-2 border-cyan-400/80 shadow-[0_0_32px_rgba(34,211,238,0.28),0_20px_50px_rgba(0,0,0,0.85)] p-5 text-slate-100">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
              ECOSCRAP GUIDE &bull; {Math.min(currentStep + 1, safeSteps.length)} / {safeSteps.length}
            </span>

            <button
              type="button"
              onClick={finishTour}
              className="text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Skip Tour
            </button>
          </div>

          <h3 className="text-base font-extrabold text-white mb-1.5">{active.title}</h3>
          <p className="text-xs leading-relaxed text-slate-300 mb-4">{active.description}</p>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {safeSteps.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentStep(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === currentStep ? 'w-5 bg-cyan-400' : 'w-1.5 bg-slate-600 hover:bg-slate-400'
                  }`}
                  aria-label={`Go to step ${i + 1}`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {currentStep > 0 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-xs font-bold text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isLast) {
                    finishTour();
                  } else {
                    setCurrentStep((prev) => Math.min(safeSteps.length - 1, prev + 1));
                  }
                }}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-[0_0_16px_rgba(16,185,129,0.45)] transition-all cursor-pointer"
              >
                {isLast ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Finish</span>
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