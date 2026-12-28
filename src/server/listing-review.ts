import { z } from "zod";

// Treat missing, malformed or ambiguous evidence as unknown, never as a default grade or price.
const text = (max: number) => z.string().trim().max(max).catch("");
const amount = z
  .union([z.number(), z.string().regex(/^\d+(?:\.\d{1,2})?$/)])
  .transform(Number)
  .pipe(z.number().min(0.01).max(99999999.99))
  .transform((n) => Number(n.toFixed(2)))
  .nullable()
  .catch(null);
const grade = z
  .union([z.literal(4), z.literal(6), z.literal(8)])
  .nullable()
  .catch(null);
const observation = z.object({
  kind: z.enum(["phone", "other", "unclear"]).catch("unclear"),
  brand: text(70),
  brand_source: z.enum(["logo", "print"]).nullable().catch(null),
  model: text(80),
  model_print: text(100),
  size: text(32),
  size_print: text(50),
  color: text(40),
  color_source: z.enum(["print", "clear"]).nullable().catch(null),
  condition: grade,
});
const proposal = observation.extend({
  category: text(50),
  product_type: text(70),
  description: text(2000),
  analysis: text(1500),
  sale: amount,
  rent: amount,
  // An unexpected, over-specific title is only used as a risk signal.
  title: text(160),
});

const normalize = (s: string) =>
  s.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const invalid =
  /^(?:unknown|not visible|none|null|n\/?a|belirsiz|bilinmiyor|okunmuyor|yok|görünmüyor|-+)$/iu;
function agree(a: string, b: string) {
  return a && !invalid.test(a) && normalize(a) === normalize(b) ? a : "";
}
function printed(a: string, b: string, first: string, second: string) {
  const value = agree(a, b);
  return value && agree(value, first) && agree(value, second) ? value : "";
}
const phonePattern =
  /iphone|smart\s*phone|mobile phone|mobiltelefon|cep telefonu|akıllı telefon|смартфон|スマートフォン|手机/i;
const uncertainShade =
  /black|gr[ae]y|silver|graphite|midnight|siyah|gri|gümüş|füme|antrasit|schwarz|grau|noir|gris|negro|ч[её]рн|серый|黒|灰|黑|ブラック|グレー/iu;
const protectedText =
  /\d|[₺$€]|\b(?:pro|max|ultra|plus|mini|gb|tb|mah|imei)\b/i;
function contains(s: string, needle: string) {
  const token = normalize(needle);
  if (!token) return false;
  const value = normalize(s);
  return token.length <= 2
    ? value.split(/[^\p{L}\p{N}]+/u).includes(token)
    : value.includes(token);
}

