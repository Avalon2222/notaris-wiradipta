import type { Lang } from "./types.ts";

const locale = (lang: Lang) => (lang === "en" ? "en-US" : "id-ID");

export const num = (value: number, lang: Lang, digits = 0): string =>
  new Intl.NumberFormat(locale(lang), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);

/** Rupiah lengkap: Rp2.450.000.000 atau Rp2,450,000,000. */
export const rupiah = (value: number, lang: Lang): string => `Rp${num(Math.round(value), lang)}`;

/** Rupiah ringkas: Rp2,45 miliar, Rp750 juta. */
export function rupiahShort(value: number, lang: Lang): string {
  const units: [number, string, string][] = [
    [1e12, "triliun", "trillion"],
    [1e9, "miliar", "billion"],
    [1e6, "juta", "million"],
  ];
  for (const [size, id, en] of units) {
    if (value >= size) {
      const scaled = value / size;
      const digits = Number.isInteger(scaled) ? 0 : Number.isInteger(scaled * 10) ? 1 : 2;
      return `Rp${num(scaled, lang, digits)} ${lang === "en" ? en : id}`;
    }
  }
  return rupiah(value, lang);
}

const AMOUNT = /(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3}){2,}|\d+(?:[.,]\d+)?)\s*(triliun|trillion|miliar|milyar|billion|m\b|juta|jt|million|ribu|rb|thousand|k\b)?/g;

/**
 * Membaca semua nominal uang dari kalimat bebas: "1,5 miliar", "750 juta", "Rp2.450.000.000", "2 M".
 * Angka kecil tanpa satuan (misalnya luas atau jumlah orang) tidak dianggap uang.
 */
export function parseAmounts(text: string): number[] {
  // Luas tanah seperti "180 m2" atau "180 meter" bukan nominal.
  const clean = text.toLowerCase().replace(/\d+(?:[.,]\d+)?\s*(?:m2|m²|meter|m persegi|sqm|sq m|square)/g, " ");
  const found: number[] = [];
  for (const match of clean.matchAll(AMOUNT)) {
    const digits = match[1]!;
    const word = match[2];
    let value: number;
    if (/^\d{1,3}(?:[.,]\d{3}){2,}$/.test(digits)) value = Number(digits.replace(/[.,]/g, ""));
    else if (word) {
      const scale = /triliun|trillion/.test(word) ? 1e12 : /miliar|milyar|billion|^m$/.test(word) ? 1e9 : /juta|jt|million/.test(word) ? 1e6 : 1e3;
      value = Number(digits.replace(",", ".")) * scale;
    } else if (/^\d{7,}$/.test(digits)) value = Number(digits);
    else continue;
    if (Number.isFinite(value) && value >= 1000) found.push(Math.round(value));
  }
  return found;
}

/** Nominal pertama di dalam kalimat, atau null kalau tidak ada. */
export const parseAmount = (text: string): number | null => parseAmounts(text)[0] ?? null;

/** Tanggal kalender di zona WIB dalam bentuk YYYY-MM-DD. */
export function wibDay(date: Date = new Date()): string {
  return new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

/** Menit sejak tengah malam di zona WIB. */
export function wibMinutes(date: Date = new Date()): number {
  const shifted = new Date(date.getTime() + 7 * 3600_000);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

export const dayIndex = (day: string): number => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

export function addDays(day: string, amount: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + amount * 86_400_000).toISOString().slice(0, 10);
}

export const isDay = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(`${text}T00:00:00Z`)) && addDays(text, 0) === text;

/** 0 = Minggu, 6 = Sabtu. */
export const weekday = (day: string): number => new Date(`${day}T00:00:00Z`).getUTCDay();

export const isWorkday = (day: string): boolean => weekday(day) !== 0 && weekday(day) !== 6;

/** Menambah atau mengurangi hari kerja (Senin sampai Jumat). */
export function addWorkdays(day: string, amount: number): string {
  let current = day;
  let left = Math.abs(amount);
  const step = amount < 0 ? -1 : 1;
  while (left > 0) {
    current = addDays(current, step);
    if (isWorkday(current)) left -= 1;
  }
  return current;
}

export function dateLabel(day: string, lang: Lang, style: "short" | "long" = "short"): string {
  const options: Intl.DateTimeFormatOptions = style === "long" ? { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" } : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" };
  return new Intl.DateTimeFormat(locale(lang), options).format(new Date(`${day}T00:00:00Z`));
}

/** Selisih hari yang enak dibaca: "hari ini", "3 hari lagi", "5 hari lalu". */
export function relativeDay(day: string, today: string, lang: Lang): string {
  const gap = dayIndex(day) - dayIndex(today);
  if (gap === 0) return lang === "en" ? "today" : "hari ini";
  if (gap > 0) return lang === "en" ? `in ${gap} day${gap > 1 ? "s" : ""}` : `${gap} hari lagi`;
  return lang === "en" ? `${-gap} day${gap < -1 ? "s" : ""} ago` : `${-gap} hari lalu`;
}

/** Angka acak yang selalu sama untuk teks yang sama, 0 sampai mendekati 1. */
export function seeded(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  return ((hash >>> 0) % 100_000) / 100_000;
}
