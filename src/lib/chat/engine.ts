import { termsIn } from "../../data/glossary.ts";
import { services } from "../../data/services.ts";
import type { Service } from "../../data/services.ts";
import { officeAddress, site } from "../../data/site.ts";
import { checklist, countDocs, rankServices, settle } from "../checklist.ts";
import type { Answers } from "../checklist.ts";
import { estimate, payerName, ppatCap } from "../cost.ts";
import type { CostInput, CostKind, RegionId } from "../cost.ts";
import { dateLabel, parseAmounts, rupiah, rupiahShort } from "../format.ts";
import { normalizeCode, sampleCodes, track } from "../track.ts";
import type { Lang } from "../types.ts";
import { kindName as issuedName, normalizeVerify, sampleVerifyCodes, verify } from "../verify.ts";

export type Turn = { role: "user" | "bot"; text: string };

export type Card =
  | { kind: "cost"; input: CostInput }
  | { kind: "docs"; service: string; answers: Answers }
  | { kind: "service"; ids: string[] }
  | { kind: "file"; code: string }
  | { kind: "verify"; code: string }
  | { kind: "link"; href: string; label: string; book?: string };

export type Answer = {
  text: string;
  cards: Card[];
  chips: string[];
  topic: string;
  /** Jawaban yang harus keluar persis seperti ini, tanpa ditulis ulang model bahasa. */
  fixed?: boolean;
};

const clean = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9%.,\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Menebak bahasa pesan. Kalau tidak jelas, ikut bahasa halaman. */
export function guessLang(text: string, fallback: Lang): Lang {
  const words = clean(text).split(" ");
  const english = words.filter((word) => /^(the|what|which|how|do|does|is|are|can|i|you|your|my|much|many|cost|fee|fees|tax|buy|buying|sell|selling|house|land|need|documents|track|please|hello|hi|thanks|thank|with|for|and|want|have|any|where|when|long|company|will|sign|open|hours|appointment|real)$/.test(word)).length;
  const indonesian = words.filter((word) => /^(apa|yang|berapa|bagaimana|gimana|bisa|ada|saya|aku|kami|mau|ingin|biaya|pajak|beli|jual|rumah|tanah|syarat|dokumen|lacak|tolong|halo|hai|terima|kasih|dengan|untuk|dan|butuh|perlu|punya|dimana|kapan|lama|nggak|tidak|dong|ya|buka|jam|janji|bikin|buat|itu|asli)$/.test(word)).length;
  if (english > indonesian) return "en";
  if (indonesian > english) return "id";
  return fallback;
}

const outside = /\b(bandung|surabaya|bekasi|depok|tangerang|bogor|semarang|medan|makassar|yogya\w*|jogja\w*|bali|denpasar|malang|solo|surakarta|palembang|balikpapan|batam|cirebon|karawang|cikarang|serpong|bsd|luar jakarta|outside jakarta)\b/;

function costKind(text: string): CostKind | null {
  if (/\b(pt|perseroan|company|cv)\b/.test(text) && /(diri|bikin|buat|buka|set ?up|incorporat|modal|start|register)/.test(text)) return "pt";
  if (/\bhibah|\bgift/.test(text)) return "hibah";
  if (/\bwaris|inherit|almarhum|wafat|meninggal/.test(text)) return "waris";
  const buying = /\b(jual|beli|membeli|menjual|ajb|balik nama|buy|buying|sell|selling|purchase)\b/.test(text);
  if (/\b(kpr|kredit|hak tanggungan|apht|skmht|mortgage|loan|pinjaman|agunan|jaminan)\b/.test(text) && !buying) return "kredit";
  if (buying || /\b(rumah|tanah|apartemen|ruko|kavling|house|land|property|apartment)\b/.test(text)) return "jualbeli";
  return null;
}

const wantsCost = /\b(biaya\w*|pajak\w*|bphtb|pph|pnbp|tarif\w*|honor\w*|ongkos\w*|berapa|hitung\w*|simulasi|kena|habis|total|cost|costs|fee|fees|tax|taxes|how much|calculate|estimate|price)\b/;
const wantsDocs = /\b(syarat\w*|dokumen\w*|berkas|persyaratan|perlu apa|bawa apa|butuh apa|apa saja|siapkan|disiapkan|requirements?|documents?|paperwork|what do i need|bring|checklist)\b/;
const wantsTime = /\b(berapa lama|lamanya|kapan selesai|kapan jadi|durasi|how long|duration|how many (?:days|weeks))\b/;

