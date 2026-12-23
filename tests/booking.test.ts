import assert from "node:assert/strict";
import { test } from "node:test";
import { bookableDays, bookingCalendar, bookingMessage, bookingProblem, slotsFor, whatsappLink } from "../src/lib/booking.ts";
import type { Booking } from "../src/lib/booking.ts";
import { addDays, addWorkdays, dateLabel, isDay, isWorkday, parseAmount, parseAmounts, relativeDay, rupiah, rupiahShort, weekday, wibDay } from "../src/lib/format.ts";

// Rabu, 23 Desember 2026, pukul 10.00 WIB.
const morning = new Date("2026-12-23T03:00:00Z");
// Hari yang sama, pukul 16.00 WIB: kantor hampir tutup.
const late = new Date("2026-12-23T09:00:00Z");

test("hari yang bisa dipesan: dua belas hari buka, tanpa hari Minggu", () => {
  const days = bookableDays(morning);
  assert.equal(days.length, 12);
  assert.equal(days[0], "2026-12-23");
  assert.ok(days.every((day) => weekday(day) !== 0));
  assert.deepEqual([...days].sort(), days);
  assert.equal(bookableDays(late)[0], "2026-12-24");
});

test("jam yang tersedia selalu sama untuk hari yang sama", () => {
  assert.deepEqual(slotsFor("2026-12-28", morning), slotsFor("2026-12-28", morning));
  assert.equal(slotsFor("2026-12-28", morning).length, 6);
  assert.equal(slotsFor("2026-12-26", morning).length, 3);
  assert.equal(slotsFor("2026-12-27", morning).length, 0);
  // Jam yang sudah lewat, atau kurang dari satu jam lagi, tidak ditawarkan.
  const today = slotsFor("2026-12-23", morning);
  assert.ok(today.filter((slot) => slot.time <= "11:00").every((slot) => !slot.free));
});

test("janji temu diperiksa sebelum dikirim", () => {
  const free = slotsFor("2026-12-28", morning).find((slot) => slot.free)!;
  const taken = slotsFor("2026-12-28", morning).find((slot) => !slot.free)!;
  const base: Booking = { service: "ajb", mode: "kantor", day: "2026-12-28", time: free.time, name: "Kirana", note: "" };
  assert.equal(bookingProblem(base, morning), null);
  assert.equal(bookingProblem({ ...base, service: "konsultasi" }, morning), null);
  assert.equal(bookingProblem({ ...base, service: "tidak-ada" }, morning), "layanan");
  assert.equal(bookingProblem({ ...base, name: " " }, morning), "nama");
  assert.equal(bookingProblem({ ...base, time: taken.time }, morning), "jam");
  assert.equal(bookingProblem({ ...base, time: "20:00" }, morning), "jam");
});

test("pesan WhatsApp dan berkas kalender memuat isi janji", () => {
  const booking: Booking = { service: "ajb", mode: "daring", day: "2026-12-28", time: "13:30", name: " Kirana ", note: "Sertipikat masih atas nama ayah" };
  const text = bookingMessage(booking, "id");
  assert.ok(text.includes("Nama: Kirana\n"));
  assert.ok(text.includes("Jual beli tanah & bangunan"));
  assert.ok(text.includes("Senin, 28 Desember 2026, pukul 13:30 WIB"));
  assert.ok(text.includes("Catatan: Sertipikat masih atas nama ayah"));
  assert.ok(bookingMessage(booking, "en").includes("Monday, December 28, 2026, 13:30 WIB"));
  // Tanpa nomor tujuan: WhatsApp membuka pilihan kontak milik pengunjung.
  assert.ok(whatsappLink("halo dunia").startsWith("https://wa.me/?text=halo%20dunia"));
  const ics = bookingCalendar(booking, "id");
  assert.ok(ics.includes("DTSTART;TZID=Asia/Jakarta:20261228T133000"));
  assert.ok(ics.includes("DTEND;TZID=Asia/Jakarta:20261228T143000"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR") && ics.endsWith("END:VCALENDAR"));
});

test("nominal uang terbaca dari kalimat bebas", () => {
  assert.equal(parseAmount("rumah 2,45 miliar di Jakarta"), 2_450_000_000);
  assert.equal(parseAmount("harga Rp2.450.000.000"), 2_450_000_000);
  assert.equal(parseAmount("750 juta"), 750_000_000);
  assert.equal(parseAmount("1.5 M"), 1_500_000_000);
  assert.equal(parseAmount("modal 50 jt"), 50_000_000);
  assert.deepEqual(parseAmounts("harga 2 miliar, KPR 1,5 miliar"), [2_000_000_000, 1_500_000_000]);
  // Luas tanah dan jumlah orang bukan uang.
  assert.equal(parseAmount("tanah 180 m2 untuk 3 orang"), null);
});

test("rupiah dan tanggal ditulis sesuai bahasa", () => {
  assert.equal(rupiah(110_050_000, "id"), "Rp110.050.000");
  assert.equal(rupiah(110_050_000, "en"), "Rp110,050,000");
  assert.equal(rupiahShort(2_450_000_000, "id"), "Rp2,45 miliar");
  assert.equal(rupiahShort(750_000_000, "en"), "Rp750 million");
  assert.equal(dateLabel("2027-01-05", "id"), "5 Jan 2027");
  assert.equal(relativeDay("2027-01-05", "2026-12-23", "id"), "13 hari lagi");
  assert.equal(relativeDay("2026-12-22", "2026-12-23", "en"), "1 day ago");
});

test("hari kerja melompati akhir pekan", () => {
  assert.equal(addWorkdays("2026-12-24", 1), "2026-12-25");
  assert.equal(addWorkdays("2026-12-25", 1), "2026-12-28");
  assert.equal(addWorkdays("2026-12-28", -1), "2026-12-25");
  assert.equal(addWorkdays("2026-12-23", 0), "2026-12-23");
  assert.ok(isWorkday("2026-12-23") && !isWorkday("2026-12-26") && !isWorkday("2026-12-27"));
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.ok(isDay("2026-02-28") && !isDay("2026-02-30") && !isDay("28-02-2026"));
  assert.equal(wibDay(new Date("2026-12-23T18:30:00Z")), "2026-12-24");
});
