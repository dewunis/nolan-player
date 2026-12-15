import fr from "./lang/fr.json";
import en from "./lang/en.json";
import frUi from "./lang/fr-ui.json";
import enUi from "./lang/en-ui.json";
import frExtra from "./lang/fr-extra.json";
import enExtra from "./lang/en-extra.json";

type TranslationShape<T> = {
  [K in keyof T]: T[K] extends Record<string, unknown>
    ? TranslationShape<T[K]>
    : string;
};

export const resources = {
  fr: { ...fr, ui: frUi, extra: frExtra },
  en: { ...en, ui: enUi, extra: enExtra },
} as const satisfies Record<
  "fr" | "en",
  TranslationShape<typeof fr> & {
    ui: TranslationShape<typeof frUi>;
    extra: TranslationShape<typeof frExtra>;
  }
>;

export type SupportedLanguage = keyof typeof resources;
export type TranslationResources = typeof fr;
