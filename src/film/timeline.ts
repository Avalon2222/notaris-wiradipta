/**
 * Naskah adegan scroll "Perjalanan sebuah akta". Semua waktu memakai p, posisi scroll dari 0 sampai 1.
 * Berkas ini murni hitungan, tanpa pustaka gambar, supaya bisa dipakai antarmuka dan diuji.
 */

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type Range = readonly [number, number];
export const between = (p: number, range: Range) => clamp01((p - range[0]) / (range[1] - range[0]));

export type ChapterId = "periksa" | "susun" | "tanda" | "cap" | "arsip" | "serah";

export const chapters: { id: ChapterId; from: number; to: number }[] = [
  { id: "periksa", from: 0, to: 0.24 },
  { id: "susun", from: 0.24, to: 0.41 },
  { id: "tanda", from: 0.41, to: 0.63 },
  { id: "cap", from: 0.63, to: 0.74 },
  { id: "arsip", from: 0.74, to: 0.87 },
  { id: "serah", from: 0.87, to: 1 },
];

export function chapterAt(p: number): number {
  for (let index = chapters.length - 1; index >= 0; index -= 1) if (p >= chapters[index]!.from) return index;
  return 0;
}

export type PlateId = "lampu" | "berkas" | "kertas" | "pena" | "arsip" | "kunci";

/** Foto asli yang dipakai adegan. Perbandingan sisi diambil dari berkas foto. */
export const plates: Record<PlateId, { aspect: number; depth: boolean; shade: [number, number, number]; light: [number, number, number]; sat: number }> = {
  lampu: { aspect: 1.4988, depth: true, shade: [0.9, 0.97, 1.08], light: [1.05, 1, 0.94], sat: 0.92 },
  berkas: { aspect: 1.5002, depth: true, shade: [0.92, 0.98, 1.1], light: [1.1, 1.02, 0.9], sat: 0.85 },
  kertas: { aspect: 1.3704, depth: false, shade: [0.84, 0.9, 1.04], light: [1.07, 1.02, 0.93], sat: 1 },
  pena: { aspect: 1.5202, depth: true, shade: [0.95, 0.98, 1.05], light: [1.04, 1, 0.95], sat: 0.95 },
  arsip: { aspect: 1.7768, depth: true, shade: [0.92, 0.98, 1.08], light: [1.06, 1.01, 0.93], sat: 0.9 },
  kunci: { aspect: 1.7768, depth: true, shade: [0.94, 0.98, 1.06], light: [1.06, 1.01, 0.93], sat: 0.88 },
};

/**
 * Sudut lembar kertas pada foto "kertas", searah jarum jam dari kiri atas, dalam satuan foto
 * (0 sampai 1, y dari atas). Dihitung oleh tools/build_assets.py; sudut kiri atas tertutup botol tinta,
 * jadi diperoleh dari tiga sudut lainnya.
 */
export const paperQuad: [number, number][] = [
  [0.1597, 0.0981],
  [0.6191, 0.0994],
  [0.6147, 0.9156],
  [0.1553, 0.9143],
];

/** Sudut pandang pada satu saat: perbesaran terhadap ukuran "penuh layar", titik tengah, dan dorongan kedalaman. */
export type View = { zoom: number; x: number; y: number; push?: number };
export type ViewKey = View & { p: number; tall?: View };

export type Shot = { plate: PlateId; from: number; to: number; keys: ViewKey[] };

/**
 * Urutan foto. Tiap foto masuk dengan sapuan selama rentang yang bertumpuk dengan foto sebelumnya
 * (dari "from" foto baru sampai "to" foto lama).
 */
