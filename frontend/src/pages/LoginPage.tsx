import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail, Recycle, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n/LanguageContext";

const UNSEEN_REGISTERED_EMAILS_KEY = "ecoscrap_registered_unseen_emails";
const FIRST_LOGIN_TOUR_EMAIL_KEY = "ecoscrap_first_login_tour_email";

function formatLoginError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "Sign in failed.");
  if (/signal is aborted|aborted without reason|abort|timed out|timeout/i.test(raw)) {
    return "The server took too long to respond or cancelled the request (the backend may be waking up). Please wait a few seconds and click Sign In again.";
  }
  return raw;
}

function consumeFirstLoginEligibility(email: string): boolean {
  try {
    const normalized = email.trim().toLowerCase();
    const raw = localStorage.getItem(UNSEEN_REGISTERED_EMAILS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed.map((e) => String(e).toLowerCase()) : [];

    if (list.includes(normalized)) {
      const remaining = list.filter((e) => e !== normalized);
      localStorage.setItem(UNSEEN_REGISTERED_EMAILS_KEY, JSON.stringify(remaining));
      localStorage.setItem(FIRST_LOGIN_TOUR_EMAIL_KEY, normalized);
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { theme } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isDark = theme === "dark";

  const justRegistered = searchParams.get("registered") === "1";
  const prefilledEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleDemoLogin = (role: "collector" | "recycler" | "admin") => {
    setError("");
    localStorage.removeItem(FIRST_LOGIN_TOUR_EMAIL_KEY);
    localStorage.setItem("ecoscrap_is_demo", "true");
    localStorage.setItem("ecoscrap_demo_role", role);

    window.dispatchEvent(
      new CustomEvent("ecoscrap:start-demo-tour", { detail: { role } })
    );

    if (role === "recycler") navigate("/recycler");
    else if (role === "admin") navigate("/admin");
    else navigate("/collector");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      await login(normalizedEmail, password);

      localStorage.removeItem("ecoscrap_is_demo");
      sessionStorage.removeItem("ecoscrap_is_demo");

      const isFirstLoginAfterRegister = consumeFirstLoginEligibility(normalizedEmail);
      if (isFirstLoginAfterRegister) {
        window.dispatchEvent(
          new CustomEvent("ecoscrap:start-first-login-tour", {
            detail: { email: normalizedEmail },
          })
        );
      } else {
        localStorage.removeItem(FIRST_LOGIN_TOUR_EMAIL_KEY);
      }

      navigate("/collector");
    } catch (err: unknown) {
      setError(formatLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors ${
        isDark ? "bg-[#090E17]" : "bg-[#F4F7FB]"
      }`}
    >
      <div
        className={`max-w-md w-full space-y-6 p-8 rounded-3xl border shadow-2xl ${
          isDark
            ? "bg-[#111827] border-sky-400/30 text-slate-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 flex items-center justify-center mx-auto shadow-md mb-3">
            <Recycle className="w-7 h-7" />
          </div>
          <h2
            className={`text-2xl font-bold tracking-tight ${
              isDark ? "text-white" : "text-slate-900"
            }`}
          >
            Welcome to EcoScrap AI
          </h2>
          <p
            className={`text-xs mt-1 ${
              isDark ? "text-slate-400" : "text-slate-500"
            }`}
          >
            Sign in to access your e-waste marketplace dashboard
          </p>
        </div>

        {justRegistered && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-start gap-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>
              Account created successfully! Sign in below to launch your first-time guided tour.
            </span>
          </div>
        )}

        <div
          className={`p-4 rounded-2xl border space-y-2.5 ${
            isDark
              ? "bg-emerald-950/30 border-emerald-700/40"
              : "bg-emerald-50/70 border-emerald-200"
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Instant Demo Logins (No password needed)</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemoLogin("collector")}
              className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
            >
              Collector
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin("recycler")}
              className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
            >
              Recycler
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin("admin")}
              className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-start gap-2 text-xs text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              className={`block text-xs font-semibold mb-1 ${
                isDark ? "text-slate-300" : "text-slate-700"
              }`}
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label
              className={`block text-xs font-semibold mb-1 ${
                isDark ? "text-slate-300" : "text-slate-700"
              }`}
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{loading ? "Signing In..." : "Sign In"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div
          className={`text-center text-xs ${
            isDark ? "text-slate-400" : "text-slate-500"
          }`}
        >
          <span>Don&apos;t have an account yet?</span>{" "}
          <Link to="/register" className="font-semibold text-emerald-400 hover:underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
};