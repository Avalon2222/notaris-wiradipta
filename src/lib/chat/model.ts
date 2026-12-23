import { faq } from "../../data/faq.ts";
import { groups, serviceById, services } from "../../data/services.ts";
import { officeAddress, site } from "../../data/site.ts";
import { checklist, countDocs } from "../checklist.ts";
import { estimate, payerName } from "../cost.ts";
import { rupiah } from "../format.ts";
import { track } from "../track.ts";
import type { Lang } from "../types.ts";
import { verify } from "../verify.ts";
import { answer, guessLang } from "./engine.ts";
import type { Answer, Card, Turn } from "./engine.ts";

const API_URL = process.env.CHAT_API_URL || "https://api.groq.com/openai/v1/chat/completions";

/** Dicoba berurutan. Kuota dihitung per model, jadi tiap model menambah kapasitas. */
const MODELS: { id: string; extra: Record<string, unknown> }[] = [
  { id: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
  { id: "openai/gpt-oss-20b", extra: { reasoning_effort: "low" } },
  { id: "qwen/qwen3.8-27b", extra: { reasoning_effort: "none" } },
];

const DEADLINE_MS = 18_000;
const PER_CALL_MS = 10_000;

/** Pengetahuan tetap tentang kantor dan layanannya, dalam bentuk ringkas untuk model bahasa. */
export function knowledge(): string {
  const list = groups
    .map((group) => `${group.name.id}: ${services.filter((service) => service.group === group.id).map((service) => `${service.name.id} (${service.role === "ppat" ? "akta PPAT" : "akta notaris"}; ${service.time.id})`).join(" | ")}`)
    .join("\n");
  return [
    `${site.name} (${site.office}) adalah PROYEK KONSEP buatan ${site.studio.name}, bukan kantor notaris yang beroperasi. Kalau ditanya apakah kantor ini nyata, katakan terus terang bahwa ini proyek konsep dan semua data adalah contoh.`,
    `Alamat: ${officeAddress}. Jam buka: ${site.hours.weekday.id}; ${site.hours.saturday.id}. Wilayah jabatan notaris: ${site.notaryArea.id}. Daerah kerja PPAT: ${site.ppatArea.id}.`,
    `Layanan:\n${list}`,
    "Biaya: pajak (BPHTB 5% dari nilai setelah dikurangi nilai tidak kena pajak; PPh final 2,5% untuk penjual) dan PNBP mengikuti tarif pemerintah. Uang jasa dibatasi peraturan (PPAT paling banyak 1% dan menurun untuk nilai besar) dan disepakati tertulis sebelum pekerjaan dimulai. Angka pasti hanya dari simulasi di situs.",
    "Prinsip: notaris mandiri dan tidak berpihak, wajib merahasiakan isi akta, akta dibacakan dan ditandatangani langsung di hadapan notaris (tidak bisa lewat panggilan video), konsultasi boleh daring.",
    `Pertanyaan umum:\n${faq.map((item) => `${item.q.id} ${item.a.id}`).join("\n")}`,
    "Bagian halaman: #akta (perjalanan sebuah akta), #layanan, #dokumen (daftar dokumen), #biaya (simulasi biaya dan pajak), #lacak (lacak berkas), #verifikasi (cek keaslian dokumen), #janji (janji temu), #kantor (profil), #kamus (istilah).",
  ].join("\n\n");
}

/** Isi kartu dalam bentuk teks, supaya model tahu angka apa yang sedang ditampilkan. */
export function cardFacts(cards: Card[], today: string): string {
  return cards
    .map((card) => {
      if (card.kind === "cost") {
        const result = estimate(card.input);
        return `Kartu simulasi: ${result.lines.map((line) => `${line.label.id} (${payerName[line.payer].id}) ${line.amount === null ? "disepakati saat konsultasi" : rupiah(line.amount, "id")}${line.cap ? " batas atas" : ""}`).join("; ")}. Jumlah pajak dan PNBP: ${result.byPayer.map((item) => `${payerName[item.payer].id} ${rupiah(item.total, "id")}`).join("; ")}`;
      }
      if (card.kind === "docs") {
        const service = serviceById(card.service);
        return service ? `Kartu daftar dokumen ${service.name.id}: ${countDocs(checklist(service, card.answers))} dokumen` : "";
      }
      if (card.kind === "service") return `Kartu layanan: ${card.ids.map((id) => serviceById(id)?.name.id).join(", ")}`;
      if (card.kind === "file") {
        const found = track(card.code, today);
        return found ? `Kartu berkas ${card.code}: tahap ${found.current + 1} dari ${found.stages.length}, ${found.stages[found.current]!.name.id}` : "";
      }
      if (card.kind === "verify") return `Kartu verifikasi ${card.code}: ${verify(card.code, today).status}`;
      return `Tombol: ${card.label}`;
    })
    .filter(Boolean)
    .join("\n");
}

export function systemPrompt(lang: Lang, engine: Answer, today: string): string {
  return [
    `Kamu ${site.assistant}, asisten situs ${site.name}. Balas dalam ${lang === "en" ? "bahasa Inggris" : "bahasa Indonesia yang santun dan lugas (pakai Anda)"}.`,
    "Aturan: teks polos tanpa markdown, paling banyak 80 kata, langsung ke jawabannya. Jangan mengarang angka, tarif, pasal, atau tenggat: pakai hanya yang tertulis di bawah. Jangan memberi pendapat hukum atas sengketa, jangan menjanjikan hasil, dan jangan memuji kantor (tanpa kata terbaik, termurah, tepercaya). Kalau tidak tahu, katakan tidak tahu dan sarankan konsultasi.",
    engine.cards.length ? "Di bawah balasanmu akan tampil kartu berisi rinciannya, jadi cukup tulis pengantar singkat dan jangan mengulang semua angkanya." : "Tidak ada kartu yang tampil, jadi jangan menyebut kartu.",
    `PENGETAHUAN:\n${knowledge()}`,
    `JAWABAN DASAR UNTUK PESAN TERAKHIR (boleh dirapikan kalimatnya, isinya jangan diubah):\n${engine.text}\n${cardFacts(engine.cards, today)}`,
  ].join("\n\n");
}

function tidy(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/\*\*|^#+\s*|^[-*]\s+/gm, "")
    .replace(/[\u2010\u2011\u2013\u2014]/g, "-")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Janji hasil dan pujian diri tidak pantas keluar dari kantor notaris. */
const overclaim = /\b(dijamin|pasti (?:aman|menang|sah|lolos|disetujui)|terbaik|termurah|tepercaya|terpercaya|nomor satu|guarantee[ds]?|best|cheapest|most trusted|number one)\b/i;

/** Memeriksa tulisan model. Null berarti tidak layak tampil dan jawaban mesin yang dipakai. */
export function readModelText(content: string, engine: Answer, today: string): string | null {
  const text = tidy(content);
  if (text.length < 8 || text.length > 900) return null;
  if (overclaim.test(text)) return null;
  if (!engine.cards.length && /kartu|card below|di bawah ini/i.test(text)) return null;
  // Setiap angka dua digit atau lebih harus berasal dari pengetahuan atau jawaban mesin.
  const flat = (value: string) => value.replace(/(\d)[.,](?=\d{3}\b)/g, "$1");
  const known = flat(`${knowledge()}\n${engine.text}\n${cardFacts(engine.cards, today)}`);
  const numbers = flat(text).match(/\d{2,}/g) ?? [];
  if (numbers.some((value) => !known.includes(value))) return null;
  // Persen dan pasal juga harus sudah ada di sumber.
  const rates = text.match(/\d+(?:[.,]\d+)?\s*%/g) ?? [];
  if (rates.some((rate) => !known.replace(/\s/g, "").includes(rate.replace(/\s/g, "").replace(".", ",")) && !known.replace(/\s/g, "").includes(rate.replace(/\s/g, "").replace(",", ".")))) return null;
  return text;
}

/** Model yang kena batas kuota diistirahatkan sampai batasnya pulih. */
const restingUntil = new Map<string, number>();

export type Reply = Answer & { mode: "ai" | "quick" };

/**
 * Menjawab satu pesan. Hitungan dan kartu selalu dari mesin; kalau kunci model tersedia,
 * model bahasa hanya merapikan kalimat pengantarnya.
 */
export async function reply(turns: Turn[], pageLang: Lang, today: string, key: string | undefined): Promise<Reply> {
  const engine = answer(turns, pageLang, today);
  if (!key || engine.fixed) return { mode: key ? "ai" : "quick", ...engine };
  const last = [...turns].reverse().find((turn) => turn.role === "user")?.text ?? "";
  const lang = guessLang(last, pageLang);
  const log: string[] = [];
  const deadline = Date.now() + DEADLINE_MS;
  const messages = [
    { role: "system", content: systemPrompt(lang, engine, today) },
    ...turns.slice(-6).map((turn) => ({ role: turn.role === "bot" ? "assistant" : "user", content: turn.text })),
  ];
  for (const model of MODELS) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) break;
    if ((restingUntil.get(model.id) ?? 0) > Date.now()) {
      log.push(`${model.id}=resting`);
      continue;
    }
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: model.id, temperature: 0.3, max_completion_tokens: 500, messages, ...model.extra }),
        signal: AbortSignal.timeout(Math.min(PER_CALL_MS, remaining)),
      });
      if (!response.ok) {
        log.push(`${model.id}=${response.status}`);
        if (response.status === 429) restingUntil.set(model.id, Date.now() + Math.min(60, Math.max(5, Number(response.headers.get("retry-after")) || 20)) * 1000);
        if (response.status === 401 || response.status === 403) break;
        continue;
      }
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const text = readModelText(data.choices?.[0]?.message?.content ?? "", engine, today);
      log.push(`${model.id}=${text ? "ok" : "rejected"}`);
      if (text) {
        console.log(`[chat] ai ${log.join(" ")}`);
        return { mode: "ai", ...engine, text };
      }
    } catch (error) {
      log.push(`${model.id}=${error instanceof Error ? error.name : "error"}`);
    }
  }
  console.log(`[chat] quick ${log.join(" ")}`);
  return { mode: "quick", ...engine };
}
