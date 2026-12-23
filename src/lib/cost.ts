import type { Text } from "./types.ts";

/**
 * Simulasi pajak dan biaya resmi untuk transaksi yang paling sering ditangani kantor.
 * Rumus mengikuti peraturan yang disebut di tiap baris; hasilnya perkiraan, bukan tagihan.
 */

export type RegionId = "dkj" | "nasional" | "lain";

/** Nilai perolehan yang tidak kena BPHTB. Tiap daerah menetapkannya lewat peraturan daerah. */
export const regions: Record<Exclude<RegionId, "lain">, { name: Text; npoptkp: number; inherit: number; basis: string }> = {
  dkj: { name: { id: "Jakarta", en: "Jakarta" }, npoptkp: 250_000_000, inherit: 1_000_000_000, basis: "Perda DKI Jakarta 1/2024" },
  nasional: { name: { id: "Batas minimum nasional", en: "National minimum" }, npoptkp: 80_000_000, inherit: 300_000_000, basis: "UU 1/2022 Pasal 46" },
};

export const BPHTB_RATE = 0.05;
export const PPH_RATE = 0.025;
export const CHECK_FEE = 50_000;

export type Payer = "pembeli" | "penjual" | "penerima" | "pemberi" | "ahliwaris" | "debitur" | "pendiri";
export type LineKind = "pajak" | "pnbp" | "jasa";

export type Line = {
  id: string;
  label: Text;
  /** null = besarnya disepakati saat konsultasi. */
  amount: number | null;
  payer: Payer;
  kind: LineKind;
  /** true = angka ini batas atas menurut peraturan, bukan tarif kantor. */
  cap?: boolean;
  how: Text;
  basis: string;
};

export type CostInput =
  | { kind: "jualbeli"; price: number; njop?: number; region: RegionId; npoptkp?: number; first?: boolean; landArea?: number; landValue?: number; loan?: number }
  | { kind: "hibah"; price: number; region: RegionId; npoptkp?: number; first?: boolean; family?: boolean; landArea?: number; landValue?: number }
  | { kind: "waris"; price: number; region: RegionId; npoptkp?: number; landArea?: number; landValue?: number }
  | { kind: "kredit"; loan: number }
  | { kind: "pt"; capital: number };

export type CostKind = CostInput["kind"];

export type Estimate = {
  lines: Line[];
  /** Jumlah pajak dan PNBP per pihak. Uang jasa tidak ikut dijumlahkan. */
  byPayer: { payer: Payer; total: number }[];
  /** Jumlah pajak dan PNBP semua pihak. */
  total: number;
  /** Batas atas uang jasa menurut peraturan, kalau ada. */
  feeCap: number | null;
};

const pct = (rate: number) => `${String(rate * 100).replace(".", ",")}%`;

/** BPHTB: 5% dari nilai perolehan setelah dikurangi nilai yang tidak kena pajak. */
export function bphtb(value: number, exempt: number): number {
  return Math.max(0, value - exempt) * BPHTB_RATE;
}

/** PNBP pendaftaran peralihan hak: nilai tanah dibagi seribu, ditambah Rp50.000. */
export function transferFee(landArea: number, landValue: number): number {
  return (Math.max(0, landArea) * Math.max(0, landValue)) / 1000 + 50_000;
}

/** Batas atas uang jasa PPAT, bertingkat menurut nilai transaksi dan berlaku atas seluruh nilai. */
export function ppatCap(value: number): { rate: number; amount: number } {
  const rate = value <= 500_000_000 ? 0.01 : value <= 1_000_000_000 ? 0.0075 : value <= 2_500_000_000 ? 0.005 : 0.0025;
  return { rate, amount: value * rate };
}

/** Batas atas honorarium notaris menurut nilai ekonomis akta. */
export function notaryCap(value: number): { rate: number; amount: number } {
  const rate = value <= 100_000_000 ? 0.025 : value <= 1_000_000_000 ? 0.015 : 0.01;
  return { rate, amount: value * rate };
}

/** PNBP pendaftaran hak tanggungan, menurut nilai hak tanggungan. */
export function mortgageFee(value: number): number {
  if (value <= 250_000_000) return 50_000;
  if (value <= 1_000_000_000) return 200_000;
  if (value <= 10_000_000_000) return 2_500_000;
  if (value <= 1_000_000_000_000) return 25_000_000;
  return 50_000_000;
}