export const shots: Shot[] = [
  {
    plate: "lampu",
    from: 0,
    to: 0.085,
    keys: [
      { p: 0, zoom: 1.02, x: 0.5, y: 0.5, push: 0, tall: { zoom: 1.3, x: 0.72, y: 0.615 } },
      { p: 0.085, zoom: 1.2, x: 0.56, y: 0.44, push: 0.22, tall: { zoom: 1.42, x: 0.72, y: 0.5, push: 0.2 } },
    ],
  },
  {
    plate: "berkas",
    from: 0.06,
    to: 0.265,
    keys: [
      { p: 0.06, zoom: 1.04, x: 0.5, y: 0.5, push: 0, tall: { zoom: 1, x: 0.4, y: 0.5 } },
      { p: 0.265, zoom: 1.3, x: 0.42, y: 0.58, push: 0.3, tall: { zoom: 1.22, x: 0.36, y: 0.56, push: 0.3 } },
    ],
  },
  {
    plate: "kertas",
    from: 0.24,
    to: 0.435,
    keys: [
      { p: 0.24, zoom: 1, x: 0.52, y: 0.5, tall: { zoom: 0.7, x: 0.39, y: 0.48 } },
      { p: 0.285, zoom: 1.22, x: 0.5, y: 0.34, tall: { zoom: 0.94, x: 0.424, y: 0.36 } },
      { p: 0.405, zoom: 1.22, x: 0.5, y: 0.62, tall: { zoom: 0.94, x: 0.424, y: 0.62 } },
      { p: 0.435, zoom: 1.3, x: 0.5, y: 0.66, tall: { zoom: 0.98, x: 0.424, y: 0.66 } },
    ],
  },
  {
    plate: "pena",
    from: 0.41,
    to: 0.5,
    keys: [
      { p: 0.41, zoom: 1.02, x: 0.5, y: 0.5, push: 0, tall: { zoom: 1, x: 0.7, y: 0.5 } },
      { p: 0.5, zoom: 1.34, x: 0.6, y: 0.56, push: 0.32, tall: { zoom: 1.2, x: 0.68, y: 0.56, push: 0.3 } },
    ],
  },
  {
    plate: "kertas",
    from: 0.475,
    to: 0.765,
    keys: [
      { p: 0.475, zoom: 1.5, x: 0.53, y: 0.74, tall: { zoom: 1, x: 0.424, y: 0.84 } },
      { p: 0.63, zoom: 1.62, x: 0.53, y: 0.78, tall: { zoom: 1.04, x: 0.424, y: 0.86 } },
      { p: 0.66, zoom: 1.95, x: 0.56, y: 0.81, tall: { zoom: 1.3, x: 0.44, y: 0.9 } },
      { p: 0.7, zoom: 1.95, x: 0.56, y: 0.81, tall: { zoom: 1.3, x: 0.44, y: 0.9 } },
      { p: 0.765, zoom: 1.04, x: 0.52, y: 0.5, tall: { zoom: 0.72, x: 0.39, y: 0.5 } },
    ],
  },
  {
    plate: "arsip",
    from: 0.74,
    to: 0.895,
    keys: [
      { p: 0.74, zoom: 1.02, x: 0.5, y: 0.5, push: 0, tall: { zoom: 1, x: 0.4, y: 0.5 } },
      { p: 0.895, zoom: 1.32, x: 0.42, y: 0.5, push: 0.36, tall: { zoom: 1.2, x: 0.36, y: 0.5, push: 0.3 } },
    ],
  },
  {
    plate: "kunci",
    from: 0.87,
    to: 1,
    keys: [
      { p: 0.87, zoom: 1.02, x: 0.5, y: 0.5, push: 0, tall: { zoom: 1, x: 0.58, y: 0.5 } },
      { p: 1, zoom: 1.2, x: 0.56, y: 0.54, push: 0.3, tall: { zoom: 1.16, x: 0.56, y: 0.54, push: 0.26 } },
    ],
  },
];

/** Foto yang tampil pada posisi p: foto dasar, foto yang sedang masuk (kalau ada), dan kemajuan sapuannya. */
export function sceneAt(p: number): { base: number; next: number; mix: number } {
  let current = 0;
  for (let index = shots.length - 1; index >= 0; index -= 1) {
    if (p >= shots[index]!.from) {
      current = index;
      break;
    }
  }
  const previous = current - 1;
  if (previous >= 0 && p < shots[previous]!.to) {
    return { base: previous, next: current, mix: smooth(between(p, [shots[current]!.from, shots[previous]!.to])) };
  }
  return { base: current, next: Math.min(shots.length - 1, current + 1), mix: 0 };
}

/** Sudut pandang sebuah foto pada posisi p, dicampur antara susunan lebar dan tinggi. */
export function viewAt(shot: Shot, p: number, tall: number): Required<View> {
  const keys = shot.keys;
  let index = 0;
  while (index < keys.length - 2 && p > keys[index + 1]!.p) index += 1;
  const a = keys[index]!;
  const b = keys[Math.min(keys.length - 1, index + 1)]!;
  const t = smooth(between(p, [a.p, b.p === a.p ? a.p + 1 : b.p]));
  const pick = (key: ViewKey): Required<View> => {
    const wide = { zoom: key.zoom, x: key.x, y: key.y, push: key.push ?? 0 };
    if (!key.tall || tall <= 0) return wide;
    const high = { zoom: key.tall.zoom, x: key.tall.x, y: key.tall.y, push: key.tall.push ?? wide.push };
    return { zoom: lerp(wide.zoom, high.zoom, tall), x: lerp(wide.x, high.x, tall), y: lerp(wide.y, high.y, tall), push: lerp(wide.push, high.push, tall) };
  };
  const from = pick(a);
  const to = pick(b);
  // Perbesaran dicampur secara perkalian supaya laju mendekatnya terasa rata.
  return { zoom: from.zoom * Math.pow(to.zoom / from.zoom, t), x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t), push: lerp(from.push, to.push, t) };
}

