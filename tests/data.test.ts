import assert from "node:assert/strict";
import { test } from "node:test";
import { faq } from "../src/data/faq.ts";
import { flows, issued, samples } from "../src/data/files.ts";
import { findTerms, glossary, termsIn } from "../src/data/glossary.ts";
import { groups, partyName, serviceById, services } from "../src/data/services.ts";
import { site } from "../src/data/site.ts";
import { captions, chapterNames } from "../src/data/story.ts";
import { chapters } from "../src/film/timeline.ts";
import type { Text } from "../src/lib/types.ts";

const filled = (text: Text) => text.id.trim().length > 0 && text.en.trim().length > 0;

test("setiap layanan lengkap dalam dua bahasa", () => {
  assert.equal(services.length, 19);
  assert.equal(new Set(services.map((service) => service.id)).size, services.length);
  for (const service of services) {
    assert.ok(groups.some((group) => group.id === service.group), service.id);
    for (const text of [service.name, service.short, service.who, service.time, ...service.steps, ...service.costs]) assert.ok(filled(text), service.id);
    assert.ok(service.steps.length >= 3 && service.costs.length >= 1 && service.basis.length >= 1 && service.keys.length >= 3, service.id);
    assert.ok(service.docs.length >= 3, service.id);
  }
  for (const group of groups) assert.ok(services.some((service) => service.group === group.id), group.id);
});

test("akta tanah dibuat PPAT, akta lain dibuat notaris", () => {
  for (const id of ["ajb", "hibah", "apht"]) assert.equal(serviceById(id)?.role, "ppat", id);
  for (const id of ["pt", "wasiat", "kawin", "fidusia"]) assert.equal(serviceById(id)?.role, "notaris", id);
});

test("syarat dokumen hanya merujuk pertanyaan dan pilihan yang ada", () => {
  for (const service of services) {
    const asks = new Map(service.asks.map((ask) => [ask.id, ask.options.map((option) => option.id)]));
    assert.equal(asks.size, service.asks.length, service.id);
    for (const ask of service.asks) assert.ok(ask.options.length >= 2 && filled(ask.ask) && ask.options.every((option) => filled(option.label)), `${service.id}:${ask.id}`);
    assert.equal(new Set(service.docs.map((doc) => doc.id)).size, service.docs.length, service.id);
    for (const doc of service.docs) {
      assert.ok(filled(doc.text) && (!doc.note || filled(doc.note)) && partyName[doc.party], `${service.id}:${doc.id}`);
      for (const [ask, allowed] of Object.entries(doc.when ?? {})) {
        assert.ok(asks.has(ask), `${service.id}:${doc.id}:${ask}`);
        for (const option of allowed) assert.ok(asks.get(ask)!.includes(option), `${service.id}:${doc.id}:${ask}=${option}`);
      }
    }
  }
});

test("berkas dan dokumen contoh merujuk alur dan layanan yang ada", () => {
  for (const sample of samples) {
    assert.ok(flows[sample.flow], sample.code);
    assert.ok(serviceById(sample.service), sample.code);
    assert.match(sample.code, /^NW-\d{4}-\d{4}$/);
    // Nama pihak pada berkas contoh selalu disamarkan.
    assert.ok(sample.parties.includes("*"), sample.code);
  }
  for (const flow of Object.values(flows)) {
    assert.equal(flow.at(-1)!.days, 0);
    assert.ok(flow.every((stage) => filled(stage.name) && filled(stage.note) && stage.days >= 0));
  }
  assert.equal(new Set(issued.map((item) => item.code)).size, issued.length);
  for (const item of issued) assert.match(item.code, /^(CN|LG|WM|SA)-\d{4}-\d{4}$/);
});

test("kamus dan tanya jawab", () => {
  assert.ok(glossary.length >= 30);
  assert.equal(new Set(glossary.map((term) => term.id)).size, glossary.length);
  assert.ok(glossary.every((term) => filled(term.means)));
  assert.equal(findTerms("covernote")[0]?.term.toLowerCase(), "covernote");
  assert.equal(findTerms("").length, glossary.length);
  assert.deepEqual(termsIn("apa beda legalisasi dan waarmerking?").map((term) => term.id).sort(), ["legalisasi", "waarmerking"]);
  assert.ok(faq.length >= 8 && faq.every((item) => filled(item.q) && filled(item.a)));
});

test("isi situs bersifat informasi, tanpa kalimat promosi", () => {
  // Kode etik notaris melarang promosi diri: tidak ada klaim terbaik, termurah, tercepat, atau jaminan hasil.
  const banned = /\b(terbaik|termurah|tercepat|terpercaya|nomor satu|no\. ?1|dijamin|garansi|best|cheapest|fastest|guaranteed|number one)\b/i;
  const texts: Text[] = [
    ...services.flatMap((service) => [service.name, service.short, service.who, service.time, ...service.steps, ...service.costs]),
    ...faq.flatMap((item) => [item.q, item.a]),
    ...glossary.map((term) => term.means),
    ...captions.flatMap((caption) => [caption.kicker, caption.title, caption.body, ...(caption.ticks ?? []).map((tick) => tick.text)]),
    site.tagline,
  ];
  for (const text of texts) {
    assert.ok(!banned.test(text.id), text.id);
    assert.ok(!banned.test(text.en), text.en);
  }
});

test("keterangan adegan berurutan dan tiap babak punya nama", () => {
  for (const chapter of chapters) assert.ok(filled(chapterNames[chapter.id]), chapter.id);
  let previous = 0;
  for (const caption of captions) {
    const [a, b, c, d] = caption.band;
    assert.ok(0 < a && a < b && b < c && c < d && d < 1, caption.id);
    // Dua keterangan tidak pernah tampil penuh bersamaan.
    assert.ok(b >= previous, caption.id);
    previous = c;
    for (const tick of caption.ticks ?? []) assert.ok(tick.at > a && tick.at < c, `${caption.id}:${tick.text.id}`);
    assert.ok(filled(caption.title) && filled(caption.body) && filled(caption.alt) && caption.still.startsWith("/film/"), caption.id);
  }
});

test("identitas kantor ditandai sebagai contoh", () => {
  assert.equal(site.official, false);
  assert.equal(site.whatsapp, "");
  assert.ok(site.email.endsWith(".example"));
  assert.ok(site.studio.url.startsWith("https://adfa-stones.vercel.app"));
});