/** PNBP pengesahan badan hukum PT menurut modal dasar (berlaku sejak 1 Agustus 2026). */
export function companyFee(capital: number): number {
  if (capital <= 25_000_000) return 300_000;
  if (capital <= 1_000_000_000) return 600_000;
  if (capital <= 5_000_000_000) return 1_500_000;
  return 5_000_000;
}

export function exemption(input: { region: RegionId; npoptkp?: number; first?: boolean }, inherit = false): number {
  if (input.first === false) return 0;
  if (input.region === "lain") return Math.max(inherit ? regions.nasional.inherit : regions.nasional.npoptkp, input.npoptkp ?? 0);
  return inherit ? regions[input.region].inherit : regions[input.region].npoptkp;
}

const regionBasis = (region: RegionId) => (region === "lain" ? "Perda setempat, paling sedikit menurut UU 1/2022 Pasal 46" : regions[region].basis);

function landLines(input: { landArea?: number; landValue?: number }, payer: Payer): Line[] {
  const known = Boolean(input.landArea && input.landValue);
  return [
    {
      id: "baliknama",
      label: { id: "PNBP balik nama sertipikat", en: "Title transfer fee (PNBP)" },
      amount: known ? transferFee(input.landArea!, input.landValue!) : null,
      payer,
      kind: "pnbp",
      how: known
        ? { id: "(luas tanah × nilai tanah per m²) ÷ 1.000 + Rp50.000", en: "(land area × land value per m²) ÷ 1,000 + Rp50,000" }
        : { id: "Isi luas dan nilai tanah per m² untuk menghitungnya.", en: "Enter the land area and land value per m² to calculate it." },
      basis: "PP 128/2015",
    },
    {
      id: "cek",
      label: { id: "PNBP pengecekan sertipikat", en: "Certificate check fee (PNBP)" },
      amount: CHECK_FEE,
      payer,
      kind: "pnbp",
      how: { id: "Rp50.000 per sertipikat", en: "Rp50,000 per certificate" },
      basis: "PP 128/2015",
    },
  ];
}

function ppatLine(value: number, payer: Payer): Line {
  const cap = ppatCap(value);
  return {
    id: "jasa",
    label: { id: "Uang jasa PPAT, termasuk saksi", en: "PPAT service fee, witnesses included" },
    amount: cap.amount,
    payer,
    kind: "jasa",
    cap: true,
    how: { id: `Batas atas ${pct(cap.rate)} dari nilai transaksi. Besarnya disepakati saat konsultasi.`, en: `Capped at ${pct(cap.rate).replace(",", ".")} of the transaction value. The amount is agreed at consultation.` },
    basis: "Permen ATR/BPN 33/2021",
  };
}

const agreed = (id: string, label: Text, payer: Payer, basis: string): Line => ({
  id,
  label,
  amount: null,
  payer,
  kind: "jasa",
  how: { id: "Disepakati saat konsultasi, sebelum pekerjaan dimulai.", en: "Agreed at consultation, before work begins." },
  basis,
});

