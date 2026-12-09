import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import {
  LayoutDashboard,
  Package,
  ShieldAlert,
  TrendingUp,
  FileCheck,
  CheckCircle2,
  Sliders,
  ShieldCheck,
  Search,
  BrainCircuit,
  Activity,
  RefreshCw,
  LogOut,
} from 'lucide-react';

interface SidebarLink {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  tourId?: string;
}

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { t, theme } = useLanguage();
  const navigate = useNavigate();

  if (!user) return null;

  const isDark = theme === 'dark';
  const role = user.role;

  const getCollectorLinks = (): SidebarLink[] => [
    { to: '/collector', label: t('side_dashboard'), icon: LayoutDashboard },
    {
      to: '/create-lot',
      label: t('side_create_lot'),
      icon: BrainCircuit,
      badge: 'AI',
      tourId: 'sidebar-create-lot',
    },
    { to: '/lots', label: t('side_my_lots'), icon: Package },
    {
      to: '/matching',
      label: t('side_matching'),
      icon: Search,
      tourId: 'sidebar-matching',
    },
    { to: '/transactions', label: t('side_transactions'), icon: FileCheck },
    { to: '/prices', label: t('side_prices'), icon: TrendingUp },
    { to: '/safety', label: t('side_safety'), icon: ShieldAlert },
  ];

  const getRecyclerLinks = (): SidebarLink[] => [
    { to: '/recycler', label: t('side_dashboard'), icon: LayoutDashboard },
    { to: '/lots', label: t('nav_lots'), icon: Package },
    { to: '/recycler/rates', label: t('side_rates'), icon: Sliders, tourId: 'sidebar-create-lot' },
    { to: '/recycler/handovers', label: t('side_handovers'), icon: CheckCircle2, tourId: 'sidebar-matching' },
    { to: '/transactions', label: t('side_transactions'), icon: FileCheck },
    { to: '/prices', label: t('side_prices'), icon: TrendingUp },
    { to: '/safety', label: t('side_safety'), icon: ShieldCheck },
  ];

  const getAdminLinks = (): SidebarLink[] => [
    { to: '/admin', label: t('side_dashboard'), icon: LayoutDashboard },
    { to: '/lots', label: t('nav_lots'), icon: Package },
    { to: '/transactions', label: t('side_transactions'), icon: FileCheck },
    { to: '/prices', label: t('side_prices'), icon: TrendingUp },
    { to: '/safety', label: t('side_safety'), icon: ShieldCheck },
  ];

  const links =
    role === 'admin'
      ? getAdminLinks()
      : role === 'recycler'
        ? getRecyclerLinks()
        : getCollectorLinks();

  return (
    <aside
      className={`w-64 border-r min-h-[calc(100vh-4rem)] flex flex-col shrink-0 transition-colors ${
        isDark
          ? 'bg-[#0D1522] border-sky-400/20 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      {/* User Info Capsule */}
      <div
        className={`p-4 border-b transition-colors ${
          isDark ? 'border-sky-400/20 bg-[#111C2E]' : 'border-slate-200 bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400/25 to-emerald-400/25 border border-sky-400/50 text-sky-500 font-bold flex items-center justify-center text-sm">
            {user.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {user.name}
            </p>
            <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {user.email}
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-500 border border-sky-500/30">
                {user.role}
              </span>
              {user.authorization_status && (
                <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                  {user.authorization_status}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation menu */}
      <nav className="p-3 space-y-1 flex-1">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              data-tour={link.tourId}
              end={link.to === '/admin' || link.to === '/collector' || link.to === '/recycler'}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-400 to-emerald-400 text-slate-950 shadow-md shadow-sky-500/20 font-bold'
                    : isDark
                      ? 'text-slate-300 hover:text-white hover:bg-sky-500/10'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                }`
              }
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{link.label}</span>
              </div>
              {link.badge && (
                <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.2 rounded-full">
                  {link.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Account Switch & Sign Out */}
      <div className={`p-3 border-t space-y-1.5 ${isDark ? 'border-sky-400/20' : 'border-slate-200'}`}>
        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
            isDark
              ? 'bg-sky-500/10 hover:bg-sky-500/20 border-sky-400/30 text-sky-300'
              : 'bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-700'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{t('nav_switch_account')}</span>
        </button>
        <button
          onClick={() => {
            logout();
            navigate('/');
          }}
          className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
            isDark
              ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30 text-rose-300'
              : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
          }`}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t('nav_sign_out')}</span>
        </button>
      </div>

      {/* Sustainability prompt footer */}
      <div
        className={`p-3.5 m-3 rounded-xl border text-xs ${
          isDark
            ? 'bg-[#111C2E] border-sky-400/25 text-slate-200'
            : 'bg-slate-50 border-slate-200 text-slate-700'
        }`}
      >
        <p
          className={`font-bold mb-1 flex items-center gap-1.5 ${
            isDark ? 'text-emerald-300' : 'text-emerald-700'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-sky-500" />
          <span>{t('side_cpcb_title')}</span>
        </p>
        <p className={`text-[11px] leading-snug ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          {t('side_cpcb_desc')}
        </p>
      </div>
    </aside>
  );
};
