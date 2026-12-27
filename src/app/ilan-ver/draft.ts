export const emptyFields = {
  title: "",
  description: "",
  category: "",
  condition: "",
  brand: "",
  model: "",
  product_type: "",
  color: "",
  size: "",
  sale: "",
  rent: "",
};
export type Fields = typeof emptyFields;
export type Hint = Omit<Fields, "condition" | "sale" | "rent"> & {
  condition: number | null;
  sale: number | null;
  rent: number | null;
  review: "phone" | "item" | "unclear";
  analysis: string;
};
export type Draft = {
  manual: Partial<Fields>;
  hint: Hint | null;
  media: string[];
};
export const emptyDraft: Draft = { manual: {}, hint: null, media: [] };
export function photoKey(media: string[]) {
  return media
    .filter((p) => p.endsWith(".jpg"))
    .sort()
    .join("|");
}
export type Edit =
  | { type: "edit"; field: keyof Fields; value: string }
  | { type: "cover"; media: string[] }
  | { type: "hint"; key: string; hint: Hint | null };

export function updateDraft(state: Draft, action: Edit): Draft {
  switch (action.type) {
    case "edit":
      return {
        ...state,
        manual: { ...state.manual, [action.field]: action.value },
      };
    case "cover":
      return {
        ...state,
        media: action.media,
        hint:
          photoKey(state.media) === photoKey(action.media) ? state.hint : null,
      };
    case "hint":
      return action.key === photoKey(state.media)
        ? { ...state, hint: action.hint }
        : state;
  }
}
// Keep user input separate so changing the cover or removing suggestions never discards edits.
export function fields({ hint, manual }: Draft, tr = (s: string) => s): Fields {
  const out = { ...emptyFields };
  if (hint) {
    for (const k of Object.keys(out) as (keyof Fields)[])
      out[k] = String(hint[k] ?? "");
    const n = hint.condition;
    out.condition = n ? String(n >= 8 ? n : n >= 5 ? 6 : 4) : "";
    if (hint.review === "phone") out.product_type = tr("Cep telefonu");
  }
  const merged = { ...out, ...manual };
  if (hint && (hint.review === "phone" || hint.review === "item")) {
    const identity = [merged.brand, merged.model, merged.product_type]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(" ");
    if (manual.title === undefined)
      merged.title = identity.length <= 100 ? identity : merged.product_type;
    if (hint.review === "phone" && manual.description === undefined) {
      merged.description = [
        merged.product_type,
        merged.brand,
        merged.model,
        merged.color,
      ]
        .filter(Boolean)
        .join(" · ");
    }
    if (priceInvalidated(hint, manual)) {
      merged.sale = manual.sale ?? "";
      merged.rent = manual.rent ?? "";
    }
  }
  return merged;
}

export function priceInvalidated(hint: Hint, manual: Partial<Fields>) {
  return (
    ["brand", "model", "category", "product_type", "condition"] as const
  ).some((k) => manual[k] !== undefined && manual[k] !== String(hint[k] ?? ""));
}