function costInput(kind: CostKind, text: string, amounts: number[]): CostInput | null {
  const sorted = [...amounts].sort((a, b) => b - a);
  const value = sorted[0];
  if (!value) return null;
  const region: RegionId = outside.test(text) ? "nasional" : "dkj";
  const area = text.match(/(\d+(?:[.,]\d+)?)\s*(?:m2|meter|m persegi|sqm|sq m)/);
  const landArea = area ? Number(area[1]!.replace(",", ".")) : undefined;
  const first = !/\b(kedua|ketiga|bukan pertama|second|third|not (?:my )?first)\b/.test(text);
  if (kind === "kredit") return { kind, loan: value };
  if (kind === "pt") return { kind, capital: value };
  if (kind === "waris") return { kind, price: value, region, landArea };
  if (kind === "hibah") return { kind, price: value, region, first, family: /\b(anak|orang tua|ayah|ibu|ortu|child|son|daughter|parent|father|mother)\b/.test(text), landArea };
  const loan = /\b(kpr|kredit|mortgage|loan)\b/.test(text) ? sorted[1] : undefined;
  return { kind, price: value, region, first, landArea, loan };
}

function costText(input: CostInput, lang: Lang): string {
  const result = estimate(input);
  const en = lang === "en";
  const value = input.kind === "kredit" ? input.loan : input.kind === "pt" ? input.capital : input.price;
  const head = en
    ? { jualbeli: "For a sale worth", hibah: "For a gift worth", waris: "For an inheritance worth", kredit: "For a mortgage securing", pt: "For a company with authorised capital of" }[input.kind]
    : { jualbeli: "Untuk jual beli senilai", hibah: "Untuk hibah senilai", waris: "Untuk waris senilai", kredit: "Untuk hak tanggungan senilai", pt: "Untuk PT dengan modal dasar" }[input.kind];
  const parts = result.byPayer.map((item) => `${payerName[item.payer][lang].toLowerCase()} ${rupiah(item.total, lang)}`);
  const lines = [`${head} ${rupiahShort(value, lang)}, ${en ? "the estimated taxes and official fees are" : "perkiraan pajak dan biaya resminya"}: ${parts.join(en ? "; " : "; ")}.`];
  if ("region" in input) {
    lines.push(
      input.region === "dkj"
        ? en ? "This uses Jakarta's tax-free amount." : "Hitungan ini memakai nilai tidak kena pajak Jakarta."
        : en ? "This uses the national minimum tax-free amount, as each region sets its own figure." : "Hitungan ini memakai batas minimum nasional, karena tiap daerah menetapkan angkanya sendiri.",
    );
  }
  if (input.kind === "jualbeli" || input.kind === "hibah") {
    const cap = ppatCap(input.kind === "jualbeli" ? Math.max(input.price, input.njop ?? 0) : input.price);
    const rate = String(cap.rate * 100).replace(".", en ? "." : ",");
    lines.push(en ? `The PPAT fee is capped at ${rate}% by regulation and is agreed at consultation.` : `Uang jasa PPAT dibatasi peraturan paling banyak ${rate}% dan disepakati saat konsultasi.`);
  } else lines.push(en ? "The professional fee is agreed at consultation, before work begins." : "Uang jasa disepakati saat konsultasi, sebelum pekerjaan dimulai.");
  if ("landArea" in input && !(input.landArea && input.landValue)) lines.push(en ? "Add the land area and value per m² in the simulator to include the transfer fee." : "Isi luas dan nilai tanah per m² di simulasi supaya PNBP balik nama ikut terhitung.");
  return lines.join(" ");
}

