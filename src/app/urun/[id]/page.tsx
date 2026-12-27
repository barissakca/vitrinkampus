import Market from "@/components/Market";
export const metadata = { title: "İlan detayları | Vitrin Kampüs" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Market page="Ürün" id={(await params).id} />;
}
