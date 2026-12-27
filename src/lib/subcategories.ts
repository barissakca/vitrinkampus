export const popularCategories = [
  "Erkek Ayakkabı",
  "Kadın Ayakkabı",
  "Kulaklık",
  "Bilgisayar",
  "Klavye",
  "Mouse",
  "Erkek Pantolon",
  "Kadın Pantolon",
  "Fotoğraf makinesi",
  "Hesap Makinesi",
  "Ders kitabı",
  "Masa lambası",
  "Erkek Sweatshirt",
  "Kadın Sweatshirt",
  "Sırt Çantası",
  "Termos",
  "French Press",
  "Akustik gitar",
  "Erkek Mont",
  "Kadın Çanta",
  "Bisiklet",
  "Çadır",
  "Basketbol Topu",
  "Yoga Matı",
];

export const subcategories: Record<string, string[]> = {
  Giyim: [
    "Erkek Ayakkabı",
    "Kadın Ayakkabı",
    "Erkek Pantolon",
    "Kadın Pantolon",
    "Erkek Sweatshirt",
    "Kadın Sweatshirt",
    "Erkek Mont",
    "Kadın Çanta",
    "Sırt Çantası",
  ],
  Elektronik: [
    "Kulaklık",
    "Bilgisayar",
    "Fotoğraf makinesi",
    "Hesap Makinesi",
    "Klavye",
    "Mouse",
  ],
  "Ev & Yaşam": ["Masa lambası", "Termos", "French Press"],
  "Spor & Kamp": ["Çadır", "Basketbol Topu", "Yoga Matı"],
  Ulaşım: ["Bisiklet"],
  Kitap: ["Ders kitabı"],
  Müzik: ["Akustik gitar"],
  Diğer: [],
};
export function canonicalType(value: string) {
  const key = value.trim().toLocaleLowerCase("tr-TR");
  return (
    popularCategories.find((type) => type.toLocaleLowerCase("tr-TR") === key) ??
    value.trim()
  );
}
