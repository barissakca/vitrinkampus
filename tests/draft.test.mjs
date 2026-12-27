import test from "node:test";
import assert from "node:assert/strict";
import { emptyDraft, fields, updateDraft } from "../src/app/ilan-ver/draft.ts";

const photo = updateDraft(emptyDraft, {
  type: "cover",
  media: ["1.jpg", "2.jpg"],
});
const result = {
  type: "hint",
  key: "1.jpg|2.jpg",
  hint: {
    title: "Hesap makinesi",
    brand: "Casio",
    condition: 9,
    sale: 400,
    analysis: "Tuşları kontrol edin.",
    owner: "other",
  },
};

test("Manuel alanlar korunur, analiz ve ek alanlar ilana kopyalanmaz", () => {
  const input = updateDraft(photo, {
    type: "edit",
    field: "title",
    value: "fx-82MS",
  });
  const suggested = updateDraft(input, result);
  const data = fields(suggested);
  assert.equal(data.title, "fx-82MS");
  assert.equal(data.condition, "9");
  assert.equal(data.sale, "400");
  assert.ok(!Object.hasOwn(data, "analysis") && !Object.hasOwn(data, "owner"));
  const edited = updateDraft(suggested, {
    type: "edit",
    field: "sale",
    value: "350",
  });
  assert.equal(
    fields(updateDraft(edited, { ...result, hint: null })).sale,
    "350",
  );
});
test("Fotoğraf kümesi değişince önceki öneriler ve geç gelen analizler kaldırılır", () => {
  const withHint = updateDraft(photo, result);
  const same = updateDraft(withHint, {
    type: "cover",
    media: ["2.jpg", "1.jpg", "3.mp4"],
  });
  assert.equal(fields(same).brand, "Casio");
  const next = updateDraft(withHint, {
    type: "cover",
    media: ["1.jpg"],
  });
  assert.equal(fields(next).brand, "");
  assert.equal(updateDraft(next, result).hint, null);
});
