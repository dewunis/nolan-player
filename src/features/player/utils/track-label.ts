import type { MediaTrack } from "@/core/player/types";

const languageAliases: Record<string, string> = {
  fre: "fr",
  fra: "fr",
  eng: "en",
  spa: "es",
  ger: "de",
  deu: "de",
  ita: "it",
  por: "pt",
  ara: "ar",
  rus: "ru",
  chi: "zh",
  zho: "zh",
  jpn: "ja",
  kor: "ko",
  hin: "hi",
  tur: "tr",
  dut: "nl",
  nld: "nl",
};

export function getLanguageName(
  language: string | null,
  locale = "fr",
): string | null {
  if (!language?.trim()) {
    return null;
  }

  const normalized = language.trim().toLowerCase().replace(/_/g, "-");

  if (normalized === "und" || normalized === "unknown") {
    return null;
  }

  const code = languageAliases[normalized] ?? normalized;

  try {
    const displayNames = new Intl.DisplayNames([locale], {
      type: "language",
      fallback: "none",
    });

    const name = displayNames.of(code);

    if (name) {
      return name.charAt(0).toUpperCase() + name.slice(1);
    }
  } catch {
    // Keep the original language code.
  }

  return language.trim();
}

export function getTrackLabel(track: MediaTrack, locale = "fr"): string {
  const title = track.title?.trim();

  if (title) {
    return title;
  }

  const language = getLanguageName(track.language, locale);

  if (language) {
    return language;
  }

  return track.trackType === "audio"
    ? `Audio ${track.id}`
    : `Sous-titre ${track.id}`;
}

export function getTrackDescription(track: MediaTrack, locale = "fr"): string {
  const details: string[] = [];

  const language = getLanguageName(track.language, locale);

  const label = getTrackLabel(track, locale);

  if (language && language !== label) {
    details.push(language);
  }

  if (track.codec) {
    details.push(track.codec.toUpperCase());
  }

  if (track.forced) {
    details.push("Forcé");
  }

  if (track.external) {
    details.push("Externe");
  }

  return details.join(" · ");
}
