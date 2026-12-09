import React, { useEffect, useRef, useState } from 'react';
import { Recycle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export const EcoScrapIntro: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const { t, theme } = useLanguage();
  const [fading, setFading] = useState(false);
  const completedRef = useRef(false);

  const dismiss = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setFading(true);
    setTimeout(() => onComplete(), 180);
  };

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 1750);
    const doneTimer = setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, 2200);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const isDark = theme === 'dark';

  return (
    <div
      onClick={dismiss}
      role="button"
      tabIndex={0}
      aria-label="Skip intro splash"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') dismiss();
      }}
      data-testid="ecoscrape-intro-overlay"
      className={`fixed inset-0 z-[95] flex items-center justify-center overflow-hidden cursor-pointer transition-opacity duration-500 ${
        isDark ? 'bg-[#090E17]' : 'bg-[#F4F7FB]'
      } ${fading ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      <style>{`
        @keyframes ecoRipple {
          0% {
            transform: scale(0.35);
            opacity: 0.9;
          }
          100% {
            transform: scale(3.6);
            opacity: 0;
          }
        }
        @keyframes splashPop {
          0% {
            transform: scale(0.6);
            opacity: 0;
          }
          65% {
            transform: scale(1.06);
            opacity: 1;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-ripple-1 {
          animation: ecoRipple 2.1s cubic-bezier(0.16, 1, 0.3, 1) infinite;
        }
        .animate-ripple-2 {
          animation: ecoRipple 2.1s cubic-bezier(0.16, 1, 0.3, 1) 0.52s infinite;
        }
        .animate-ripple-3 {
          animation: ecoRipple 2.1s cubic-bezier(0.16, 1, 0.3, 1) 1.04s infinite;
        }
        .animate-ripple-4 {
          animation: ecoRipple 2.1s cubic-bezier(0.16, 1, 0.3, 1) 1.56s infinite;
        }
        .animate-splash-pop {
          animation: splashPop 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* Ambient radial glow */}
      <div
        className={`absolute w-[420px] h-[420px] rounded-full blur-3xl pointer-events-none ${
          isDark ? 'bg-sky-500/15' : 'bg-sky-400/20'
        }`}
      />

      {/* Concentric Splash & Ripple Rings */}
      <div className="relative flex items-center justify-center">
        <div className="absolute w-40 h-40 rounded-full border-2 border-sky-400/70 animate-ripple-1" />
        <div className="absolute w-40 h-40 rounded-full border-2 border-emerald-400/60 animate-ripple-2" />
        <div className="absolute w-40 h-40 rounded-full border-2 border-amber-400/50 animate-ripple-3" />
        <div className="absolute w-40 h-40 rounded-full border border-sky-300/40 animate-ripple-4" />

        {/* Center Splash Emblem */}
        <div className="relative z-10 flex flex-col items-center text-center animate-splash-pop px-6">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-sky-400 via-emerald-400 to-amber-400 flex items-center justify-center text-slate-950 shadow-[0_0_50px_rgba(56,189,248,0.45)] mb-4">
            <Recycle className="w-11 h-11" />
          </div>
          <h1
            className={`text-4xl sm:text-5xl font-black tracking-tight ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {t('app_name')}
          </h1>
          <p
            className={`text-xs font-mono tracking-widest uppercase mt-2 ${
              isDark ? 'text-sky-300' : 'text-sky-700'
            }`}
          >
            {t('tagline')}
          </p>
        </div>
      </div>
    </div>
  );
};
