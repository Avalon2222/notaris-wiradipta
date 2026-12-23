import { issued } from "../data/files.ts";
import type { IssuedSample } from "../data/files.ts";
import { addDays } from "./format.ts";
import type { Text } from "./types.ts";

/**
 * Kode verifikasi dokumen: CN-0147-2612-K7. Dua karakter terakhir adalah angka kontrol
 * dari isi kode, jadi salah ketik langsung ketahuan sebelum daftar dibuka.
 */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const KINDS = ["CN", "LG", "WM", "SA"] as const;

export const kindName: Record<IssuedSample["kind"], Text> = {
  covernote: { id: "Covernote", en: "Covernote" },
  legalisasi: { id: "Legalisasi", en: "Legalisation" },
  waarmerking: { id: "Waarmerking", en: "Registered private document" },
  salinan: { id: "Salinan akta", en: "Copy of a deed" },
};

export function checksum(body: string): string {
  let hash = 7;
  for (const char of body.replace(/[^A-Z0-9]/g, "")) hash = (hash * 31 + char.charCodeAt(0)) % 1024;
  return ALPHABET[hash >> 5]! + ALPHABET[hash & 31]!;
}

/** Kode lengkap yang dicetak pada dokumen. */
export const fullCode = (body: string): string => `${body}-${checksum(body)}`;

export type VerifyResult =
  | { status: "format"; reason: "bentuk" | "kontrol" }
  | { status: "kosong"; code: string }
  | { status: "berlaku" | "berakhir" | "dicabut"; code: string; item: IssuedSample; issuedOn: string; until: string | null };

export function normalizeVerify(text: string): string | null {
  const match = text.toUpperCase().match(/\b(CN|LG|WM|SA)[-\s]?(\d{4})[-\s]?(\d{4})[-\s]?([A-Z2-9]{2})\b/);
  return match ? `${match[1]}-${match[2]}-${match[3]}-${match[4]}` : null;
}

/** Memeriksa satu kode terhadap daftar dokumen yang diterbitkan kantor. */
export function verify(text: string, today: string): VerifyResult {
  const code = normalizeVerify(text);
  if (!code) return { status: "format", reason: "bentuk" };
  const body = code.slice(0, -3);
  if (!KINDS.some((kind) => body.startsWith(kind)) || checksum(body) !== code.slice(-2)) return { status: "format", reason: "kontrol" };
  const item = issued.find((entry) => entry.code === body);
  if (!item) return { status: "kosong", code };
  const issuedOn = addDays(today, -item.age);
  const until = item.valid ? addDays(issuedOn, item.valid) : null;
  if (item.revoked) return { status: "dicabut", code, item, issuedOn, until };
  if (until && until < today) return { status: "berakhir", code, item, issuedOn, until };
  return { status: "berlaku", code, item, issuedOn, until };
}

export const sampleVerifyCodes = (): string[] => issued.map((item) => fullCode(item.code));
