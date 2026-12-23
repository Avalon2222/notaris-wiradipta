import assert from "node:assert/strict";
import { test } from "node:test";
import { answer, guessLang } from "../src/lib/chat/engine.ts";
import type { Card, Turn } from "../src/lib/chat/engine.ts";
import { cardFacts, knowledge, readModelText, reply, systemPrompt } from "../src/lib/chat/model.ts";

const today = "2026-12-23";
const ask = (text: string, lang: "id" | "en" = "id") => answer([{ role: "user", text }], lang, today);
const card = <K extends Card["kind"]>(cards: Card[], kind: K) => cards.find((item) => item.kind === kind) as Extract<Card, { kind: K }> | undefined;

test("pertanyaan biaya dijawab dengan angka dari mesin hitung", () => {
  const result = ask("Biaya jual beli rumah 2,45 miliar di Jakarta");
  assert.equal(result.topic, "cost");
  const input = card(result.cards, "cost")?.input;
  assert.ok(input && input.kind === "jualbeli");
  assert.equal(input.price, 2_450_000_000);
  assert.equal(input.region, "dkj");
  assert.ok(result.text.includes("pembeli Rp110.050.000"));
  assert.ok(result.text.includes("penjual Rp61.250.000"));
});

test("kota di luar Jakarta memakai batas nasional, hibah ke anak dikenali", () => {
  const result = ask("biaya hibah rumah 800 juta dari ayah ke anak di Bandung");
  const input = card(result.cards, "cost")?.input;
  assert.ok(input && input.kind === "hibah");
  assert.equal(input.region, "nasional");
  assert.equal(input.family, true);
  assert.ok(result.text.includes("Rp36.050.000"));
});

test("angka susulan memakai jenis transaksi dari pertanyaan sebelumnya", () => {
  const turns: Turn[] = [
    { role: "user", text: "biaya jual beli rumah 1 miliar di Jakarta" },
    { role: "bot", text: ask("biaya jual beli rumah 1 miliar di Jakarta").text },
    { role: "user", text: "kalau 3 miliar?" },
  ];
  const input = card(answer(turns, "id", today).cards, "cost")?.input;
  assert.ok(input && input.kind === "jualbeli");
  assert.equal(input.price, 3_000_000_000);
});

test("daftar dokumen menyesuaikan keadaan yang disebut", () => {
  const result = ask("dokumen apa untuk jual beli rumah, penjual sudah cerai");
  const docs = card(result.cards, "docs");
  assert.equal(docs?.service, "ajb");
  assert.equal(docs?.answers.penjual, "cerai");
  assert.ok(/\d+ dokumen/.test(result.text));
});

test("pertanyaan lama waktu tidak dianggap pertanyaan biaya", () => {
  const result = ask("berapa lama balik nama?");
  assert.equal(result.topic, "time");
  assert.equal(card(result.cards, "cost"), undefined);
  assert.ok(result.text.includes("minggu"));
});

test("nomor berkas dan kode verifikasi langsung diperiksa", () => {
  const file = ask("cek berkas NW-2612-0147");
  assert.equal(card(file.cards, "file")?.code, "NW-2612-0147");
  assert.ok(file.text.includes("tahap 5 dari 7"));
  assert.ok(ask("berkas NW-9999-0001 sudah sampai mana").text.length > 0);

  const proof = ask("cek CN-0147-2612-U5");
  assert.equal(card(proof.cards, "verify")?.code, "CN-0147-2612-U5");
  assert.equal(proof.fixed, true);
  assert.ok(proof.text.includes("berlaku"));
  const typo = ask("cek CN-0147-2612-XX");
  assert.equal(typo.cards.length, 0);
  assert.ok(typo.text.includes("angka kontrol"));
});

test("asisten jujur soal status situs dan tidak memberi pendapat hukum", () => {
  const real = ask("apakah kantor ini asli?");
  assert.equal(real.fixed, true);
  assert.ok(real.text.includes("proyek konsep"));
  const dispute = ask("tetangga saya menyerobot tanah, saya harus gugat?");
  assert.equal(dispute.fixed, true);
  assert.ok(dispute.text.includes("tidak dapat memberi pendapat hukum"));
  assert.equal(card(dispute.cards, "link")?.href, "#janji");
  const remote = ask("bisa tanda tangan lewat zoom?");
  assert.equal(remote.fixed, true);
  assert.ok(remote.text.startsWith("Belum bisa"));
});

test("pertanyaan berbahasa Inggris dijawab dalam bahasa Inggris", () => {
  assert.equal(guessLang("what documents do I need?", "id"), "en");
  assert.equal(guessLang("dokumen apa saja yang perlu saya bawa?", "en"), "id");
  const result = ask("what documents do I need to set up a company?");
  assert.equal(card(result.cards, "docs")?.service, "pt");
  assert.ok(result.text.startsWith("Setting up a company"));
});

test("istilah dijelaskan dari kamus", () => {
  const result = ask("apa beda legalisasi dan waarmerking?");
  assert.ok(/legalisasi/i.test(result.text) && /waarmerking/i.test(result.text));
  assert.ok(ask("apa itu covernote?").text.toLowerCase().includes("covernote"));
});

test("pertanyaan di luar topik dijawab dengan arahan, bukan karangan", () => {
  const result = ask("siapa presiden pertama?");
  assert.ok(result.text.length > 0);
  assert.equal(card(result.cards, "cost"), undefined);
  assert.equal(card(result.cards, "docs"), undefined);
});

test("kalimat dari model bahasa ditolak kalau berlebihan atau memuat angka asing", () => {
  const cost = ask("Biaya jual beli rumah 2,45 miliar di Jakarta");
  const good = "Untuk jual beli Rp2,45 miliar, pembeli menanggung Rp110.050.000 dan penjual Rp61.250.000.";
  assert.equal(readModelText(good, cost, today), good);
  assert.equal(readModelText("Kami notaris terbaik, pembeli menanggung Rp110.050.000.", cost, today), null);
  assert.equal(readModelText("Pembeli menanggung Rp99.000.000.", cost, today), null);
  assert.equal(readModelText("", cost, today), null);
});

test("bahan untuk model bahasa memuat fakta kartu dan pengetahuan kantor", () => {
  const cost = ask("Biaya jual beli rumah 2,45 miliar di Jakarta");
  assert.ok(cardFacts(cost.cards, today).includes("110.050.000"));
  assert.ok(knowledge().length > 400);
  const prompt = systemPrompt("id", cost, today);
  assert.ok(prompt.includes("110.050.000"));
  assert.ok(prompt.length < 9000, String(prompt.length));
});

test("tanpa kunci model bahasa, jawaban mesin dipakai apa adanya", async () => {
  const turns: Turn[] = [{ role: "user", text: "cek berkas NW-2612-0147" }];
  const result = await reply(turns, "id", today, undefined);
  assert.equal(result.mode, "quick");
  assert.equal(result.text, answer(turns, "id", today).text);
});
