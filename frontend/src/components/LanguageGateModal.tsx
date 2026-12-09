import React from 'react';
import { Globe, Cpu, ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';

export const LanguageGateModal: React.FC = () => {
  const { hasChosenLanguage, selectLanguage } = useLanguage();

  if (hasChosenLanguage) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-[#070B12]/95 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-2xl w-full rounded-3xl bg-[#0F172A] border border-sky-400/35 shadow-[0_0_60px_rgba(56,189,248,0.2)] p-6 sm:p-8 space-y-5 text-slate-100 my-auto">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-400 shrink-0">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <span className="notranslate text-[10px] font-mono uppercase tracking-widest text-amber-300">
              ECOSCRAP AI // MULTILINGUAL INTERFACE
            </span>
            <h2 className="notranslate text-lg sm:text-xl font-extrabold text-white">
              Choose Your Comfortable Language • अपनी भाषा चुनें
            </h2>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Select a language below. The entire EcoScrap AI app, live scrap rates, guided tour, and AI assistant will operate in your chosen language.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SUPPORTED_LANGUAGES.map((opt) => (
            <button
              key={opt.code}
              onClick={() => selectLanguage(opt.code)}
              className="notranslate p-3.5 rounded-2xl bg-slate-900/90 hover:bg-sky-500/15 border border-slate-700 hover:border-sky-400 transition-all flex items-center justify-between group text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold text-white">{opt.native}</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                      {opt.english}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{opt.desc}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-sky-400 shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};