// The second pass sees the image alone. Agreement is a filter, not a guarantee of accuracy.
export function reviewListing(
  first: unknown,
  second: unknown,
  categories: readonly string[],
) {
  const a = proposal.parse(first),
    b = observation.parse(second);
  const empty = {
    category: "",
    product_type: "",
    brand: "",
    model: "",
    color: "",
    size: "",
    title: "",
    description: "",
    analysis: "",
    sale: null,
    rent: null,
    condition: null,
  };
  const phone =
    a.kind === "phone" ||
    b.kind === "phone" ||
    [a.title, a.product_type, a.model, b.model].some((s) =>
      phonePattern.test(s),
    );
  const brand = a.brand_source && b.brand_source ? agree(a.brand, b.brand) : "";
  if (
    phone &&
    (a.kind === "unclear" || b.kind === "unclear" || a.kind !== b.kind)
  ) {
    return { ...empty, review: "unclear" as const };
  }
  if (phone) {
    // Even two matching guesses cannot certify a phone variant, finish, storage or value.
    // Do not forward free-form strings that might contain those same guesses.
    return {
      ...empty,
      review: "phone" as const,
      category: "Elektronik",
      brand:
        /^(apple|samsung|xiaomi|google|huawei|motorola|oppo|honor|vivo|nokia|oneplus|realme|sony|nothing|redmi|poco)$/i.test(
          brand,
        )
          ? brand
          : "",
    };
  }
  if (
    a.kind === "unclear" ||
    b.kind === "unclear" ||
    !categories.includes(a.category) ||
    !a.product_type
  )
    return { ...empty, review: "unclear" as const };

  const brandConflict = !!(a.brand && b.brand && !agree(a.brand, b.brand));
  if (brandConflict) return { ...empty, review: "unclear" as const };
  const model = printed(a.model, b.model, a.model_print, b.model_print);
  const size = printed(a.size, b.size, a.size_print, b.size_print);
  const sameColor = agree(a.color, b.color);
  const color =
    a.color_source &&
    b.color_source &&
    (!uncertainShade.test(sameColor) ||
      (a.color_source === "print" && b.color_source === "print"))
      ? sameColor
      : "";
  const condition = a.condition === b.condition ? a.condition : null;

  // Never let rejected guesses back in through narrative fields.
  const identifiers = [
    a.brand,
    b.brand,
    a.model,
    b.model,
    a.color,
    b.color,
    a.size,
    b.size,
  ];
  const safeText = (s: string) =>
    protectedText.test(s) ||
    phonePattern.test(s) ||
    uncertainShade.test(s) ||
    identifiers.some((v) => contains(s, v))
      ? ""
      : s;
  const product_type = safeText(a.product_type);
  if (!product_type) return { ...empty, review: "unclear" as const };
  const priced =
    !!model || (a.category !== "Elektronik" && !a.model && !b.model);
  return {
    review: "item" as const,
    category: a.category,
    product_type,
    brand,
    model,
    color,
    size,
    condition,
    title: [brand, model, product_type].filter(Boolean).join(" ").slice(0, 100),
    description: safeText(a.description),
    analysis: safeText(a.analysis),
    sale: priced ? a.sale : null,
    rent: priced ? a.rent : null,
  };
}

const fullGrade = z
  .union([
    z.literal(4),
    z.literal(6),
    z.literal(8),
    z.literal(9),
    z.literal(10),
    z.string().regex(/^(?:4|6|8|9|10)$/).transform(Number),
  ])
  .nullable()
  .catch(null);

const smartProposal = z.object({
  kind: z.enum(["phone", "other", "unclear"]).catch("other"),
  category: text(50),
  product_type: text(70),
  brand: text(70),
  model: text(80),
  color: text(40),
  size: text(32),
  title: text(100),
  description: text(2000),
  analysis: text(1500),
  condition: fullGrade,
  sale: amount,
  rent: amount,
});

const clean = (s: string) => (s && !invalid.test(s) ? s.trim() : "");

export function parseListingObservation(
  raw: unknown,
  categories: readonly string[],
) {
  const a = smartProposal.parse(raw);
  const empty = {
    category: "",
    product_type: "",
    brand: "",
    model: "",
    color: "",
    size: "",
    title: "",
    description: "",
    analysis: "",
    sale: null,
    rent: null,
    condition: null,
  };
  const brand = clean(a.brand);
  const model = clean(a.model);
  const color = clean(a.color);
  const size = clean(a.size);
  const isPhone =
    a.kind === "phone" ||
    [a.title, a.product_type, a.model].some((s) => phonePattern.test(s));
  const category = categories.includes(a.category)
    ? a.category
    : isPhone
      ? "Elektronik"
      : "";
  const product_type =
    clean(a.product_type) || (isPhone ? "Cep telefonu" : "");
  if (a.kind === "unclear" && !brand && !model && !product_type) {
    return { ...empty, review: "unclear" as const };
  }
  const finalCategory = category || "Diğer";
  const finalType = product_type || clean(a.title) || "Ürün";
  const builtTitle =
    clean(a.title) ||
    [brand, model, finalType].filter(Boolean).join(" ").slice(0, 100);
  return {
    review: "item" as const,
    category: finalCategory,
    product_type: finalType,
    brand,
    model,
    color,
    size,
    condition: a.condition,
    title: builtTitle.slice(0, 100),
    description: clean(a.description),
    analysis: clean(a.analysis),
    sale: a.sale,
    rent: a.rent,
  };
}
