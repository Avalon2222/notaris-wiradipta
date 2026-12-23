import { officeAddress, site } from "../data/site.ts";
import { serviceById } from "../data/services.ts";
import { addDays, dateLabel, isWorkday, seeded, weekday, wibDay, wibMinutes } from "./format.ts";
import type { Lang, Text } from "./types.ts";

export type Mode = "kantor" | "luar" | "daring";

export const modes: { id: Mode; name: Text; note: Text }[] = [
  { id: "kantor", name: { id: "Di kantor", en: "At the office" }, note: { id: "Konsultasi atau tanda tangan akta di kantor.", en: "Consultation or deed signing at the office." } },
  { id: "luar", name: { id: "Di luar kantor", en: "Off-site" }, note: { id: "Notaris datang ke rumah, kantor, atau bank, selama masih dalam wilayah jabatan.", en: "The notary comes to your home, office or bank, within the area of office." } },
  { id: "daring", name: { id: "Konsultasi daring", en: "Online consultation" }, note: { id: "Hanya untuk konsultasi dan cek dokumen. Tanda tangan akta tetap tatap muka.", en: "For consultation and document review only. Deeds are still signed in person." } },
];

export type Slot = { time: string; free: boolean };

const weekdaySlots = ["09:00", "10:00", "11:00", "13:30", "14:30", "15:30"];
const saturdaySlots = ["09:00", "10:00", "11:00"];

/** Hari yang bisa dipesan: 12 hari buka berikutnya, Minggu libur. */
export function bookableDays(now: Date = new Date(), count = 12): string[] {
  const days: string[] = [];
  let day = wibDay(now);
  // Setelah jam tutup, hari ini tidak ditawarkan lagi.
  if (wibMinutes(now) >= 15 * 60) day = addDays(day, 1);
  while (days.length < count) {
    if (weekday(day) !== 0) days.push(day);
    day = addDays(day, 1);
  }
  return days;
}

/** Jam yang tersedia pada satu hari. Ketersediaannya simulasi, tetapi tetap sama untuk hari yang sama. */
export function slotsFor(day: string, now: Date = new Date()): Slot[] {
  const today = wibDay(now);
  const minutes = wibMinutes(now);
  const times = weekday(day) === 6 ? saturdaySlots : isWorkday(day) ? weekdaySlots : [];
  return times.map((time) => {
    const [hour, minute] = time.split(":").map(Number) as [number, number];
    const passed = day < today || (day === today && hour * 60 + minute <= minutes + 60);
    const taken = seeded(`${day}|${time}`) < 0.42;
    return { time, free: !passed && !taken };
  });
}

export type Booking = { service: string; mode: Mode; day: string; time: string; name: string; note: string };

export function bookingProblem(booking: Booking, now: Date = new Date()): "layanan" | "nama" | "jam" | null {
  if (!serviceById(booking.service) && booking.service !== "konsultasi") return "layanan";
  if (booking.name.trim().length < 2) return "nama";
  const slot = slotsFor(booking.day, now).find((item) => item.time === booking.time);
  if (!slot || !slot.free) return "jam";
  return null;
}

const serviceLabel = (id: string, lang: Lang): string => serviceById(id)?.name[lang] ?? (lang === "en" ? "General consultation" : "Konsultasi umum");

/** Pesan janji temu yang siap dikirim lewat WhatsApp. */
export function bookingMessage(booking: Booking, lang: Lang): string {
  const mode = modes.find((item) => item.id === booking.mode)!;
  const lines =
    lang === "en"
      ? [
          `Hello ${site.name}, I would like to book an appointment.`,
          "",
          `Name: ${booking.name.trim()}`,
          `Matter: ${serviceLabel(booking.service, lang)}`,
          `Time: ${dateLabel(booking.day, lang, "long")}, ${booking.time} WIB`,
          `Place: ${mode.name.en}`,
        ]
      : [
          `Halo ${site.name}, saya ingin membuat janji temu.`,
          "",
          `Nama: ${booking.name.trim()}`,
          `Keperluan: ${serviceLabel(booking.service, lang)}`,
          `Waktu: ${dateLabel(booking.day, lang, "long")}, pukul ${booking.time} WIB`,
          `Tempat: ${mode.name.id}`,
        ];
  if (booking.note.trim()) lines.push(`${lang === "en" ? "Note" : "Catatan"}: ${booking.note.trim()}`);
  return lines.join("\n");
}

export const whatsappLink = (text: string): string => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;

const stamp = (day: string, time: string): string => `${day.replace(/-/g, "")}T${time.replace(":", "")}00`;

/** Berkas kalender (.ics) untuk janji temu, satu jam, zona waktu Jakarta. */
export function bookingCalendar(booking: Booking, lang: Lang): string {
  const [hour, minute] = booking.time.split(":").map(Number) as [number, number];
  const end = `${String(hour + 1).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const escape = (text: string) => text.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
  const mode = modes.find((item) => item.id === booking.mode)!;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Notaris Wiradipta//Janji Temu//ID",
    "BEGIN:VEVENT",
    `UID:${stamp(booking.day, booking.time)}-${booking.service}@notaris-wiradipta`,
    `DTSTAMP:${stamp(booking.day, booking.time)}`,
    `DTSTART;TZID=Asia/Jakarta:${stamp(booking.day, booking.time)}`,
    `DTEND;TZID=Asia/Jakarta:${stamp(booking.day, end)}`,
    `SUMMARY:${escape(`${site.name}: ${serviceLabel(booking.service, lang)}`)}`,
    `LOCATION:${escape(booking.mode === "kantor" ? officeAddress : mode.name[lang])}`,
    `DESCRIPTION:${escape(lang === "en" ? "Bring your ID and the documents on your checklist." : "Bawa KTP dan dokumen sesuai daftar.")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
