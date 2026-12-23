import assert from "node:assert/strict";
import { test } from "node:test";
import { serviceById, services } from "../src/data/services.ts";
import { checklist, checklistText, countDocs, defaults, findServices, fromQuery, rankServices, settle, tickKey, toQuery } from "../src/lib/checklist.ts";

const ajb = serviceById("ajb")!;
const texts = (answers = {}) => checklist(ajb, answers).flatMap((group) => group.items.map((doc) => doc.text.id));

test("jawaban awal memakai pilihan pertama, dan pilihan asing diabaikan", () => {
  assert.deepEqual(settle(ajb, { penjual: "tidak-ada", kpr: "ya" }), { ...defaults(ajb), kpr: "ya" });
});

test("daftar jual beli menyesuaikan keadaan", () => {
  assert.equal(countDocs(checklist(ajb)), 13);
  assert.ok(texts().some((text) => text.includes("IMB")));
  assert.ok(!texts({ bangunan: "tidak" }).some((text) => text.includes("IMB")));
  assert.ok(texts().some((text) => text.includes("pasangan")));
  assert.ok(!texts({ penjual: "lajang" }).some((text) => text.includes("KTP pasangan")));
  assert.ok(texts({ penjual: "cerai" }).some((text) => /cerai/i.test(text)));
  assert.ok(countDocs(checklist(ajb, { kpr: "ya" })) > 13);
});

test("dokumen dikelompokkan per pihak tanpa kelompok kosong", () => {
  for (const service of services) {
    const groups = checklist(service);
    assert.ok(groups.length > 0, service.id);
    for (const group of groups) assert.ok(group.items.length > 0, `${service.id}:${group.party}`);
    assert.equal(new Set(groups.map((group) => group.party)).size, groups.length, service.id);
  }
});

test("tautan berbagi hanya memuat jawaban yang berbeda dari awal", () => {
  assert.equal(toQuery(ajb, {}), "layanan=ajb");
  const query = toQuery(ajb, { penjual: "cerai", kpr: "ya" });
  const back = fromQuery(new URLSearchParams(query));
  assert.equal(back?.service.id, "ajb");
  assert.deepEqual(back?.answers, settle(ajb, { penjual: "cerai", kpr: "ya" }));
  assert.equal(fromQuery(new URLSearchParams("layanan=tidak-ada")), null);
});

test("teks daftar memuat centang yang sudah dibuat", () => {
  const first = checklist(ajb)[0]!.items[0]!;
  const text = checklistText(ajb, {}, "id", new Set([tickKey("ajb", first.id)]));
  assert.ok(text.startsWith("Daftar dokumen: Jual beli"));
  assert.ok(text.includes(`[x] ${first.text.id}`));
  assert.equal(text.split("[ ]").length - 1, 12);
  assert.ok(checklistText(ajb, {}, "en").startsWith("Document checklist"));
});

test("layanan ditemukan dari kalimat sehari-hari", () => {
  const top = (query: string, lang: "id" | "en" = "id") => rankServices(query, lang)[0]?.service.id;
  assert.equal(top("mau beli rumah pakai KPR"), "ajb");
  assert.equal(top("mendirikan PT"), "pt");
  assert.equal(top("pisah harta sebelum menikah"), "kawin");
  assert.equal(top("kredit sudah lunas, mau hapus hak tanggungan"), "roya");
  assert.ok(rankServices("mau jual rumah warisan").slice(0, 3).some((item) => item.service.id === "waris"));
  assert.equal(findServices("").length, services.length);
  assert.deepEqual(rankServices("zzzz qqqq"), []);
});
