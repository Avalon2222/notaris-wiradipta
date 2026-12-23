import { beat } from "../film/timeline.ts";
import type { ChapterId } from "../film/timeline.ts";
import type { Text } from "../lib/types.ts";

const t = (id: string, en: string): Text => ({ id, en });

export const chapterNames: Record<ChapterId, Text> = {
  periksa: t("Diperiksa", "Checked"),
  susun: t("Disusun", "Drafted"),
  tanda: t("Ditandatangani", "Signed"),
  cap: t("Dicap", "Sealed"),
  arsip: t("Diarsipkan", "Filed"),
  serah: t("Diserahkan", "Handed over"),
};

/** Butir kecil yang muncul satu per satu di dalam keterangan, mengikuti kejadian di foto. */
export type Tick = { at: number; text: Text };

export type Caption = {
  id: string;
  /** Mulai muncul, tampil penuh, mulai hilang, hilang (posisi scroll 0 sampai 1). */
  band: [number, number, number, number];
  side: "left" | "right";
  slim?: boolean;
  kicker: Text;
  title: Text;
  body: Text;
  ticks?: Tick[];
  extra?: "register" | "certificate";
  link?: { href: string; label: Text };
  /** Gambar untuk versi tanpa animasi. */
  still: string;
  alt: Text;
};

const after = (range: readonly [number, number]) => range[1];

export const captions: Caption[] = [
  {
    id: "periksa",
    band: [0.086, 0.104, 0.226, 0.246],
    side: "right",
    kicker: t("01 · Diperiksa", "01 · Checked"),
    title: t("Sebelum akta ditulis, semuanya diperiksa.", "Before a deed is written, everything is checked."),
    body: t(
      "Identitas para pihak dicocokkan, sertipikat dicek ke Kantor Pertanahan, dan pajak dipastikan lunas. Akta baru disusun setelah semuanya bersih.",
      "Identities are matched, the certificate is checked at the Land Office, and taxes are confirmed as paid. Drafting only starts once everything is clear.",
    ),
    ticks: [
      { at: beat.checks[0]!, text: t("Identitas para pihak sesuai", "Identities of the parties match") },
      { at: beat.checks[1]!, text: t("Sertipikat bersih dari sengketa, sita, dan blokir", "Certificate free of disputes, seizure and blocks") },
      { at: beat.checks[2]!, text: t("PBB lunas", "Land and building tax paid") },
      { at: beat.checks[3]!, text: t("PPh dan BPHTB tervalidasi", "Income tax and BPHTB validated") },
    ],
    still: "/film/berkas-sm.webp",
    alt: t("Beberapa lembar dokumen diperiksa di atas meja", "Several documents being reviewed on a desk"),
  },
  {
    id: "susun",
    band: [0.266, 0.286, 0.392, 0.412],
    side: "right",
    kicker: t("02 · Disusun", "02 · Drafted"),
    title: t("Disusun kata demi kata.", "Drafted word by word."),
    body: t(
      "Nama, luas tanah, dan harga ditulis persis seperti dokumen aslinya. Tidak ada singkatan, dan tidak ada ruang kosong yang bisa disisipi kemudian.",
      "Names, land area and price are written exactly as in the source documents. No abbreviations, and no blank space left to be filled in later.",
    ),
    link: { href: "#dokumen", label: t("Lihat dokumen yang perlu disiapkan", "See which documents to prepare") },
    still: "/film/still-susun.webp",
    alt: t("Akta jual beli yang baru selesai diketik di atas kertas", "A freshly typed sale deed on paper"),
  },
  {
    id: "baca",
    band: [0.428, 0.444, 0.478, 0.494],
    side: "left",
    slim: true,
    kicker: t("03 · Ditandatangani", "03 · Signed"),
    title: t("Dibacakan dulu, baru ditandatangani.", "Read aloud first, signed after."),
    body: t("Isi akta dibacakan dan dijelaskan sampai para pihak memahaminya.", "The deed is read aloud and explained until the parties understand it."),
    still: "/film/pena-sm.webp",
    alt: t("Pena tinta di atas kertas", "A fountain pen resting on paper"),
  },
  {
    id: "tanda",
    band: [0.5, 0.514, 0.634, 0.648],
    side: "right",
    kicker: t("Di hadapan pejabat", "Before the official"),
    title: t("Semua hadir, semua menandatangani.", "Everyone present, everyone signs."),
    body: t(
      "Para pihak, dua orang saksi, dan pejabat menandatangani pada hari yang sama. Karena itu akta ini menjadi alat bukti yang sempurna.",
      "The parties, two witnesses and the official sign on the same day. That is what makes this deed full legal proof.",
    ),
    ticks: [
      { at: after(beat.sign[0]!), text: t("Pihak pertama (penjual)", "First party (seller)") },
      { at: after(beat.sign[1]!), text: t("Pihak kedua (pembeli)", "Second party (buyer)") },
      { at: after(beat.sign[2]!), text: t("Dua orang saksi", "Two witnesses") },
      { at: after(beat.sign[3]!), text: t("Pejabat Pembuat Akta Tanah", "Land Deed Official") },
    ],
    still: "/film/still-tanda.webp",
    alt: t("Akta yang sudah ditandatangani para pihak, saksi, dan pejabat", "The deed signed by the parties, witnesses and the official"),
  },
  {
    id: "cap",
    band: [0.652, 0.664, 0.724, 0.742],
    side: "right",
    kicker: t("04 · Dicap", "04 · Sealed"),
    title: t("Dicap dan diberi nomor.", "Sealed and numbered."),
    body: t(
      "Cap jabatan dan nomor urut menandai akta ini sebagai akta autentik yang dibuat oleh pejabat berwenang.",
      "The seal of office and a serial number mark this as an authentic deed made by an authorised official.",
    ),
    still: "/film/still-cap.webp",
    alt: t("Cap jabatan berwarna merah di samping tanda tangan pejabat", "A red seal of office beside the official's signature"),
  },
  {
    id: "arsip",
    band: [0.766, 0.786, 0.852, 0.872],
    side: "left",
    kicker: t("05 · Diarsipkan", "05 · Filed"),
    title: t("Aslinya disimpan, salinannya untuk Anda.", "The original is kept, the copy is yours."),
    body: t(
      "Akta asli (minuta) disimpan dalam protokol kantor dan dicatat di buku daftar akta. Para pihak menerima salinan yang sama bunyinya.",
      "The original deed (the minuta) stays in the office protocol and is entered in the register of deeds. The parties receive a copy with the same wording.",
    ),
    extra: "register",
    still: "/film/arsip-sm.webp",
    alt: t("Berkas lama tersusun rapat di rak arsip", "Old files packed tightly on an archive shelf"),
  },
  {
    id: "serah",
    band: [0.892, 0.906, 0.966, 0.979],
    side: "left",
    kicker: t("06 · Diserahkan", "06 · Handed over"),
    title: t("Nama di sertipikat berganti.", "The name on the certificate changes."),
    body: t(
      "Akta didaftarkan ke Kantor Pertanahan paling lambat tujuh hari kerja. Setelah balik nama selesai, sertipikat diserahkan kepada pemilik barunya.",
      "The deed is filed with the Land Office within seven working days. Once the transfer is done, the certificate is handed to its new owner.",
    ),
    extra: "certificate",
    still: "/film/kunci-sm.webp",
    alt: t("Seikat kunci rumah di atas meja kayu", "A bunch of house keys on a wooden table"),
  },
];
