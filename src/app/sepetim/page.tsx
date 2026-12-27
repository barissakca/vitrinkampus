import Market from "@/components/Market";
import Basket from "./Basket";
export const metadata = {
  title: "Sepetim | Vitrin Kampüs",
  robots: { index: false },
};
export default function Page() {
  return <Market page="Sepetim" editor={<Basket />} />;
}
