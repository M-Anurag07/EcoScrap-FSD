import React from 'react';
import { Link } from 'react-router-dom';
import { Recycle, ShieldCheck, Globe } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export const Footer: React.FC = () => {
  const { t, theme } = useLanguage();
  const isDark = theme === 'dark';

  return (
    <footer
      className={`border-t mt-auto transition-colors ${
        isDark
          ? 'bg-[#090E17] text-slate-300 border-sky-400/20'
          : 'bg-slate-900 text-slate-300 border-slate-800'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 via-emerald-400 to-amber-400 flex items-center justify-center text-slate-950">
                <Recycle className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                {t('app_name')}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{t('footer_desc')}</p>
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('footer_rules')}</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              {t('footer_marketplace')}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/prices" className="hover:text-sky-400 transition-colors">
                  {t('footer_price_board')}
                </Link>
              </li>
              <li>
                <Link to="/create-lot" className="hover:text-sky-400 transition-colors">
                  {t('footer_ai_recog')}
                </Link>
              </li>
              <li>
                <Link to="/lots" className="hover:text-sky-400 transition-colors">
                  {t('footer_active_lots')}
                </Link>
              </li>
              <li>
                <Link to="/matching" className="hover:text-sky-400 transition-colors">
                  {t('footer_recycler_match')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Environmental Compliance & Safety */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              {t('footer_safety_gov')}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/safety" className="hover:text-sky-400 transition-colors">
                  {t('footer_hazard_guide')}
                </Link>
              </li>
              <li>
                <span className="text-slate-400">{t('footer_zero_burn')}</span>
              </li>
              <li>
                <span className="text-slate-400">{t('footer_anti_acid')}</span>
              </li>
              <li>
                <span className="text-slate-400">{t('footer_cpcb_sys')}</span>
              </li>
            </ul>
          </div>

          {/* UN SDG & Impact */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              {t('footer_sdg_title')}
            </h4>
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
                  SDG 12
                </span>
                <span>{t('footer_sdg12')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono text-[10px]">
                  SDG 8
                </span>
                <span>{t('footer_sdg8')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px]">
                  SDG 13
                </span>
                <span>{t('footer_sdg13')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {t('app_name')}. {t('footer_copyright')}
          </p>
          <div className="flex items-center gap-4 mt-2 sm:mt-0">
            <span className="flex items-center gap-1.5 text-sky-400">
              <Globe className="w-3.5 h-3.5" />
              <span>{t('footer_langs_badge')}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
