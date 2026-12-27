import Market from "@/components/Market";
import { Account } from "@/components/Account";
import "./account.css";
export const metadata = {
  title: "Hesabım | Vitrin Kampüs",
  robots: { index: false },
};
export default function Page() {
  return <Market page="Hesabım" editor={<Account />} />;
}
