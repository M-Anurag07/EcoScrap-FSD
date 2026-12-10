import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLang, SUPPORTED_LANGUAGES } from '../i18n/translations';
import {
  Recycle,
  ShieldCheck,
  UserCheck,
  LogOut,
  ArrowRight,
  Wifi,
  WifiOff,
  Sparkles,
  TrendingUp,
  Menu,
  X,
  RefreshCw,
  Globe,
  Sun,
  Moon,
  ChevronDown,
  UserPlus,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout, quickDemoLogin } = useAuth();
  const { lang, selectLanguage, t, theme, toggleTheme } = useLanguage();
  const navigate = useNavigate();

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const demoRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (demoRef.current && !demoRef.current.contains(target)) {
        setDemoMenuOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDemoMenuOpen(false);
        setAccountMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'recycler') return '/recycler';
    return '/collector';
  };

  const handleDemoToggle = () => {
    setDemoMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        window.dispatchEvent(new Event('ecoscrap:pause-tour'));
      }
      return next;
    });
    setAccountMenuOpen(false);
  };

  const handleDemoRoleSelect = async (
    role: 'collector' | 'recycler' | 'admin',
    path: string
  ) => {
    setDemoMenuOpen(false);
    setAccountMenuOpen(false);
    await quickDemoLogin(role);
    navigate(path);
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('ecoscrap:start-demo-tour', { detail: { role } }));
    }, 300);
  };

  return (
    <nav className="sticky top-0 z-[10010] bg-[#0D1522]/95 backdrop-blur-md border-b border-sky-400/20 shadow-lg shadow-black/30 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 via-teal-400 to-sky-500 flex items-center justify-center text-slate-950 shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
              <Recycle className="w-6 h-6" />
            </div>
            <div>
              <span className="notranslate text-xl font-black tracking-tight text-white group-hover:text-sky-400 transition-colors">
                {t('app_name')}
              </span>
              <p className="text-[10px] font-mono text-amber-300/90 font-medium tracking-wider uppercase hidden lg:block">
                {t('tagline')}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-5">
            <Link
              to="/prices"
              className="text-sm font-medium text-slate-200 hover:text-sky-400 flex items-center gap-1.5 transition-colors"
            >
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              {t('nav_prices')}
            </Link>
            <Link
              to="/safety"
              className="text-sm font-medium text-slate-200 hover:text-sky-400 flex items-center gap-1.5 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              {t('nav_safety')}
            </Link>
            <Link
              to="/lots"
              className="text-sm font-medium text-slate-200 hover:text-sky-400 transition-colors"
            >
              {t('nav_lots')}
            </Link>
          </div>

          {/* Right Section */}
          <div className="hidden md:flex items-center gap-2.5">
            {/* Light / Dark Mode Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark Mode"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-xl border border-sky-400/30 bg-slate-900/70 hover:bg-sky-500/15 text-amber-300 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            {/* Language Selector Dropdown */}
            <div className="notranslate flex items-center gap-1.5 bg-slate-900/70 border border-sky-400/30 rounded-xl px-2.5 py-1">
              <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <select
                aria-label="Select Language"
                value={lang}
                onChange={(e) => selectLanguage(e.target.value as AppLang)}
                className="notranslate bg-transparent text-xs font-bold text-slate-100 focus:outline-none cursor-pointer border-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="notranslate bg-slate-900 text-white">
                    {l.native}
                  </option>
                ))}
              </select>
            </div>

            {/* Connection Status */}
            <div
              className={`px-2.5 py-1 rounded-full text-xs font-mono font-medium flex items-center gap-1.5 border ${
                isOnline
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
              }`}
            >
              {isOnline ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <Wifi className="w-3.5 h-3.5" />
                  <span>{t('status_online')}</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t('status_offline')}</span>
                </>
              )}
            </div>

            {/* Click-to-Toggle Demo Role Switcher */}
            <div ref={demoRef} className="relative" data-ecoscrap-demo-switcher="true">
              <button
                type="button"
                aria-expanded={demoMenuOpen}
                onClick={handleDemoToggle}
                className="text-xs px-2.5 py-1.5 rounded-xl border border-amber-400/30 bg-slate-900/70 text-amber-200 hover:bg-amber-500/15 flex items-center gap-1 font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Demo</span>
                <ChevronDown className="w-3 h-3 opacity-80" />
              </button>

              {demoMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-[#0F172A] rounded-2xl shadow-2xl border border-sky-400/30 py-1.5 z-[10020]">
                  <div className="px-3 py-1.5 text-[10px] font-mono font-semibold text-sky-400 uppercase tracking-wider">
                    {t('nav_switch_account')}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDemoRoleSelect('collector', '/collector')}
                    className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-emerald-500/15 hover:text-emerald-300 flex items-center justify-between cursor-pointer"
                  >
                    <span>{t('role_collector')} (Ramesh)</span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono">
                      Scrap
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDemoRoleSelect('recycler', '/recycler')}
                    className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-sky-500/15 hover:text-sky-300 flex items-center justify-between cursor-pointer"
                  >
                    <span>{t('role_recycler')} (EcoGreen)</span>
                    <span className="text-[10px] bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded font-mono">
                      Hub
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDemoRoleSelect('admin', '/admin')}
                    className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-amber-500/15 hover:text-amber-300 flex items-center justify-between cursor-pointer"
                  >
                    <span>{t('role_admin')}</span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-mono">
                      Govt
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* User Profile Menu or Sign In / Get Started */}
            {user ? (
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  aria-expanded={accountMenuOpen}
                  onClick={() => {
                    setAccountMenuOpen((prev) => !prev);
                    setDemoMenuOpen(false);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                >
                  <UserCheck className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <span className="text-[10px] bg-sky-500/25 text-sky-300 px-1.5 py-0.5 rounded-full capitalize font-mono">
                    {user.role}
                  </span>
                  <ChevronDown className="w-3 h-3 opacity-80" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#0F172A] border border-sky-400/30 rounded-2xl shadow-2xl py-1.5 z-[10020] text-xs text-slate-200">
                    <Link
                      to={getDashboardPath()}
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 hover:bg-emerald-500/15 text-emerald-300 font-semibold"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{t('nav_dashboard')}</span>
                    </Link>

                    <Link
                      to="/login"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 hover:bg-sky-500/15 text-sky-300 font-medium"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{t('nav_signin')} / {t('nav_switch_account')}</span>
                    </Link>

                    <Link
                      to="/register"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 hover:bg-sky-500/15 text-slate-200 font-medium"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{t('nav_get_started')}</span>
                    </Link>

                    <div className="my-1 border-t border-slate-700" />

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        logout();
                        navigate('/login');
                      }}
                      className="w-full text-left flex items-center gap-2 px-3.5 py-2 hover:bg-rose-500/15 text-rose-400 font-semibold cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t('nav_sign_out')}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-xl border border-slate-600/80 text-sm font-semibold text-slate-100 hover:border-sky-400 hover:text-sky-400 transition-colors"
                >
                  {t('nav_signin')}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-bold shadow-md shadow-sky-400/20 transition-colors flex items-center gap-1"
                >
                  <span>{t('nav_get_started')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark Mode Mobile"
              className="p-1.5 rounded-lg border border-sky-400/30 bg-slate-900/70 text-amber-300"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
            <select
              aria-label="Select Language Mobile"
              value={lang}
              onChange={(e) => selectLanguage(e.target.value as AppLang)}
              className="notranslate bg-slate-900/70 border border-sky-400/30 rounded-lg px-2 py-1 text-xs font-bold text-slate-100"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="notranslate bg-slate-900 text-white">
                  {l.native}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-200 hover:text-white hover:bg-sky-500/15"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-sky-400/20 bg-[#0D1522] px-4 pt-3 pb-6 space-y-3">
          <Link
            to="/prices"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-100 hover:bg-sky-500/15"
          >
            {t('nav_prices')}
          </Link>
          <Link
            to="/safety"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-100 hover:bg-sky-500/15"
          >
            {t('nav_safety')}
          </Link>
          <Link
            to="/lots"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-100 hover:bg-sky-500/15"
          >
            {t('nav_lots')}
          </Link>
          <div className="pt-2 border-t border-slate-700 space-y-2">
            {user ? (
              <>
                <Link
                  to={getDashboardPath()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center px-4 py-2.5 rounded-xl bg-sky-400 text-slate-950 font-bold"
                >
                  {t('nav_dashboard')} ({user.role.toUpperCase()})
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center px-4 py-2 rounded-xl border border-sky-400/40 text-sky-300 font-semibold"
                >
                  {t('nav_signin')} / {t('nav_switch_account')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-center px-4 py-2 rounded-xl border border-emerald-400/40 text-emerald-300 font-semibold"
                >
                  {t('nav_get_started')}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                  className="block w-full text-center px-4 py-2 rounded-xl border border-rose-500/40 text-rose-400 font-semibold"
                >
                  {t('nav_sign_out')}
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-xl border border-slate-600 text-slate-100 font-medium"
                >
                  {t('nav_signin')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-xl bg-sky-400 text-slate-950 font-bold"
                >
                  {t('nav_get_started')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};