/** Saat-saat penting di atas kertas akta dan kartu sertipikat. */
export const beat = {
  /** Empat hasil pemeriksaan muncul satu per satu. */
  checks: [0.112, 0.142, 0.172, 0.202],
  type: [0.282, 0.404] as Range,
  sign: [
    [0.506, 0.532],
    [0.537, 0.562],
    [0.567, 0.589],
    [0.594, 0.618],
  ] as Range[],
  /** Bayangan cap turun, lalu cap menekan kertas. */
  sealDown: [0.654, 0.672] as Range,
  seal: [0.672, 0.676] as Range,
  thud: [0.672, 0.7] as Range,
  /** Nomor akta dicatat dalam daftar. */
  shelf: [0.79, 0.84] as Range,
  /** Kartu sertipikat: nama lama dicoret, nama baru dicatat, lalu disahkan. */
  strike: [0.914, 0.926] as Range,
  name: [0.928, 0.947] as Range,
  valid: [0.951, 0.956] as Range,
};

/** Keadaan tinta di atas kertas pada posisi p: baris ketikan, empat tanda tangan, dan cap. */
export function inkAt(p: number, rows: number): { line: number; sign: [number, number, number, number]; seal: number; press: number; thud: number } {
  const thud = between(p, beat.thud);
  return {
    line: between(p, beat.type) * rows,
    sign: beat.sign.map((range) => between(p, range)) as [number, number, number, number],
    seal: between(p, beat.seal),
    press: p < beat.seal[0] ? smooth(between(p, beat.sealDown)) : 1 - between(p, [beat.seal[0], beat.seal[0] + 0.006]),
    thud: p >= beat.thud[0] && thud < 1 ? Math.exp(-thud * 5) * Math.cos(thud * 26) : 0,
  };
}

/**
 * Matriks 3x3 yang memetakan segi empat sembarang ke bujur sangkar satuan (0,0)-(1,1).
 * Dipakai untuk menempelkan tinta akta tepat di atas kertas pada foto.
 */
export function quadToUnit(quad: [number, number][]): number[] {
  // Dari bujur sangkar satuan ke segi empat, lalu dibalik.
  const [p0, p1, p2, p3] = quad as [[number, number], [number, number], [number, number], [number, number]];
  const dx1 = p1[0] - p2[0];
  const dx2 = p3[0] - p2[0];
  const dy1 = p1[1] - p2[1];
  const dy2 = p3[1] - p2[1];
  const sx = p0[0] - p1[0] + p2[0] - p3[0];
  const sy = p0[1] - p1[1] + p2[1] - p3[1];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  const m = [p1[0] - p0[0] + g * p1[0], p3[0] - p0[0] + h * p3[0], p0[0], p1[1] - p0[1] + g * p1[1], p3[1] - p0[1] + h * p3[1], p0[1], g, h, 1];
  // Balikan matriks 3x3 (baris demi baris).
  const [a, b, c, d, e, f, i, j, k] = m as [number, number, number, number, number, number, number, number, number];
  const A = e * k - f * j;
  const B = -(d * k - f * i);
  const C = d * j - e * i;
  const D = -(b * k - c * j);
  const E = a * k - c * i;
  const F = -(a * j - b * i);
  const G = b * f - c * e;
  const H = -(a * f - c * d);
  const I = a * e - b * d;
  const whole = a * A + b * B + c * C;
  return [A, D, G, B, E, H, C, F, I].map((value) => value / whole);
}

/** Menerapkan matriks baris-demi-baris pada satu titik. */
export function applyMatrix(matrix: number[], x: number, y: number): [number, number] {
  const w = matrix[6]! * x + matrix[7]! * y + matrix[8]!;
  return [(matrix[0]! * x + matrix[1]! * y + matrix[2]!) / w, (matrix[3]! * x + matrix[4]! * y + matrix[5]!) / w];
}
