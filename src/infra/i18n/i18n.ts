import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { resources } from "./resources";

const STORAGE_KEY = "nolan-player-language";

function detectLanguage() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "fr" || stored === "en") return stored;
  return navigator.language.toLowerCase().startsWith("en") ? "en" : "fr";
}

void i18n.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: "fr",
  defaultNS: "common",
  ns: [
    "common",
    "navigation",
    "settings",
    "home",
    "search",
    "player",
    "content",
    "errors",
    "ui",
    "extra",
  ],
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on("languageChanged", (language) => {
  localStorage.setItem(STORAGE_KEY, language.startsWith("en") ? "en" : "fr");
  document.documentElement.lang = language.startsWith("en") ? "en" : "fr";
});

export default i18n;