function docAnswers(service: Service, text: string): Answers {
  const answers: Answers = {};
  const marital = /\bcerai|divorc/.test(text) ? "cerai" : /\b(belum menikah|lajang|single|belum nikah|never married)\b/.test(text) ? "lajang" : /\b(janda|duda|pasangan (?:sudah )?(?:wafat|meninggal)|widow)/.test(text) ? "wafat" : null;
  for (const ask of service.asks) {
    if (ask.options.some((option) => option.id === "menikah") && marital) answers[ask.id] = marital;
    if (ask.id === "kpr" && /\b(kpr|kredit|mortgage|loan)\b/.test(text)) answers.kpr = "ya";
    if (ask.id === "bangunan" && /\b(tanah kosong|kavling|vacant|empty land)\b/.test(text)) answers.bangunan = "tidak";
    if (ask.id === "keluarga" && /\b(anak|orang tua|ayah|ibu|ortu|child|son|daughter|parent)\b/.test(text)) answers.keluarga = "ya";
    if (ask.id === "sudah" && /\b(sudah menikah|setelah menikah|postnup|already married)\b/.test(text)) answers.sudah = "ya";
    if (ask.id === "kantor" && /\bvirtual\b/.test(text)) answers.kantor = "virtual";
    if (ask.id === "kantor" && /\bsewa|rent/.test(text)) answers.kantor = "sewa";
    if (ask.id === "jenis" && /waarmerking|warmerking|pembukuan/.test(text)) answers.jenis = "waarmerking";
    if (ask.id === "jenis" && /\b(fotokopi|sesuai asli|legalisir|certified copy|copy)\b/.test(text)) answers.jenis = "salinan";
  }
  return settle(service, answers);
}

/** Layanan yang paling cocok dengan kalimat, hanya kalau kecocokannya cukup kuat. */
function pickService(text: string, lang: Lang): Service | null {
  const ranked = rankServices(text, lang);
  const top = ranked[0];
  return top && top.score >= 4 ? top.service : null;
}

const kindService: Record<CostKind, string> = { jualbeli: "ajb", hibah: "hibah", waris: "waris", kredit: "apht", pt: "pt" };

/** Tombol saran. Kalimatnya harus bisa dibaca lagi oleh mesin ini saat ditekan. */
const docsChip: Record<CostKind, [string, string]> = {
  jualbeli: ["Syarat jual beli rumah", "Documents for a house sale"],
  hibah: ["Syarat hibah", "Documents for a gift"],
  waris: ["Syarat waris", "Documents for an inheritance"],
  kredit: ["Syarat hak tanggungan", "Documents for a mortgage"],
  pt: ["Syarat pendirian PT", "Documents to set up a company"],
};
const costChip: Record<CostKind, [string, string]> = {
  jualbeli: ["Biaya jual beli rumah", "Cost of buying a house"],
  hibah: ["Biaya hibah", "Cost of a gift"],
  waris: ["Biaya waris", "Cost of an inheritance"],
  kredit: ["Biaya hak tanggungan", "Cost of a mortgage"],
  pt: ["Biaya pendirian PT", "Cost to set up a company"],
};
const shortName = (service: Service, lang: Lang) => service.name[lang].split(" (")[0]!;

const chipsFor = (lang: Lang) =>
  lang === "en"
    ? ["Cost of buying a Rp2 billion house", "Documents for a house sale", `Track ${sampleCodes()[0]}`, "What is a covernote?"]
    : ["Biaya beli rumah Rp2 miliar", "Syarat jual beli rumah", `Lacak ${sampleCodes()[0]}`, "Apa itu covernote?"];

/**
 * Mesin jawaban. Semua angka, daftar dokumen, status berkas, dan hasil verifikasi dihitung di sini
 * dari data situs, jadi tetap benar walau model bahasa tidak tersedia.
 */
