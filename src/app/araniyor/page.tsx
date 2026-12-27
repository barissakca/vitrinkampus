import Market from "@/components/Market";
import Wanted from "./Wanted";
export const metadata = {
  title: "Aranıyor | Vitrin Kampüs",
  robots: { index: false },
};
export default function Page() {
  return <Market page="Aranıyor" editor={<Wanted />} />;
}
