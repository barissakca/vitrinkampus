import Market from "@/components/Market";
export const metadata = { title: "Satıcı profili | Vitrin Kampüs" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Market page="Satıcı" id={(await params).id} />;
}
