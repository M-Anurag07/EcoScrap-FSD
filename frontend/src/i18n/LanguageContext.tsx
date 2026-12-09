import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppLang, TRANSLATIONS } from './translations';

export type AppTheme = 'dark' | 'light';

interface LanguageContextType {
  lang: AppLang;
  hasChosenLanguage: boolean;
  selectLanguage: (l: AppLang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  theme: AppTheme;
  toggleTheme: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function applyGooglePageLanguage(targetLang: AppLang): void {
  if (targetLang === 'en') {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname}`;
    const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (combo && combo.value !== 'en') {
      combo.value = 'en';
      combo.dispatchEvent(new Event('change'));
    }
    return;
  }

  document.cookie = `googtrans=/en/${targetLang}; path=/`;
  document.cookie = `googtrans=/en/${targetLang}; path=/; domain=${window.location.hostname}`;

  let attempts = 0;
  const triggerCombo = () => {
    const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (combo) {
      combo.value = targetLang;
      combo.dispatchEvent(new Event('change'));
    } else if (attempts < 15) {
      attempts++;
      setTimeout(triggerCombo, 200);
    }
  };
  triggerCombo();
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const saved = localStorage.getItem('ecoscrap_lang') as AppLang | null;
  const [lang, setLang] = useState<AppLang>(saved || 'en');
  const [hasChosenLanguage, setHasChosenLanguage] = useState<boolean>(Boolean(saved));

  const savedTheme = (localStorage.getItem('ecoscrap_theme') as AppTheme | null) || 'dark';
  const [theme, setTheme] = useState<AppTheme>(savedTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ecoscrap_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (lang !== 'en') {
      applyGooglePageLanguage(lang);
    }
  }, [lang]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const selectLanguage = (l: AppLang) => {
    localStorage.setItem('ecoscrap_lang', l);
    setLang(l);
    setHasChosenLanguage(true);
    applyGooglePageLanguage(l);
  };

  const t = (key: string, vars?: Record<string, string | number>): string => {
    const fallbackStrings: Record<string, string> = {
      col_summary: 'You have {count} scrap lots tracked with an estimated gross value of ₹{value}.',
      kpi_verified_handovers: '{count} verified handovers',
    };
    let text = TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallbackStrings[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return text;
  };

  return (
    <LanguageContext.Provider value={{ lang, hasChosenLanguage, selectLanguage, t, theme, toggleTheme }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};