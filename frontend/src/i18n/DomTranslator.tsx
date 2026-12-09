import React, { useEffect } from 'react';
import { useLanguage } from './LanguageContext';

export const DomTranslator: React.FC = () => {
  const { lang } = useLanguage();

  useEffect(() => {
    // Protect language dropdowns and brand mark from double-translation
    document.querySelectorAll('select[aria-label*="Language"]').forEach((el) => {
      el.classList.add('notranslate');
    });
  }, [lang]);

  return null;
};