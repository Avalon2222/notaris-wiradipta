import { partyName, serviceById, services } from "../data/services.ts";
import type { Doc, Party, Service } from "../data/services.ts";
import type { Lang } from "./types.ts";

export type Answers = Record<string, string>;
export type ChecklistGroup = { party: Party; items: Doc[] };

/** Jawaban awal: pilihan pertama dari tiap pertanyaan. */
export function defaults(service: Service): Answers {
  return Object.fromEntries(service.asks.map((ask) => [ask.id, ask.options[0]!.id]));
}

/** Melengkapi dan membersihkan jawaban, supaya hanya pilihan yang dikenal yang dipakai. */
export function settle(service: Service, answers: Answers = {}): Answers {
  const base = defaults(service);
  for (const ask of service.asks) {
    const picked = answers[ask.id];
    if (picked && ask.options.some((option) => option.id === picked)) base[ask.id] = picked;
  }
  return base;
}

/** Daftar dokumen yang berlaku untuk jawaban tertentu, dikelompokkan per pihak. */
export function checklist(service: Service, answers: Answers = {}): ChecklistGroup[] {
  const settled = settle(service, answers);
  const groups: ChecklistGroup[] = [];
  for (const doc of service.docs) {
    const fits = !doc.when || Object.entries(doc.when).every(([ask, allowed]) => allowed.includes(settled[ask] ?? ""));
    if (!fits) continue;
    const group = groups.find((item) => item.party === doc.party);
    if (group) group.items.push(doc);
    else groups.push({ party: doc.party, items: [doc] });
  }
  return groups;
}

export const countDocs = (groups: ChecklistGroup[]): number => groups.reduce((sum, group) => sum + group.items.length, 0);

/** Kunci penyimpanan centang untuk satu dokumen. */
export const tickKey = (service: string, doc: string): string => `${service}:${doc}`;

/** Daftar dokumen dalam bentuk teks, untuk disalin atau dikirim lewat WhatsApp. */
export function checklistText(service: Service, answers: Answers, lang: Lang, ticked: ReadonlySet<string> = new Set()): string {
  const groups = checklist(service, answers);
  const lines = [lang === "en" ? `Document checklist: ${service.name.en}` : `Daftar dokumen: ${service.name.id}`, ""];
  for (const group of groups) {
    lines.push(`${partyName[group.party][lang]}:`);
    for (const doc of group.items) lines.push(`${ticked.has(tickKey(service.id, doc.id)) ? "[x]" : "[ ]"} ${doc.text[lang]}`);
    lines.push("");
  }
  lines.push(lang === "en" ? "Bring the originals when signing. Extra documents may be requested after review." : "Dokumen asli dibawa saat tanda tangan. Dokumen tambahan dapat diminta setelah pemeriksaan.");
  return lines.join("\n");
}

/** Membaca pilihan layanan dan jawaban dari alamat halaman. */
export function fromQuery(query: URLSearchParams): { service: Service; answers: Answers } | null {
  const service = serviceById(query.get("layanan") ?? "");
  if (!service) return null;
  const answers: Answers = {};
  for (const ask of service.asks) {
    const value = query.get(ask.id);
    if (value) answers[ask.id] = value;
  }
  return { service, answers: settle(service, answers) };
}

export function toQuery(service: Service, answers: Answers): string {
  const query = new URLSearchParams({ layanan: service.id });
  const base = defaults(service);
  for (const [ask, value] of Object.entries(settle(service, answers))) if (base[ask] !== value) query.set(ask, value);
  return query.toString();
}

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Mencari layanan dari kalimat bebas, misalnya "mau beli rumah pakai KPR".
 * Kata kunci tiap layanan diberi bobot lebih besar daripada kata di nama dan ringkasannya.
 */
export function rankServices(query: string, lang: Lang = "id"): { service: Service; score: number }[] {
  const text = plain(query);
  const words = text.split(" ").filter((word) => word.length > 1);
  return services
    .map((service) => {
      let score = 0;
      for (const key of service.keys) {
        const needle = plain(key);
        if (needle.includes(" ") ? text.includes(needle) : words.includes(needle)) score += needle.includes(" ") ? 5 : 4;
        else if (needle.length > 3 && words.some((word) => word.length > 3 && (needle.startsWith(word) || word.startsWith(needle)))) score += 2;
      }
      const body = plain(`${service.name[lang]} ${service.short[lang]}`);
      for (const word of words) if (word.length > 2 && body.includes(word)) score += 1;
      return { service, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function findServices(query: string, lang: Lang = "id"): Service[] {
  if (!plain(query)) return services;
  return rankServices(query, lang).map((item) => item.service);
}
