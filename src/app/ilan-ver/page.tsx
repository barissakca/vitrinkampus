import Publish from "./Publish";
import Market from "@/components/Market";
import "./editor.css";
export const metadata = {
  title: "İlan ver | Vitrin Kampüs",
  robots: { index: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ duzenle?: string }>;
}) {
  const { duzenle } = await searchParams;
  return <Market page="İlan ver" editor={<Publish editId={duzenle} />} />;
}
