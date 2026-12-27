import Market from "@/components/Market";
import Messages from "./Messages";
import "./messages.css";
export const metadata = {
  title: "Mesajlar | Vitrin Kampüs",
  robots: { index: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ilan?: string; kisi?: string }>;
}) {
  const { ilan, kisi } = await searchParams;
  return (
    <Market
      page="Mesajlar"
      editor={<Messages listing={ilan} contact={kisi} />}
    />
  );
}
