/**
 * Isi dan tata letak akta di adegan scroll: baris ketikan, kotak tanda tangan, dan letak cap.
 * Berkas ini murni hitungan, tanpa pustaka gambar, supaya bisa dipakai antarmuka dan diuji.
 * Nama orang, nomor akta, dan objek tanah di sini semuanya contoh.
 */

/**
 * Ukuran kanvas akta dalam piksel, sebanding dengan lembar kertas pada foto.
 * Margin kiri sengaja lebar, seperti akta sungguhan yang menyisakan ruang untuk renvoi.
 */
export const DEED = { w: 1664, h: 2156, top: 352, pitch: 47, left: 372, span: 1200, rows: 36, type: 31 } as const;

const dash = (text: string, width = 60) => (text.length >= width - 1 ? text : `${text} ${"-".repeat(width - text.length - 1)}`);

/** Baris akta. Indeks baris sama dengan urutan ketikannya; baris kosong dipakai untuk ruang tanda tangan. */
export const deedRows: { text: string; align?: "center" | "pair"; bold?: boolean }[] = [
  { text: "AKTA JUAL BELI", align: "center", bold: true },
  { text: "Nomor : 147/2026", align: "center" },
  { text: "Lembar Pertama", align: "center" },
  { text: "" },
  { text: "Pada hari ini, Senin, tanggal 14-12-2026 (empat belas" },
  { text: "Desember dua ribu dua puluh enam), hadir di hadapan saya," },
  { text: "ANINDITA WIRADIPTA, Sarjana Hukum, Magister Kenotariatan," },
  { text: "Pejabat Pembuat Akta Tanah dengan daerah kerja Kota" },
  { text: "Administrasi Jakarta Selatan, dengan dihadiri saksi-saksi" },
  { text: dash("yang saya kenal dan disebut pada akhir akta ini:") },
  { text: "I.  Tuan BIMA ARYASATYA, lahir di Bandung, 03-05-1979," },
  { text: "    karyawan swasta, selaku Penjual, selanjutnya disebut" },
  { text: dash("    PIHAK PERTAMA.") },
  { text: "II. Nyonya KIRANA MAHESWARI, lahir di Jakarta, 21-09-1988," },
  { text: "    wiraswasta, selaku Pembeli, selanjutnya disebut" },
  { text: dash("    PIHAK KEDUA.") },
  { text: "Pihak Pertama menerangkan dengan ini menjual kepada Pihak" },
  { text: "Kedua, dan Pihak Kedua menerangkan membeli dari Pihak" },
  { text: dash("Pertama:") },
  { text: "- Hak Milik Nomor 02417/Senandika, atas sebidang tanah" },
  { text: "  seluas 180 m2 (seratus delapan puluh meter persegi)," },
  { text: "  berikut bangunan rumah tinggal yang berdiri di atasnya." },
  { text: "Jual beli ini dilakukan dengan harga Rp2.450.000.000,00" },
  { text: dash("(dua miliar empat ratus lima puluh juta rupiah).") },
  { text: "Demikian akta ini dibuat, dibacakan, dan dijelaskan oleh" },
  { text: "saya kepada para penghadap dan saksi-saksi, kemudian" },
  { text: dash("ditandatangani oleh para penghadap, saksi, dan saya.") },
  { text: "" },
  { text: "Pihak Pertama|Pihak Kedua", align: "pair" },
  { text: "" },
  { text: "" },
  { text: "BIMA ARYASATYA|KIRANA MAHESWARI", align: "pair" },
  { text: "Saksi-saksi|Pejabat Pembuat Akta Tanah", align: "pair" },
  { text: "" },
  { text: "" },
  { text: "R. Pradipta  ·  S. Lestari|ANINDITA WIRADIPTA, S.H., M.Kn.", align: "pair" },
];

export type Box = { x: number; y: number; w: number; h: number };

