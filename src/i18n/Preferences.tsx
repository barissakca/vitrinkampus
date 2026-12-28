"use client";
import { createContext, useContext, useState, useEffect, useMemo } from "react";
import { Globe2, Moon, Sun, ChevronDown } from "lucide-react";
import {
  locales,
  languages,
  languageTag,
  type Theme,
  type Locale,
} from "./locales";
import messages from "./strings.json";
import samples from "./samples.json";
const demoWords: Record<string, string[]> = samples;
const words: Record<string, string[]> = messages;
function remember(key: string, value: string) {
  document.cookie =
    key +
    "=" +
    value +
    "; Path=/; Max-Age=31536000; SameSite=Lax" +
    (location.protocol === "https:" ? "; Secure" : "");
}
function formatters(lang: Locale) {
  const index = locales.indexOf(lang);
  const sample = (value: string) =>
    lang === "tr" || !Object.hasOwn(demoWords, value)
      ? value
      : demoWords[value][index];
  const locale = languageTag(lang);
  const t = (key: string) =>
    lang === "tr" || !Object.hasOwn(words, key) ? key : words[key][index];
  const errorText = (key: string) =>
    lang === "tr" || Object.hasOwn(words, key)
      ? t(key)
      : t("İşlem tamamlanamadı. Lütfen bilgileri kontrol edip tekrar deneyin.");
  const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const dates = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return {
    lang,
    locale,
    t,
    sample,
    errorText,
    money: (n: number) => numbers.format(Number(n)) + " ₺",
    date: (iso: string) => (iso ? dates.format(new Date(iso)) : ""),
  };
}
type Settings = ReturnType<typeof formatters> & {
  theme: Theme;
  changeLanguage: (v: Locale) => void;
  toggle: () => void;
};
const Preferences = createContext<Settings>(null!);
export const useLanguage = () => useContext(Preferences);
export function PreferenceProvider({
  children,
  initialLang,
  initialTheme,
}: {
  children: React.ReactNode;
  initialLang: Locale;
  initialTheme: Theme;
}) {
  const [lang, setLang] = useState(initialLang),
    [theme, setTheme] = useState(initialTheme);
  const formats = useMemo(() => formatters(lang), [lang]);
  useEffect(() => {
    document.documentElement.lang = formats.locale;
  }, [formats]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const changeLanguage = (v: Locale) => {
    remember("vk-language", v);
    setLang(v);
  };
  const toggle = () => {
    const next = theme === "light" ? "dark" : "light";
    remember("vk-theme-v2", next);
    setTheme(next);
  };
  return (
    <Preferences.Provider value={{ ...formats, theme, changeLanguage, toggle }}>
      {children}
    </Preferences.Provider>
  );
}
export function Appearance() {
  const { lang, t, theme, changeLanguage, toggle } = useLanguage();
  const title = t(theme === "light" ? "Koyu mod" : "Açık mod");
  return (
    <div className="appearance">
      <button
        type="button"
        className="switchMode"
        title={title}
        aria-label={title}
        onClick={toggle}
      >
        {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
      </button>
      <label className="language">
        <Globe2 size={17} />
        <b>{lang.toUpperCase()}</b>
        <ChevronDown size={14} />
        <select
          aria-label={t("Dil")}
          title={t("Dil")}
          value={lang}
          onChange={(e) => changeLanguage(e.target.value as Locale)}
        >
          {Object.entries(languages).map(([id, name]) => (
            <option key={id} value={id} lang={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
