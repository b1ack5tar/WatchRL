import React, { useState } from 'react';
import { I18nContext, type Locale } from './context';
import { en } from './en';
import { zh } from './zh';

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh')) {
      return 'zh';
    }
    return 'zh';
  });

  const value = {
    locale,
    setLocale,
    toggleLocale: () => setLocale((prev) => (prev === 'zh' ? 'en' : 'zh')),
    t: locale === 'zh' ? zh : en,
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};
