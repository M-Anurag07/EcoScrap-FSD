import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Sparkles,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  BrainCircuit,
  ShieldAlert,
  Building2,
  Leaf,
  Smartphone,
  Scale,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { user, quickDemoLogin } = useAuth();
  const { t, theme } = useLanguage();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const handleRoleQuickStart = async (role: 'collector' | 'recycler' | 'admin') => {
    await quickDemoLogin(role);
    if (role === 'admin') navigate('/admin');
    else if (role === 'recycler') navigate('/recycler');
    else navigate('/collector');
  };

  return (
    <div
      className={`min-h-screen transition-colors selection:bg-sky-400 selection:text-slate-950 ${
        isDark ? 'bg-[#090E17] text-slate-100' : 'bg-[#F4F7FB] text-slate-900'
      }`}
    >
      {/* Hero Section */}
      <section
        className={`relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 ${
          isDark
            ? 'bg-gradient-to-b from-[#0F172A] via-[#090E17] to-[#090E17]'
            : 'bg-gradient-to-b from-[#E8F1FC] via-[#F4F7FB] to-[#F4F7FB]'
        }`}
      >
        <div
          className={`absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full blur-3xl pointer-events-none ${
            isDark ? 'bg-sky-500/10' : 'bg-sky-400/15'
          }`}
        />
        <div
          className={`absolute top-1/3 right-10 w-72 h-72 rounded-full blur-3xl pointer-events-none ${
            isDark ? 'bg-amber-500/10' : 'bg-emerald-400/15'
          }`}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            {/* Pill Announcement */}
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-mono font-semibold tracking-wider ${
                isDark
                  ? 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                  : 'bg-sky-100 border-sky-300 text-sky-800'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>{t('hero_badge')}</span>
            </div>

            {/* Hero Headline */}
            <h1
              className={`text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15] ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {t('hero_title_1')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400">
                {t('hero_title_highlight')}
              </span>{' '}
              {t('hero_title_2')}
            </h1>

            {/* Supporting Text */}
            <p
              className={`text-base sm:text-lg leading-relaxed max-w-2xl mx-auto ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {t('hero_desc')}
            </p>

            {/* Call to Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to={
                  user
                    ? user.role === 'admin'
                      ? '/admin'
                      : user.role === 'recycler'
                        ? '/recycler'
                        : '/collector'
                    : '/register'
                }
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 hover:from-sky-300 hover:to-emerald-300 text-slate-950 font-bold text-sm shadow-lg shadow-sky-500/25 transition-all duration-200 flex items-center justify-center gap-2 group"
              >
                <span>{t('hero_cta_start')}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/prices"
                className={`w-full sm:w-auto px-6 py-3.5 rounded-xl font-semibold text-sm border transition-all duration-200 flex items-center justify-center gap-2 ${
                  isDark
                    ? 'bg-[#111827] hover:bg-sky-500/15 text-sky-200 border-sky-400/35'
                    : 'bg-white hover:bg-sky-50 text-slate-800 border-slate-300 shadow-xs'
                }`}
              >
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <span>{t('hero_cta_prices')}</span>
              </Link>
            </div>

            {/* Interactive Demo Instant Role Switcher */}
            <div className="pt-8">
              <p className="text-xs font-mono font-semibold text-amber-500 uppercase tracking-wider mb-3">
                {t('demo_heading')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto">
                <button
                  onClick={() => handleRoleQuickStart('collector')}
                  className={`p-3.5 rounded-2xl border text-left transition-all group cursor-pointer ${
                    isDark
                      ? 'bg-[#111827] hover:bg-emerald-500/15 border-emerald-500/30 hover:border-emerald-400'
                      : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-emerald-400 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold ${
                        isDark ? 'text-white group-hover:text-emerald-300' : 'text-slate-900 group-hover:text-emerald-700'
                      }`}
                    >
                      {t('role_collector')}
                    </span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-500 px-1.5 py-0.5 rounded font-mono">
                      Ramesh
                    </span>
                  </div>
                  <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t('role_collector_desc')}
                  </p>
                </button>

                <button
                  onClick={() => handleRoleQuickStart('recycler')}
                  className={`p-3.5 rounded-2xl border text-left transition-all group cursor-pointer ${
                    isDark
                      ? 'bg-[#111827] hover:bg-sky-500/15 border-sky-400/30 hover:border-sky-400'
                      : 'bg-white hover:bg-sky-50 border-slate-200 hover:border-sky-400 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold ${
                        isDark ? 'text-white group-hover:text-sky-300' : 'text-slate-900 group-hover:text-sky-700'
                      }`}
                    >
                      {t('role_recycler')}
                    </span>
                    <span className="text-[10px] bg-sky-500/20 text-sky-500 px-1.5 py-0.5 rounded font-mono">
                      EcoGreen
                    </span>
                  </div>
                  <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t('role_recycler_desc')}
                  </p>
                </button>

                <button
                  onClick={() => handleRoleQuickStart('admin')}
                  className={`p-3.5 rounded-2xl border text-left transition-all group cursor-pointer ${
                    isDark
                      ? 'bg-[#111827] hover:bg-amber-500/15 border-amber-400/30 hover:border-amber-400'
                      : 'bg-white hover:bg-amber-50 border-slate-200 hover:border-amber-400 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold ${
                        isDark ? 'text-white group-hover:text-amber-300' : 'text-slate-900 group-hover:text-amber-700'
                      }`}
                    >
                      {t('role_admin')}
                    </span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-500 px-1.5 py-0.5 rounded font-mono">
                      Admin
                    </span>
                  </div>
                  <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t('role_admin_desc')}
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Stats Banner */}
      <section
        className={`py-10 border-y transition-colors ${
          isDark
            ? 'bg-[#0F172A] text-white border-sky-400/20'
            : 'bg-white text-slate-900 border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-3xl sm:text-4xl font-black text-emerald-500 font-mono">16+</p>
              <p className={`text-xs uppercase tracking-wider mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {t('stat_lots')}
              </p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-black text-sky-500 font-mono">8</p>
              <p className={`text-xs uppercase tracking-wider mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {t('stat_facilities')}
              </p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-black text-amber-500 font-mono">₹450/kg</p>
              <p className={`text-xs uppercase tracking-wider mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {t('stat_copper')}
              </p>
            </div>
            <div>
              <p className={`text-3xl sm:text-4xl font-black font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>
                CPCB
              </p>
              <p className={`text-xs uppercase tracking-wider mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {t('stat_traceability')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className={`py-20 ${isDark ? 'bg-[#090E17]' : 'bg-[#F4F7FB]'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-mono font-bold text-sky-500 uppercase tracking-widest bg-sky-500/10 px-3 py-1 rounded-full border border-sky-500/30">
              {t('how_badge')}
            </span>
            <h2 className={`text-3xl font-bold tracking-tight mt-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {t('how_title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { icon: Smartphone, color: 'sky', label: 'step1_label', title: 'step1_title', desc: 'step1_desc' },
              { icon: Scale, color: 'emerald', label: 'step2_label', title: 'step2_title', desc: 'step2_desc' },
              { icon: Building2, color: 'amber', label: 'step3_label', title: 'step3_title', desc: 'step3_desc' },
              { icon: CheckCircle2, color: 'emerald', label: 'step4_label', title: 'step4_title', desc: 'step4_desc' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl p-6 border transition-all ${
                    isDark
                      ? 'bg-[#111827] border-sky-400/20 hover:border-sky-400'
                      : 'bg-white border-slate-200 hover:border-sky-400 shadow-xs'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-mono font-bold text-amber-500 uppercase">{t(item.label)}</span>
                  <h3 className={`text-base font-bold mt-1 mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {t(item.title)}
                  </h3>
                  <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t(item.desc)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Features & Sustainability */}
      <section
        className={`py-16 border-t ${
          isDark ? 'bg-[#0D1522] border-sky-400/20' : 'bg-white border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            className={`rounded-2xl p-6 border ${
              isDark ? 'bg-[#111827] border-sky-400/20' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <BrainCircuit className="w-7 h-7 text-sky-500 mb-3" />
            <h4 className={`text-base font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {t('feat1_title')}
            </h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {t('feat1_desc')}
            </p>
          </div>
          <div
            className={`rounded-2xl p-6 border ${
              isDark ? 'bg-[#111827] border-amber-400/20' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <ShieldAlert className="w-7 h-7 text-amber-500 mb-3" />
            <h4 className={`text-base font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {t('feat2_title')}
            </h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {t('feat2_desc')}
            </p>
          </div>
          <div
            className={`rounded-2xl p-6 border ${
              isDark ? 'bg-[#111827] border-emerald-400/20' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <Leaf className="w-7 h-7 text-emerald-500 mb-3" />
            <h4 className={`text-base font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {t('feat3_title')}
            </h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {t('feat3_desc')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
