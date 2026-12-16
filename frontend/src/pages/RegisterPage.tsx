import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import {
  Recycle,
  User,
  Building2,
  Mail,
  Lock,
  MapPin,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { UserRole } from '../types';

const UNSEEN_REGISTERED_EMAILS_KEY = 'ecoscrap_registered_unseen_emails';

function markEmailAwaitingFirstLoginTour(email: string): void {
  try {
    const normalized = email.trim().toLowerCase();
    const raw = localStorage.getItem(UNSEEN_REGISTERED_EMAILS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed.map((e) => String(e).toLowerCase()) : [];
    if (!list.includes(normalized)) {
      list.push(normalized);
      localStorage.setItem(UNSEEN_REGISTERED_EMAILS_KEY, JSON.stringify(list));
    }
    localStorage.removeItem(`ecoscrap_tutorial_seen_${normalized}`);
  } catch {
    // ignore storage errors
  }
}

export const RegisterPage: React.FC = () => {
  const auth = useAuth() as any;
  const { register } = auth;
  const { lang, theme } = useLanguage();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const [role, setRole] = useState<UserRole>('collector');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [location, setLocation] = useState('Mumbai, Maharashtra');
  const [preferredLanguage, setPreferredLanguage] = useState<string>(lang);

  const [facilityName, setFacilityName] = useState('');
  const [authNumber, setAuthNumber] = useState('');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [radiusKm, setRadiusKm] = useState(30);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const payload: any = {
        name,
        email: normalizedEmail,
        password,
        role,
        general_location: location,
        preferred_language: preferredLanguage,
      };

      if (role === 'recycler') {
        payload.facility_name = facilityName || `${name}'s Circular Yard`;
        payload.authorization_number = authNumber || 'CPCB-REG-APPL-DEMO';
        payload.phone = phone;
        payload.service_radius_km = Number(radiusKm);
        payload.address = location;
      }

      await register(payload);

      // Clear any token/user auto-persisted by register() so user logs in explicitly
      if (typeof auth.logout === 'function') {
        auth.logout();
      }
      for (const k of ['token', 'access_token', 'ecoscrap_token', 'auth_token', 'user', 'ecoscrap_user']) {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      }

      localStorage.removeItem('ecoscrap_is_demo');
      sessionStorage.removeItem('ecoscrap_is_demo');
      localStorage.removeItem('ecoscrap_new_signup');

      // Queue this email to receive the guided tour once upon its very first login
      markEmailAwaitingFirstLoginTour(normalizedEmail);

      navigate(`/login?registered=1&email=${encodeURIComponent(normalizedEmail)}`);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors ${
        isDark ? 'bg-[#090E17]' : 'bg-[#F4F7FB]'
      }`}
    >
      <div
        className={`max-w-md w-full space-y-6 p-8 rounded-3xl border shadow-2xl ${
          isDark
            ? 'bg-[#111827] border-sky-400/30 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-emerald-400 text-slate-950 flex items-center justify-center mx-auto shadow-md mb-3">
            <Recycle className="w-7 h-7" />
          </div>
          <h2 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Create EcoScrap Account
          </h2>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Choose your role to get fair pricing or source verified e-scrap
          </p>
        </div>

        <div
          className={`grid grid-cols-2 gap-2 p-1 rounded-2xl border ${
            isDark ? 'bg-[#090E17] border-sky-400/20' : 'bg-slate-100 border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={() => setRole('collector')}
            className={`py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              role === 'collector'
                ? 'bg-emerald-500 text-slate-950'
                : isDark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Scrap Collector</span>
          </button>
          <button
            type="button"
            onClick={() => setRole('recycler')}
            className={`py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all ${
              role === 'recycler'
                ? 'bg-sky-400 text-slate-950'
                : isDark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Recycling Facility</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center gap-2 text-xs text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form className="space-y-3.5" onSubmit={handleSubmit}>
          <div>
            <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Full Name / Contact Person
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Yadav"
                className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div>
            <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div>
            <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          {role === 'collector' ? (
            <>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  General Location / Scrap Yard Hub
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Dharavi Hub, Mumbai"
                    className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Preferred Language
                </label>
                <select
                  data-no-translate="true"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native} ({l.english})
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Facility Name
                </label>
                <input
                  type="text"
                  required
                  value={facilityName}
                  onChange={(e) => setFacilityName(e.target.value)}
                  placeholder="e.g. Apex E-Waste Refineries Ltd"
                  className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  CPCB / SPCB Authorization Number
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={authNumber}
                    onChange={(e) => setAuthNumber(e.target.value)}
                    placeholder="e.g. MPCB/RO-HQ/E-WASTE/2026-99"
                    className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Service Radius (km)
                  </label>
                  <input
                    type="number"
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 hover:from-sky-300 hover:to-emerald-300 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 mt-2"
          >
            <span>{loading ? 'Creating Account...' : 'Complete Registration'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className={`text-center text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          <span>Already registered?</span>{' '}
          <Link to="/login" className="font-semibold text-sky-400 hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};