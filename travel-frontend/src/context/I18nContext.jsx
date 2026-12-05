import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

const STORAGE_KEY = "trippulse-lang";

const MESSAGES = {
  en: {
    "nav.home": "Home",
    "nav.explore": "Explore",
    "nav.plan": "Plan",
    "nav.compare": "Compare",
    "nav.saved": "Saved",
    "nav.chat": "AI Chat",
    "nav.login": "Login",
    "nav.start": "Start Trip",
    "hero.cta": "Craft My Itinerary",
    "hero.surprise": "Surprise Me",
    "server.waking": "Waking up the server (up to a minute on first visit)...",
  },
  hi: {
    "nav.home": "होम",
    "nav.explore": "खोजें",
    "nav.plan": "योजना",
    "nav.compare": "तुलना",
    "nav.saved": "सहेजे गए",
    "nav.chat": "एआई चैट",
    "nav.login": "लॉगिन",
    "nav.start": "यात्रा शुरू करें",
    "hero.cta": "मेरी यात्रा बनाएं",
    "hero.surprise": "सरप्राइज ट्रिप",
    "server.waking": "सर्वर शुरू हो रहा है (पहली बार में 1 मिनट लग सकता है)...",
  },
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  });

  const setLang = useCallback((next) => {
    const valid = next === "hi" ? "hi" : "en";
    setLangState(valid);
    try {
      localStorage.setItem(STORAGE_KEY, valid);
      document.documentElement.lang = valid;
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (key, fallback) => MESSAGES[lang]?.[key] || MESSAGES.en[key] || fallback || key,
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