/** Kotak tanda tangan di kanvas akta: pihak pertama, pihak kedua, saksi-saksi, pejabat. */
export const signSlots: Box[] = [
  { x: 472, y: 1702, w: 400, h: 120 },
  { x: 1072, y: 1702, w: 400, h: 120 },
  { x: 472, y: 1890, w: 400, h: 120 },
  { x: 1072, y: 1890, w: 400, h: 120 },
];

/** Letak cap jabatan: menimpa sebagian tanda tangan pejabat. */
export const STAMP = { x: 1040, y: 1936, r: 124 } as const;

export type Stroke = { x: number; y: number; air: boolean };

function rng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Satu coretan nama: huruf awal yang tinggi, gelombang yang makin kecil, lalu garis bawah. */
function scribble(seed: number, x0: number, x1: number, flourish: boolean): Stroke[] {
  const random = rng(seed);
  const waves = 4.5 + random() * 3;
  const phase = random() * Math.PI * 2;
  const lean = 0.02 + random() * 0.03;
  const second = 1.6 + random() * 1.4;
  const points: Stroke[] = [];
  const width = x1 - x0;
  const count = 150;
  for (let index = 0; index <= count; index += 1) {
    const t = index / count;
    const envelope = 0.36 * (1 - 0.72 * t) * (0.25 + 0.75 * Math.min(1, t * 9));
    const swing = Math.sin(t * waves * Math.PI * 2 + phase);
    const x = x0 + width * (0.04 + 0.78 * t) + Math.cos(t * waves * Math.PI * 2 + phase) * width * lean;
    const y = 0.5 - envelope * swing - 0.07 * Math.sin(t * second * Math.PI * 2);
    points.push({ x, y, air: false });
  }
  if (flourish) {
    const last = points[points.length - 1]!;
    const a = { x: x0 + width * 0.98, y: last.y + 0.16 };
    const b = { x: x0 + width * 0.55, y: 0.9 };
    const c = { x: x0 + width * 0.03, y: 0.8 };
    for (let index = 1; index <= 50; index += 1) {
      const t = index / 50;
      const u = 1 - t;
      points.push({
        x: u * u * u * last.x + 3 * u * u * t * a.x + 3 * u * t * t * b.x + t * t * t * c.x,
        y: u * u * u * last.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t * t * t * c.y,
        air: false,
      });
    }
  }
  return points;
}

const cache = new Map<number, { points: Stroke[]; at: number[]; total: number }>();

/** Jalur pena untuk satu kotak tanda tangan, dalam koordinat kotak (0 sampai 1). */
export function signature(slot: number): { points: Stroke[]; at: number[]; total: number } {
  const known = cache.get(slot);
  if (known) return known;
  let points: Stroke[];
  if (slot === 2) {
    // Dua saksi menandatangani bergantian: pena diangkat di antara keduanya.
    const first = scribble(77, 0.02, 0.46, false);
    const second = scribble(131, 0.54, 0.98, false);
    second[0] = { ...second[0]!, air: true };
    points = [...first, ...second];
  } else {
    points = scribble([19, 43, 0, 97][slot]!, 0.02, 0.98, true);
  }
  // Kotak tanda tangan lebih lebar daripada tingginya, jadi panjang dihitung dengan perbandingan itu.
  const aspect = signSlots[slot]!.w / signSlots[slot]!.h;
  const at = [0];
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1]!;
    const b = points[index]!;
    at.push(at[index - 1]! + Math.hypot((b.x - a.x) * aspect, b.y - a.y));
  }
  const made = { points, at, total: at[at.length - 1]! };
  cache.set(slot, made);
  return made;
}

/** Letak ujung pena saat tanda tangan sudah berjalan sejauh s (0 sampai 1). */
export function penOn(slot: number, s: number): Stroke {
  const { points, at, total } = signature(slot);
  const goal = Math.min(1, Math.max(0, s)) * total;
  let index = 1;
  while (index < points.length - 1 && at[index]! < goal) index += 1;
  const a = points[index - 1]!;
  const b = points[index]!;
  const span = at[index]! - at[index - 1]!;
  const u = span > 0 ? (goal - at[index - 1]!) / span : 0;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, air: b.air };
}
