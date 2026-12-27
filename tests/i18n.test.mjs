import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import {
  locales,
  languages,
  validLocale,
  languageTag,
} from "../src/i18n/locales.ts";
import words from "../src/i18n/strings.json" with { type: "json" };
import samples from "../src/i18n/samples.json" with { type: "json" };
import questions from "../src/i18n/faq.json" with { type: "json" };
import policies from "../src/i18n/policies.json" with { type: "json" };

test("Sekiz dil, varsayılan Türkçe ve basitleştirilmiş Çince", () => {
  assert.deepEqual(locales, ["en", "de", "fr", "es", "ru", "ja", "zh", "tr"]);
  assert.deepEqual(Object.keys(languages).sort(), [...locales].sort());
  assert.equal(validLocale("unknown"), "tr");
  assert.equal(validLocale(), "tr");
  assert.equal(languageTag("zh"), "zh-Hans");
});

test("Arayüz ve örnek ilan sözlüklerinde eksik çeviri yok", () => {
  for (const source of [words, samples]) {
    for (const [key, values] of Object.entries(source)) {
      assert.equal(values.length, locales.length - 1, key);
      assert.ok(
        values.every((v) => v.trim()),
        key,
      );
    }
  }
  const files = readdirSync("src/components")
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => "src/components/" + f);
  for (const f of [...files, "src/app/ilan-ver/Publish.tsx"]) {
    const text = readFileSync(f, "utf8");
    for (const match of text.matchAll(/\btr\(\s*"([^"]+)"\s*,?\s*\)/g)) {
      assert.ok(Object.hasOwn(words, match[1]), f + " " + match[1]);
    }
  }
});

test("Çevrilen dillerin tümünde SSS ve üç politika özeti var", () => {
  for (const lang of locales.filter((x) => x !== "tr")) {
    assert.equal(questions[lang].length, 13);
    for (const kind of ["cookies", "terms", "privacy"]) {
      assert.equal(policies[lang][kind].length, 3);
    }
    for (const [heading, text] of [
      ...questions[lang],
      ...Object.values(policies[lang]).flat(),
    ]) {
      assert.ok(heading.trim() && text.trim(), lang);
    }
  }
});
