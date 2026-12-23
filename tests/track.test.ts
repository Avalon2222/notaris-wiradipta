import assert from "node:assert/strict";
import { test } from "node:test";
import { fullCode, checksum, normalizeVerify, sampleVerifyCodes, verify } from "../src/lib/verify.ts";
import { isWorkday } from "../src/lib/format.ts";
import { normalizeCode, sampleCodes, track } from "../src/lib/track.ts";

const today = "2026-12-23";

test("nomor berkas terbaca walau ditulis longgar", () => {
  for (const text of ["NW-2612-0147", "nw 2612 0147", "tolong cek NW26120147 ya"]) assert.equal(normalizeCode(text), "NW-2612-0147", text);
  assert.equal(normalizeCode("halo"), null);
  assert.equal(track("NW-9999-0001", today), null);
});

test("berkas jual beli berumur 11 hari kerja ada di tahap kelima", () => {
  const file = track("NW-2612-0147", today)!;
  assert.equal(file.stages.length, 7);
  assert.equal(file.current, 4);
  assert.equal(file.done, false);
  assert.deepEqual(file.stages.map((stage) => stage.state), ["selesai", "selesai", "selesai", "selesai", "berjalan", "menunggu", "menunggu"]);
  assert.equal(file.finish, "2027-01-05");
  assert.ok(file.progress > 0.5 && file.progress < 1);
});

test("berkas yang sudah lewat semua tahap dinyatakan selesai", () => {
  const file = track("NW-2611-0131", today)!;
  assert.equal(file.done, true);
  assert.equal(file.progress, 1);
  assert.ok(file.stages.every((stage) => stage.state === "selesai"));
  assert.ok(file.finish <= today);
});

test("tanggal tahap berurutan dan jatuh di hari kerja", () => {
  for (const code of sampleCodes()) {
    const file = track(code, today)!;
    assert.ok(isWorkday(file.received), code);
    for (let index = 1; index < file.stages.length; index += 1) assert.equal(file.stages[index]!.start, file.stages[index - 1]!.end, code);
    assert.equal(file.stages.filter((stage) => stage.state === "berjalan").length, file.done ? 0 : 1, code);
  }
});

test("kode verifikasi: angka kontrol menangkap salah ketik", () => {
  assert.equal(fullCode("CN-0147-2612"), "CN-0147-2612-U5");
  assert.equal(checksum("CN-0147-2612"), checksum("cn 0147 2612".toUpperCase()));
  assert.equal(normalizeVerify("cn 0147 2612 u5"), "CN-0147-2612-U5");
  assert.deepEqual(verify("CN-0147-2612-U6", today), { status: "format", reason: "kontrol" });
  assert.deepEqual(verify("CN-0148-2612-U5", today), { status: "format", reason: "kontrol" });
  assert.deepEqual(verify("dokumen saya", today), { status: "format", reason: "bentuk" });
});

test("status dokumen: berlaku, habis masa berlaku, dicabut, tidak terdaftar", () => {
  const status = (body: string) => verify(fullCode(body), today).status;
  assert.equal(status("CN-0147-2612"), "berlaku");
  assert.equal(status("CN-0098-2609"), "berakhir");
  assert.equal(status("CN-0062-2607"), "dicabut");
  assert.equal(status("LG-0412-2612"), "berlaku");
  assert.equal(status("CN-0999-2612"), "kosong");
  const valid = verify(fullCode("CN-0147-2612"), today);
  assert.ok(valid.status === "berlaku" && valid.issuedOn === "2026-12-17" && valid.until === "2027-03-17");
  const open = verify(fullCode("SA-0131-2611"), today);
  assert.ok(open.status === "berlaku" && open.until === null);
  assert.equal(sampleVerifyCodes().length, 6);
});
