import type { Text } from "../lib/types.ts";

const t = (id: string, en: string): Text => ({ id, en });

export const faq: { id: string; q: Text; a: Text }[] = [
  {
    id: "beda",
    q: t("Apa beda notaris dan PPAT?", "What is the difference between a notary and a PPAT?"),
    a: t(
      "Notaris membuat akta autentik secara umum: pendirian PT, perjanjian, wasiat, kuasa. PPAT khusus membuat akta tentang tanah: jual beli, hibah, hak tanggungan. Banyak pejabat merangkap keduanya, termasuk kantor ini.",
      "A notary makes authentic deeds in general: company deeds, agreements, wills, powers of attorney. A PPAT makes land deeds specifically: sales, gifts, mortgages. Many officials hold both roles, as this office does.",
    ),
  },
  {
    id: "hadir",
    q: t("Apakah harus datang langsung untuk tanda tangan?", "Do I have to sign in person?"),
    a: t(
      "Ya. Akta wajib dibacakan dan ditandatangani di hadapan notaris, jadi tidak bisa lewat panggilan video. Bila berhalangan, Anda dapat memberi kuasa dengan akta notaris, atau notaris datang ke tempat Anda selama masih dalam wilayah jabatan.",
      "Yes. A deed must be read aloud and signed before the notary, so a video call is not enough. If you cannot attend, you may grant a notarial power of attorney, or the notary can come to you within the area of office.",
    ),
  },
  {
    id: "biaya",
    q: t("Bagaimana biaya ditentukan?", "How are fees set?"),
    a: t(
      "Pajak dan PNBP mengikuti tarif pemerintah dan dibayar langsung ke kas negara atau daerah. Uang jasa dibatasi peraturan dan disepakati di awal, tertulis, sebelum pekerjaan dimulai. Simulasi di halaman ini memisahkan keduanya.",
      "Taxes and state fees follow government rates and go straight to the treasury. Professional fees are capped by regulation and agreed in writing up front, before work begins. The simulator on this page keeps the two apart.",
    ),
  },
  {
    id: "lama",
    q: t("Berapa lama balik nama sertipikat?", "How long does a title transfer take?"),
    a: t(
      "Lazimnya 3 sampai 5 minggu sejak dokumen lengkap. Yang paling memengaruhi adalah validasi pajak dan antrean di Kantor Pertanahan. Posisi berkas dapat dipantau dengan kode berkas di bagian Lacak berkas.",
      "Usually 3 to 5 weeks once documents are complete. Tax validation and the Land Office queue matter most. You can follow the file with its code under Track a file.",
    ),
  },
  {
    id: "covernote",
    q: t("Apakah covernote bisa menggantikan sertipikat?", "Can a covernote replace the certificate?"),
    a: t(
      "Tidak. Covernote hanya keterangan bahwa suatu proses sedang berjalan di kantor notaris. Ia bukan bukti hak dan berlaku untuk waktu terbatas. Keasliannya dapat dicek dengan kode pada dokumen.",
      "No. A covernote only states that a process is under way at the notary's office. It is not proof of title and is valid for a limited time. Its authenticity can be checked with the code on the document.",
    ),
  },
  {
    id: "elektronik",
    q: t("Sertipikat saya masih kertas. Apakah harus diganti elektronik?", "My certificate is on paper. Must it become electronic?"),
    a: t(
      "Sertipikat kertas tetap berlaku. Peralihan ke bentuk elektronik dilakukan Kantor Pertanahan saat ada layanan atas tanah itu, misalnya balik nama atau roya. Kantor membantu menyiapkan akun pemegang haknya.",
      "Paper certificates remain valid. The Land Office converts them when a service is performed on the land, such as a transfer or mortgage release. The office helps set up the holder's account.",
    ),
  },
  {
    id: "netral",
    q: t("Notaris berpihak kepada siapa?", "Whose side is the notary on?"),
    a: t(
      "Tidak kepada siapa pun. Notaris wajib mandiri dan tidak berpihak, menjaga kepentingan semua pihak dalam akta, dan merahasiakan isi akta. Untuk sengketa, yang Anda perlukan adalah advokat.",
      "No one's. A notary must be independent and impartial, protect every party to the deed, and keep its contents confidential. For a dispute, what you need is a lawyer.",
    ),
  },
  {
    id: "data",
    q: t("Bagaimana data dan dokumen saya disimpan?", "How are my data and documents kept?"),
    a: t(
      "Dokumen asli dikembalikan setelah proses selesai, dengan tanda terima. Minuta akta disimpan sebagai protokol notaris. Kode lacak dan kode verifikasi tidak menampilkan nama lengkap atau isi akta.",
      "Originals are returned when the process ends, against a receipt. The original deed is kept in the notary's protocol. Tracking and verification codes never show full names or the contents of a deed.",
    ),
  },
];
