import "@fontsource-variable/manrope";
import "./style.css";
import "./warm.css";
import "./appearance.css";
import "./storefront.css";
import "./cobalt.css";
import "./discovery.css";
import "./assist.css";
import { cookies } from "next/headers";
import { PreferenceProvider } from "@/i18n/Preferences";
import { languageTag, validLocale } from "@/i18n/locales";
import { SiteAssist } from "@/components/SiteAssist";
export const metadata = {
  title: "Vitrin Kampüs | Öğrenciden öğrenciye",
  description: "Üniversitelilere özel ikinci el satış ve kiralama pazarı.",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jar = await cookies();
  const theme = jar.get("vk-theme-v2")?.value === "light" ? "light" : "dark",
    lang = validLocale(jar.get("vk-language")?.value);
  return (
    <html lang={languageTag(lang)} data-theme={theme}>
      <body>
        <PreferenceProvider initialLang={lang} initialTheme={theme}>
          {children}
          <SiteAssist />
        </PreferenceProvider>
      </body>
    </html>
  );
}