/** Menyusun rincian biaya untuk satu transaksi. */
export function estimate(input: CostInput): Estimate {
  const lines: Line[] = [];
  let feeCap: number | null = null;

  if (input.kind === "jualbeli") {
    const value = Math.max(input.price, input.njop ?? 0);
    const exempt = exemption(input);
    lines.push({
      id: "bphtb",
      label: { id: "BPHTB", en: "BPHTB (acquisition duty)" },
      amount: bphtb(value, exempt),
      payer: "pembeli",
      kind: "pajak",
      how: { id: `5% × (nilai perolehan − nilai tidak kena pajak Rp${(exempt / 1e6).toLocaleString("id-ID")} juta)`, en: `5% × (acquisition value − tax-free value of Rp${(exempt / 1e6).toLocaleString("en-US")} million)` },
      basis: `UU 1/2022; ${regionBasis(input.region)}`,
    });
    lines.push(...landLines(input, "pembeli"));
    if (input.loan && input.loan > 0) {
      lines.push({
        id: "ht",
        label: { id: "PNBP pendaftaran hak tanggungan", en: "Mortgage registration fee (PNBP)" },
        amount: mortgageFee(input.loan),
        payer: "pembeli",
        kind: "pnbp",
        how: { id: "Bertingkat menurut nilai hak tanggungan", en: "Tiered by the mortgage value" },
        basis: "PP 128/2015",
      });
    }
    lines.push({
      id: "pph",
      label: { id: "PPh final pengalihan hak", en: "Final income tax on the transfer" },
      amount: input.price * PPH_RATE,
      payer: "penjual",
      kind: "pajak",
      how: { id: "2,5% × harga jual", en: "2.5% × sale price" },
      basis: "PP 34/2016",
    });
    const fee = ppatLine(value, "pembeli");
    feeCap = fee.amount;
    lines.push(fee);
  }

  if (input.kind === "hibah") {
    const exempt = exemption(input);
    lines.push({
      id: "bphtb",
      label: { id: "BPHTB", en: "BPHTB (acquisition duty)" },
      amount: bphtb(input.price, exempt),
      payer: "penerima",
      kind: "pajak",
      how: { id: `5% × (nilai pasar − nilai tidak kena pajak Rp${(exempt / 1e6).toLocaleString("id-ID")} juta)`, en: `5% × (market value − tax-free value of Rp${(exempt / 1e6).toLocaleString("en-US")} million)` },
      basis: `UU 1/2022; ${regionBasis(input.region)}`,
    });
    lines.push(...landLines(input, "penerima"));
    lines.push({
      id: "pph",
      label: { id: "PPh final pengalihan hak", en: "Final income tax on the transfer" },
      amount: input.family ? 0 : input.price * PPH_RATE,
      payer: "pemberi",
      kind: "pajak",
      how: input.family
        ? { id: "Dikecualikan untuk hibah antara orang tua dan anak kandung, dengan surat keterangan bebas dari kantor pajak.", en: "Exempt for a gift between parent and child, with an exemption letter from the tax office." }
        : { id: "2,5% × nilai pasar", en: "2.5% × market value" },
      basis: "PP 34/2016",
    });
    const fee = ppatLine(input.price, "penerima");
    feeCap = fee.amount;
    lines.push(fee);
  }

  if (input.kind === "waris") {
    const exempt = exemption({ ...input, first: true }, true);
    lines.push({
      id: "bphtb",
      label: { id: "BPHTB waris", en: "BPHTB on inheritance" },
      amount: bphtb(input.price, exempt),
      payer: "ahliwaris",
      kind: "pajak",
      how: { id: `5% × (nilai pasar − nilai tidak kena pajak untuk waris Rp${(exempt / 1e6).toLocaleString("id-ID")} juta)`, en: `5% × (market value − tax-free value for inheritance of Rp${(exempt / 1e6).toLocaleString("en-US")} million)` },
      basis: `UU 1/2022; ${regionBasis(input.region)}`,
    });
    lines.push(...landLines(input, "ahliwaris"));
    lines.push({
      id: "pph",
      label: { id: "PPh final pengalihan hak", en: "Final income tax on the transfer" },
      amount: 0,
      payer: "ahliwaris",
      kind: "pajak",
      how: { id: "Dikecualikan untuk waris, dengan surat keterangan bebas dari kantor pajak.", en: "Exempt for inheritance, with an exemption letter from the tax office." },
      basis: "PP 34/2016",
    });
    lines.push(agreed("jasa", { id: "Jasa pengurusan balik nama waris", en: "Service fee for the inheritance transfer" }, "ahliwaris", "UU 2/2014 Pasal 36"));
  }

  if (input.kind === "kredit") {
    lines.push({
      id: "ht",
      label: { id: "PNBP pendaftaran hak tanggungan", en: "Mortgage registration fee (PNBP)" },
      amount: mortgageFee(input.loan),
      payer: "debitur",
      kind: "pnbp",
      how: { id: "Bertingkat menurut nilai hak tanggungan", en: "Tiered by the mortgage value" },
      basis: "PP 128/2015",
    });
    lines.push({ id: "cek", label: { id: "PNBP pengecekan sertipikat", en: "Certificate check fee (PNBP)" }, amount: CHECK_FEE, payer: "debitur", kind: "pnbp", how: { id: "Rp50.000 per sertipikat", en: "Rp50,000 per certificate" }, basis: "PP 128/2015" });
    lines.push(agreed("jasa", { id: "Uang jasa akta SKMHT/APHT", en: "Service fee for the mortgage deeds" }, "debitur", "Permen ATR/BPN 33/2021"));
  }

  if (input.kind === "pt") {
    lines.push({
      id: "sk",
      label: { id: "PNBP pengesahan badan hukum PT", en: "Company legalisation fee (PNBP)" },
      amount: companyFee(input.capital),
      payer: "pendiri",
      kind: "pnbp",
      how: { id: "Bertingkat menurut modal dasar", en: "Tiered by authorised capital" },
      basis: "PP 30/2026",
    });
    lines.push(agreed("jasa", { id: "Honorarium akta pendirian", en: "Notary fee for the deed of establishment" }, "pendiri", "UU 2/2014 Pasal 36"));
  }

  const totals = new Map<Payer, number>();
  for (const line of lines) {
    if (line.kind === "jasa" || line.amount === null) continue;
    totals.set(line.payer, (totals.get(line.payer) ?? 0) + line.amount);
  }
  const byPayer = [...totals.entries()].map(([payer, total]) => ({ payer, total }));
  return { lines, byPayer, total: byPayer.reduce((sum, item) => sum + item.total, 0), feeCap };
}