export function answer(turns: Turn[], pageLang: Lang, today: string): Answer {
  const users = turns.filter((turn) => turn.role === "user");
  const raw = users.at(-1)?.text ?? "";
  const text = clean(raw);
  const lang = guessLang(raw, pageLang);
  const en = lang === "en";
  const say = (id: string, english: string) => (en ? english : id);

  // 1. Kode verifikasi dokumen.
  const verifyCode = normalizeVerify(raw);
  if (verifyCode) {
    const result = verify(verifyCode, today);
    const textOut =
      result.status === "format"
        ? say("Kode itu tidak lolos pemeriksaan angka kontrol. Coba cek lagi penulisannya di dokumen.", "That code fails its check characters. Please re-read it from the document.")
        : result.status === "kosong"
          ? say("Bentuk kodenya benar, tetapi dokumen itu tidak ada di daftar kantor. Jangan dipakai sebelum dikonfirmasi langsung ke kantor.", "The code is well-formed, but no such document is in the office register. Do not rely on it before confirming with the office.")
          : result.status === "berlaku"
            ? say(`Dokumen tercatat dan berlaku: ${issuedName[result.item.kind].id} nomor ${result.item.number}, terbit ${dateLabel(result.issuedOn, lang)}.`, `The document is on record and valid: ${issuedName[result.item.kind].en} number ${result.item.number}, issued ${dateLabel(result.issuedOn, lang)}.`)
            : result.status === "berakhir"
              ? say(`Dokumen tercatat, tetapi masa berlakunya sudah berakhir pada ${dateLabel(result.until!, lang)}.`, `The document is on record, but it expired on ${dateLabel(result.until!, lang)}.`)
              : say("Dokumen tercatat, tetapi sudah dicabut dan tidak berlaku lagi.", "The document is on record, but it has been withdrawn and is no longer valid.");
    return { text: textOut, cards: result.status === "format" ? [] : [{ kind: "verify", code: verifyCode }], chips: [], topic: "verify", fixed: true };
  }
  if (/\b(CN|LG|WM|SA)[-\s]?\d{4}[-\s]?\d{4}\b/i.test(raw)) {
    return { text: say("Kodenya belum lengkap. Kode verifikasi diakhiri dua karakter kontrol, contohnya " + sampleVerifyCodes()[0] + ".", "That code is incomplete. A verification code ends with two check characters, for example " + sampleVerifyCodes()[0] + "."), cards: [], chips: [], topic: "verify-short", fixed: true };
  }
  if (/\b(verifikasi|keaslian|asli atau palsu|cek covernote|cek dokumen|palsu|verify|authentic|genuine|fake)\b/.test(text) && /\b(covernote|cover note|dokumen|surat|akta|legalisasi|salinan|document|deed|letter)\b/.test(text)) {
    return {
      text: say("Ketik kode verifikasi yang tercetak di bagian bawah dokumen, misalnya " + sampleVerifyCodes()[0] + ". Saya cek ke daftar kantor.", "Type the verification code printed at the foot of the document, for example " + sampleVerifyCodes()[0] + ". I will check it against the office register."),
      cards: [{ kind: "link", href: "#verifikasi", label: say("Buka cek keaslian", "Open the authenticity check") }],
      chips: [sampleVerifyCodes()[0]!, sampleVerifyCodes()[1]!],
      topic: "verify-ask",
      fixed: true,
    };
  }

  // 2. Kode berkas.
  const fileCode = normalizeCode(raw);
  if (fileCode) {
    const found = track(fileCode, today);
    if (!found) {
      return { text: say(`Berkas ${fileCode} tidak saya temukan. Cek lagi kodenya di tanda terima, atau coba salah satu kode contoh.`, `I could not find file ${fileCode}. Check the code on your receipt, or try a sample code.`), cards: [], chips: sampleCodes().slice(0, 3), topic: "track-miss", fixed: true };
    }
    const stage = found.stages[found.current]!;
    return {
      text: found.done
        ? say(`Berkas ${fileCode} sudah selesai: ${stage.name.id.toLowerCase()}.`, `File ${fileCode} is complete: ${stage.name.en.toLowerCase()}.`)
        : say(`Berkas ${fileCode} sedang di tahap ${found.current + 1} dari ${found.stages.length}: ${stage.name.id.toLowerCase()}. Perkiraan selesai ${dateLabel(found.finish, lang)}.`, `File ${fileCode} is at stage ${found.current + 1} of ${found.stages.length}: ${stage.name.en.toLowerCase()}. Estimated completion ${dateLabel(found.finish, lang)}.`),
      cards: [{ kind: "file", code: fileCode }],
      chips: [],
      topic: "track",
    };
  }
  if (/\b(lacak|status berkas|sampai mana|progres|progress|track|tracking|status of my)\b/.test(text)) {
    return { text: say("Ketik kode berkas dari tanda terima, bentuknya NW-2612-0147. Ini beberapa kode contoh.", "Type the file code from your receipt, in the form NW-2612-0147. Here are some sample codes."), cards: [], chips: sampleCodes().slice(0, 3), topic: "track-ask", fixed: true };
  }

  // 3. Apakah kantor ini nyata?
  if (/\b(asli|beneran|benar ada|nyata|resmi|fiktif|bohongan|real|actual|legit|fake|exist)\b/.test(text) && /\b(kantor|notaris|situs|web|website|ini|kalian|office|notary|site|this|you)\b/.test(text)) {
    return {
      text: say(
        `Terus terang: ini proyek konsep buatan ${site.studio.name}, bukan kantor notaris yang beroperasi. Nama notaris, alamat, nomor SK, dan semua berkas di sini hanyalah contoh. Rumus pajak dan biayanya mengikuti peraturan yang berlaku, tetapi tetap bukan nasihat hukum.`,
        `To be upfront: this is a concept project by ${site.studio.name}, not an operating notary's office. The notary's name, address, decree numbers and every file here are samples. The tax and fee formulas follow current regulations, but they are still not legal advice.`,
      ),
      cards: [],
      chips: chipsFor(lang).slice(0, 2),
      topic: "real",
      fixed: true,
    };
  }

  // 4. Sengketa dan permintaan pendapat hukum.
  if (/\b(sengketa|gugat\w*|digugat|tuntut\w*|ditipu|penipuan|mafia tanah|pengadilan|pidana|lapor polisi|somasi|wanprestasi|menang|dispute|sue|sued|lawsuit|court|fraud|scam|litigation)\b/.test(text)) {
    return {
      text: say(
        "Untuk sengketa, saya tidak dapat memberi pendapat hukum. Notaris wajib netral dan tidak mewakili salah satu pihak; yang mendampingi dalam sengketa adalah advokat. Yang dapat dibantu kantor: memeriksa sertipikat dan dokumen, atau membuatkan akta bila para pihak sudah sepakat.",
        "For a dispute I cannot offer a legal opinion. A notary must stay neutral and does not represent either side; a lawyer is who acts for you in a dispute. The office can check a certificate and documents, or draw up a deed once the parties have agreed.",
      ),
      cards: [{ kind: "link", href: "#janji", label: say("Buat janji konsultasi", "Book a consultation"), book: "konsultasi" }],
      chips: [],
      topic: "dispute",
      fixed: true,
    };
  }

  // 5. Tanda tangan jarak jauh.
  if (/\b(online|daring|video call|zoom|jarak jauh|tanda tangan digital|ttd digital|tanda tangan elektronik|e-?sign\w*|remote\w*|virtual)\b/.test(text) && /\b(tanda tangan|ttd|akta|sign|signing|deed|notaris|notary)\b/.test(text)) {
    return {
      text: say(
        "Belum bisa. Akta wajib dibacakan dan ditandatangani langsung di hadapan notaris. Yang bisa daring adalah konsultasi dan pemeriksaan dokumen. Bila Anda berhalangan hadir, ada dua jalan: memberi kuasa dengan akta notaris, atau notaris datang ke tempat Anda selama masih di wilayah jabatan.",
        "Not yet. A deed must be read aloud and signed in the notary's presence. Consultation and document review can be done online. If you cannot attend, there are two routes: grant a notarial power of attorney, or have the notary come to you within the area of office.",
      ),
      cards: [{ kind: "link", href: "#janji", label: say("Buat janji temu", "Book an appointment") }],
      chips: [],
      topic: "remote",
      fixed: true,
    };
  }

  // 6. Lama pengerjaan.
  const service = pickService(text, lang);
  if (wantsTime.test(text) && service) {
    return { text: `${shortName(service, lang)}: ${service.time[lang].charAt(0).toLowerCase()}${service.time[lang].slice(1)}`, cards: [{ kind: "service", ids: [service.id] }], chips: [say(`Syarat ${shortName(service, "id").toLowerCase()}`, `Documents for ${shortName(service, "en").toLowerCase()}`)], topic: "time" };
  }

  // 7. Simulasi biaya dan pajak.
  const amounts = parseAmounts(raw);
  let kind = costKind(text);
  const asksCost = wantsCost.test(text);
  if (!kind && amounts.length && users.length > 1) {
    // Jawaban singkat atas pertanyaan "berapa nilainya?": jenis transaksi diambil dari pesan sebelumnya.
    for (const turn of users.slice(0, -1).reverse()) {
      const before = clean(turn.text);
      if (wantsCost.test(before) && costKind(before)) {
        kind = costKind(before);
        break;
      }
    }
  }
  if (kind && (asksCost || amounts.length) && !wantsDocs.test(text) && !wantsTime.test(text)) {
    const input = costInput(kind, text, amounts);
    if (!input) {
      const ask = kind === "pt" ? say("Berapa modal dasar PT yang direncanakan?", "What authorised capital do you have in mind?") : kind === "kredit" ? say("Berapa nilai kredit atau hak tanggungannya?", "What is the loan or mortgage value?") : say("Berapa nilai transaksi atau nilai pasarnya? Saya hitungkan pajak dan biaya resminya.", "What is the transaction or market value? I will work out the taxes and official fees.");
      return { text: ask, cards: [], chips: kind === "pt" ? ["Rp50 juta", "Rp1 miliar", "Rp5 miliar"] : ["Rp750 juta", "Rp2 miliar", "Rp5 miliar"], topic: "cost-ask", fixed: true };
    }
    return {
      text: costText(input, lang),
      cards: [{ kind: "cost", input }],
      chips: [say(...docsChip[kind]), say("Buat janji temu", "Book an appointment")],
      topic: "cost",
    };
  }

  // 8. Daftar dokumen.
  if (wantsDocs.test(text)) {
    const target = service ?? (kind ? services.find((item) => item.id === kindService[kind!])! : null);
    if (target) {
      const answers = docAnswers(target, text);
      const total = countDocs(checklist(target, answers));
      return {
        text: say(
          `${shortName(target, lang)}: ada ${total} dokumen yang perlu disiapkan.${target.asks.length ? " Daftarnya menyesuaikan keadaan Anda dan bisa diubah di kartu." : ""} Yang hadir: ${target.who.id.charAt(0).toLowerCase()}${target.who.id.slice(1)}`,
          `${shortName(target, lang)}: there are ${total} documents to prepare.${target.asks.length ? " The list adapts to your situation and can be adjusted on the card." : ""} Who attends: ${target.who.en.charAt(0).toLowerCase()}${target.who.en.slice(1)}`,
        ),
        cards: [{ kind: "docs", service: target.id, answers }],
        chips: target.calc ? [say(...costChip[target.calc])] : [say("Buat janji temu", "Book an appointment")],
        topic: "docs",
      };
    }
    return {
      text: say("Dokumennya tergantung jenis akta. Layanan mana yang Anda maksud?", "The documents depend on the deed. Which service do you mean?"),
      cards: [{ kind: "service", ids: ["ajb", "pt", "waris", "kawin"] }],
      chips: [],
      topic: "docs-ask",
      fixed: true,
    };
  }

  // 9. Kamus istilah.
  const terms = termsIn(raw);
  if (terms.length && (/\b(apa itu|apa sih|apakah|maksud\w*|arti\w*|beda\w*|perbedaan|what is|what's|whats|meaning|mean|define|difference)\b/.test(text) || text.split(" ").length <= 3)) {
    return { text: terms.slice(0, 2).map((term) => `${term.term}: ${term.means[lang]}`).join("\n\n"), cards: [{ kind: "link", href: "#kamus", label: say("Buka kamus istilah", "Open the glossary") }], chips: [], topic: "term", fixed: true };
  }

  // 10. Jam buka, alamat, dan kontak.
  if (/\b(jam|buka|tutup|alamat|lokasi|di mana|dimana|telepon|telpon|kontak|hubungi|parkir|hours|open|close|address|location|where|phone|contact|sabtu|minggu|saturday|sunday)\b/.test(text)) {
    return {
      text: say(`Kantor buka ${site.hours.weekday.id}, dan ${site.hours.saturday.id}. Alamat: ${officeAddress}. Sebaiknya buat janji dulu supaya tidak menunggu.`, `The office is open ${site.hours.weekday.en}, and ${site.hours.saturday.en}. Address: ${officeAddress}. Booking ahead avoids a wait.`),
      cards: [{ kind: "link", href: "#janji", label: say("Buat janji temu", "Book an appointment") }],
      chips: [],
      topic: "hours",
    };
  }

  // 11. Janji temu.
  if (/\b(janji|booking|konsultasi|ketemu|bertemu|datang|jadwal\w*|appointment|meet|schedule|book|consult\w*|visit)\b/.test(text)) {
    return {
      text: say("Bisa. Pilih keperluan, hari, dan jam di bagian Janji temu, lalu kirim lewat WhatsApp. Konsultasi awal dapat dilakukan di kantor atau daring.", "Certainly. Pick the matter, day and time under Appointments, then send it over WhatsApp. A first consultation can be at the office or online."),
      cards: [{ kind: "link", href: "#janji", label: say("Pilih jadwal", "Pick a time"), book: service?.id ?? "konsultasi" }],
      chips: [],
      topic: "book",
    };
  }

  // 12. Layanan yang cocok.
  if (service) {
    return {
      text: `${service.name[lang]}. ${service.short[lang]} ${service.time[lang]}`,
      cards: [{ kind: "service", ids: [service.id] }],
      chips: [say(`Syarat ${shortName(service, "id").toLowerCase()}`, `Documents for ${shortName(service, "en").toLowerCase()}`), ...(service.calc ? [say(...costChip[service.calc])] : [])],
      topic: "service",
    };
  }
  if (kind && asksCost) {
    return { text: say("Berapa nilai transaksinya? Saya hitungkan pajak dan biaya resminya.", "What is the transaction value? I will work out the taxes and official fees."), cards: [], chips: ["Rp750 juta", "Rp2 miliar", "Rp5 miliar"], topic: "cost-ask", fixed: true };
  }

  // 13. Sapaan dan ucapan terima kasih.
  if (/^(halo|hai|hi|hello|hey|pagi|siang|sore|malam|selamat \w+|assalamualaikum|permisi|p)\b/.test(text) && text.split(" ").length <= 4) {
    return {
      text: say(`Halo, saya ${site.assistant}, asisten ${site.name}. Saya bisa menghitung pajak dan biaya, menyusun daftar dokumen, melacak berkas, dan mengecek keaslian dokumen kantor.`, `Hello, I am ${site.assistant}, the assistant of ${site.name}. I can work out taxes and fees, build a document checklist, track a file and check that an office document is genuine.`),
      cards: [],
      chips: chipsFor(lang),
      topic: "hello",
      fixed: true,
    };
  }
  if (/\b(terima kasih|makasih|thanks|thank you|thx|oke|ok|siap|mantap)\b/.test(text) && text.split(" ").length <= 5) {
    return { text: say("Sama-sama. Kalau ada yang ingin dihitung atau dicek lagi, tinggal ketik.", "You are welcome. If there is anything else to work out or check, just type it."), cards: [], chips: [], topic: "thanks", fixed: true };
  }
  if (/\b(biaya\w*|tarif\w*|honor\w*|ongkos\w*|fee|fees|cost|costs)\b/.test(text)) {
    return {
      text: say(
        "Biaya terdiri atas tiga bagian: pajak, PNBP (biaya resmi pemerintah), dan uang jasa. Pajak dan PNBP mengikuti tarif pemerintah. Uang jasa dibatasi peraturan dan disepakati tertulis sebelum pekerjaan dimulai. Untuk transaksi apa yang ingin dihitung?",
        "Costs come in three parts: taxes, state fees (PNBP) and the professional fee. Taxes and state fees follow government rates. The professional fee is capped by regulation and agreed in writing before work begins. Which transaction would you like to work out?",
      ),
      cards: [{ kind: "link", href: "#biaya", label: say("Buka simulasi biaya", "Open the cost simulator") }],
      chips: en ? ["Cost of buying a Rp2 billion house", "Cost of a company with Rp1 billion capital"] : ["Biaya beli rumah Rp2 miliar", "Biaya pendirian PT modal Rp1 miliar"],
      topic: "cost-general",
    };
  }

  // 14. Tidak dikenali.
  return {
    text: say(
      "Saya belum menangkap maksudnya. Saya bisa bantu menghitung pajak dan biaya, menyusun daftar dokumen, melacak berkas, mengecek keaslian dokumen, atau menjelaskan istilah. Untuk hal di luar itu, lebih baik dibicarakan langsung saat konsultasi.",
      "I did not quite catch that. I can work out taxes and fees, build a document checklist, track a file, check a document's authenticity or explain a term. Anything beyond that is best discussed at a consultation.",
    ),
    cards: [{ kind: "link", href: "#janji", label: say("Buat janji konsultasi", "Book a consultation"), book: "konsultasi" }],
    chips: chipsFor(lang),
    topic: "unknown",
    fixed: true,
  };
}
