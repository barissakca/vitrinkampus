import test from "node:test";
import assert from "node:assert/strict";
import { reviewListing } from "../src/server/listing-review.ts";
import { emptyDraft, fields, updateDraft } from "../src/app/ilan-ver/draft.ts";

const phone = {
  kind: "phone",
  brand: "Apple",
  brand_source: "logo",
  model: "iPhone 14 Pro",
  model_print: "iPhone 14 Pro",
  color: "Gri",
  color_source: "clear",
  size: "256 GB",
  condition: 10,
  sale: 40000,
  rent: 2000,
  category: "Elektronik",
  product_type: "iPhone 14 Pro",
  title: "iPhone 14 Pro gri",
  description: "Gri iPhone 14 Pro",
  analysis: "14 Pro, gri, 256 GB",
};
const calculator = {
  kind: "other",
  brand: "Casio",
  brand_source: "print",
  model: "fx-82MS",
  model_print: "fx-82MS",
  color: "Mavi",
  color_source: "clear",
  product_type: "Bilimsel hesap makinesi",
  category: "Elektronik",
  description: "Kapaklı bilimsel hesap makinesi.",
  analysis: "Tuşların işlevini kontrol et.",
  condition: 8,
  sale: 550,
  rent: 20,
};
const review = (a, b) => reviewListing(a, b, ["Elektronik", "Giyim"]);

test("İki okuma da 14 Pro ve gri dese bile telefonun sürümü, fiyatı ve rengi önerilmez", () => {
  const hint = review(phone, phone);
  assert.equal(hint.review, "phone");
  assert.doesNotMatch(JSON.stringify(hint), /14|pro\b|gri|256/i);
  assert.equal(hint.sale, null);
  assert.equal(hint.rent, null);
  assert.equal(hint.condition, null);
  let state = { ...emptyDraft, hint };
  assert.equal(fields(state).condition, "");
  assert.equal(fields(state).sale, "");
  assert.equal(fields(state).color, "");
  for (const [field, value] of [
    ["model", "iPhone 15"],
    ["color", "Siyah"],
  ]) {
    state = updateDraft(state, { type: "edit", field, value });
  }
  assert.match(fields(state).title, /iPhone 15/);
  assert.match(fields(state).description, /iPhone 15 · Siyah/);
  state = updateDraft(state, {
    type: "edit",
    field: "title",
    value: "Kendi başlığım",
  });
  assert.equal(fields(state).title, "Kendi başlığım");
});

test("Etiketi iki okumada da eşleşen ürün için model ve fiyat korunur", () => {
  const hint = review(calculator, { ...calculator, model_print: "FX-82MS" });
  assert.equal(hint.model, "fx-82MS");
  assert.equal(hint.sale, 550);
  assert.equal(hint.color, "Mavi");
  assert.equal(hint.title, "Casio fx-82MS Bilimsel hesap makinesi");
  const edited = fields({ ...emptyDraft, hint, manual: { model: "fx-991EX" } });
  assert.equal(edited.sale, "");
  assert.doesNotMatch(edited.title, /82MS/);
});
test("Aynı tahmin, yazı kanıtı olmadığında yeterli değildir", () => {
  const result = review(calculator, { ...calculator, model_print: "" });
  assert.equal(result.model, "");
  assert.equal(result.sale, null);
  assert.equal(result.rent, null);
});
test("Çelişen model ve renk açıklamaya sızmaz, kondisyon varsayılmaz", () => {
  const result = review(
    { ...calculator, description: "Casio fx-82MS", analysis: "Mavi renk" },
    {
      ...calculator,
      model: "fx-991EX",
      model_print: "fx-991EX",
      color: "Siyah",
      condition: 6,
    },
  );
  assert.equal(result.model, "");
  assert.equal(result.color, "");
  assert.equal(result.condition, null);
  assert.equal(result.sale, null);
  assert.doesNotMatch(JSON.stringify(result), /fx-|Mavi|Siyah/);
});
test("Yansıma riski olan koyu ton, tek ürün seçilememesi ve marka çelişkisi", () => {
  const dark = { ...calculator, color: "Gri" };
  assert.equal(review(dark, dark).color, "");
  assert.equal(review(calculator, {}).review, "unclear");
  assert.equal(
    review(calculator, { ...calculator, brand: "Başka marka" }).review,
    "unclear",
  );
  assert.equal(review(phone, calculator).review, "unclear");
});