export const payerName: Record<Payer, Text> = {
  pembeli: { id: "Pembeli", en: "Buyer" },
  penjual: { id: "Penjual", en: "Seller" },
  penerima: { id: "Penerima hibah", en: "Recipient" },
  pemberi: { id: "Pemberi hibah", en: "Giver" },
  ahliwaris: { id: "Ahli waris", en: "Heirs" },
  debitur: { id: "Debitur", en: "Borrower" },
  pendiri: { id: "Para pendiri", en: "Founders" },
};

export const kindName: Record<CostKind, Text> = {
  jualbeli: { id: "Jual beli", en: "Sale and purchase" },
  hibah: { id: "Hibah", en: "Gift" },
  waris: { id: "Waris", en: "Inheritance" },
  kredit: { id: "Kredit bank", en: "Bank loan" },
  pt: { id: "Pendirian PT", en: "Company set-up" },
};

/** Membaca isian kalkulator dari alamat halaman, supaya hasil hitungan bisa dibagikan. */
export function fromQuery(query: URLSearchParams): CostInput | null {
  const kind = query.get("hitung");
  const number = (name: string) => {
    const value = Number(query.get(name));
    return Number.isFinite(value) && value > 0 ? value : undefined;
  };
  const region = (["dkj", "nasional", "lain"] as const).find((id) => id === query.get("wilayah")) ?? "dkj";
  const price = number("nilai");
  if (kind === "jualbeli" && price) return { kind, price, njop: number("njop"), region, npoptkp: number("npoptkp"), first: query.get("pertama") !== "0", landArea: number("luas"), landValue: number("znt"), loan: number("kredit") };
  if (kind === "hibah" && price) return { kind, price, region, npoptkp: number("npoptkp"), first: query.get("pertama") !== "0", family: query.get("keluarga") === "1", landArea: number("luas"), landValue: number("znt") };
  if (kind === "waris" && price) return { kind, price, region, npoptkp: number("npoptkp"), landArea: number("luas"), landValue: number("znt") };
  if (kind === "kredit" && price) return { kind, loan: price };
  if (kind === "pt" && price) return { kind, capital: price };
  return null;
}

export function toQuery(input: CostInput): string {
  const query = new URLSearchParams({ hitung: input.kind });
  const put = (name: string, value: number | undefined) => value && query.set(name, String(Math.round(value)));
  if (input.kind === "kredit") put("nilai", input.loan);
  else if (input.kind === "pt") put("nilai", input.capital);
  else {
    put("nilai", input.price);
    query.set("wilayah", input.region);
    if (input.region === "lain") put("npoptkp", input.npoptkp);
    put("luas", input.landArea);
    put("znt", input.landValue);
    if (input.kind !== "waris" && input.first === false) query.set("pertama", "0");
    if (input.kind === "jualbeli") {
      put("njop", input.njop);
      put("kredit", input.loan);
    }
    if (input.kind === "hibah" && input.family) query.set("keluarga", "1");
  }
  return query.toString();
}
