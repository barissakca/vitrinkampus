export const locales = [
  "en",
  "de",
  "fr",
  "es",
  "ru",
  "ja",
  "zh",
  "tr",
] as const;
export type Locale = (typeof locales)[number];
export const languages: Record<Locale, string> = {
  tr: "Türkçe",
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  ru: "Русский",
  ja: "日本語",
  zh: "简体中文",
};
export const validLocale = (lang?: string): Locale =>
  locales.find((v) => v === lang) ?? "tr";
export const languageTag = (lang: Locale) => (lang === "zh" ? "zh-Hans" : lang);
export type Theme = "dark" | "light";
// Demo listing IDs can change between runs. Only bundled photos use these paths.
export function isSampleListing(item: { media: string[] }) {
  return /^\/(?:[0-9]|1[0-9]|2[0-3])\.webp$/.test(item.media[0]);
}
