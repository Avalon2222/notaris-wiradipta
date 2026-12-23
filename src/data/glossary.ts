import type { Text } from "../lib/types.ts";

export type Term = { id: string; term: string; also?: string[]; means: Text };

const t = (id: string, en: string): Text => ({ id, en });

/** Istilah yang sering muncul di kantor notaris, dijelaskan dengan bahasa sehari-hari. */
export const glossary: Term[] = [
  { id: "akta-autentik", term: "Akta autentik", also: ["akta otentik", "authentic deed"], means: t("Akta yang dibuat oleh atau di hadapan pejabat umum yang berwenang. Di pengadilan, isinya dianggap benar sampai ada yang membuktikan sebaliknya.", "A deed made by or before an authorised public official. In court its contents stand as true until proven otherwise.") },
  { id: "notaris", term: "Notaris", means: t("Pejabat umum yang berwenang membuat akta autentik, misalnya akta pendirian PT, perjanjian, wasiat, dan kuasa.", "A public official authorised to make authentic deeds such as company deeds, agreements, wills and powers of attorney.") },
  { id: "ppat", term: "PPAT", also: ["pejabat pembuat akta tanah"], means: t("Pejabat Pembuat Akta Tanah. Membuat akta untuk peralihan dan pembebanan hak atas tanah, seperti jual beli, hibah, dan hak tanggungan.", "Land Deed Official. Makes deeds for transferring and encumbering land rights, such as sales, gifts and mortgages.") },
  { id: "ajb", term: "AJB", also: ["akta jual beli"], means: t("Akta Jual Beli. Bukti sah bahwa hak atas tanah sudah berpindah dari penjual ke pembeli, dan dasar untuk balik nama sertipikat.", "Sale and Purchase Deed. Legal proof that the land right has passed from seller to buyer, and the basis for transferring the certificate.") },
  { id: "ppjb", term: "PPJB", also: ["pengikatan jual beli"], means: t("Perjanjian Pengikatan Jual Beli. Janji untuk berjual beli saat syaratnya belum lengkap; hak atas tanah belum berpindah sampai AJB dibuat.", "Conditional Sale and Purchase Agreement. A promise to transact while conditions are pending; title does not pass until the AJB is made.") },
  { id: "bphtb", term: "BPHTB", means: t("Bea Perolehan Hak atas Tanah dan Bangunan. Pajak daerah yang dibayar pihak yang memperoleh hak, misalnya pembeli atau ahli waris.", "Duty on the Acquisition of Land and Building Rights. A local tax paid by whoever acquires the right, such as a buyer or heir.") },
  { id: "npoptkp", term: "NPOPTKP", means: t("Nilai Perolehan Objek Pajak Tidak Kena Pajak. Bagian nilai yang tidak dikenai BPHTB; besarnya ditetapkan tiap daerah.", "The tax-free portion of the acquisition value for BPHTB; each region sets its own amount.") },
  { id: "njop", term: "NJOP", means: t("Nilai Jual Objek Pajak. Nilai tanah dan bangunan menurut pemerintah daerah, tercantum di SPPT PBB.", "The taxable sale value of land and buildings set by the local government, shown on the land tax notice.") },
  { id: "pph", term: "PPh final", also: ["pph pengalihan"], means: t("Pajak penghasilan yang dibayar penjual atas pengalihan tanah atau bangunan, umumnya 2,5% dari nilai pengalihan.", "Income tax paid by the seller on a transfer of land or buildings, generally 2.5% of the transfer value.") },
  { id: "pnbp", term: "PNBP", means: t("Penerimaan Negara Bukan Pajak. Biaya resmi layanan pemerintah, misalnya pengecekan sertipikat, balik nama, dan pengesahan PT.", "Non-tax state revenue: official fees for government services such as certificate checks, title transfers and company approval.") },
  { id: "sertipikat", term: "Sertipikat", also: ["sertifikat tanah", "shm"], means: t("Tanda bukti hak atas tanah yang diterbitkan Kantor Pertanahan. Kini juga terbit dalam bentuk elektronik.", "Proof of a land right issued by the Land Office. It is now also issued in electronic form.") },
  { id: "shm", term: "Hak Milik", also: ["shm"], means: t("Hak atas tanah yang terkuat dan terpenuh, turun-temurun, dan hanya dapat dimiliki warga negara Indonesia.", "The strongest and fullest land right, hereditary, and available only to Indonesian citizens.") },
  { id: "hgb", term: "HGB", also: ["hak guna bangunan"], means: t("Hak Guna Bangunan. Hak mendirikan dan memiliki bangunan di atas tanah untuk jangka waktu tertentu yang dapat diperpanjang.", "Right to Build. The right to erect and own buildings on land for a fixed, extendable term.") },
  { id: "balik-nama", term: "Balik nama", means: t("Penggantian nama pemegang hak di buku tanah dan sertipikat setelah jual beli, hibah, atau waris.", "Changing the holder's name in the land book and certificate after a sale, gift or inheritance.") },
  { id: "pengecekan", term: "Pengecekan sertipikat", also: ["cek sertifikat"], means: t("Pencocokan sertipikat dengan buku tanah di Kantor Pertanahan untuk memastikan tidak ada sengketa, sita, atau blokir.", "Matching the certificate against the land book at the Land Office to confirm there is no dispute, seizure or block.") },
  { id: "hak-tanggungan", term: "Hak tanggungan", also: ["ht"], means: t("Jaminan utang atas tanah. Memberi bank hak didahulukan bila debitur gagal membayar.", "Security over land for a debt. It gives the bank priority if the borrower defaults.") },
  { id: "apht", term: "APHT", means: t("Akta Pemberian Hak Tanggungan. Akta PPAT yang membebankan tanah sebagai jaminan kredit.", "Deed of Mortgage. The PPAT deed that encumbers land as loan collateral.") },
  { id: "skmht", term: "SKMHT", means: t("Surat Kuasa Membebankan Hak Tanggungan. Kuasa kepada bank untuk menandatangani APHT, dipakai bila APHT belum dapat langsung dibuat.", "Power of Attorney to Encumber. Authorises the bank to sign the APHT when it cannot be made straight away.") },
  { id: "roya", term: "Roya", means: t("Penghapusan catatan hak tanggungan dari sertipikat setelah utang lunas.", "Removing the mortgage entry from the certificate once the debt is repaid.") },
  { id: "covernote", term: "Covernote", also: ["cover note", "surat keterangan notaris"], means: t("Surat keterangan dari notaris bahwa suatu proses masih berjalan. Bukan pengganti akta atau sertipikat, dan berlaku untuk waktu terbatas.", "A notary's statement that a process is under way. It does not replace a deed or certificate and is valid for a limited time.") },
  { id: "minuta", term: "Minuta akta", means: t("Akta asli yang memuat tanda tangan para pihak, saksi, dan notaris. Disimpan sebagai bagian dari protokol notaris dan tidak keluar dari kantor.", "The original deed bearing the signatures of the parties, witnesses and notary. Kept in the notary's protocol and never leaves the office.") },
  { id: "salinan", term: "Salinan akta", means: t("Salinan kata demi kata dari minuta yang diberikan kepada para pihak, dengan keterangan bahwa bunyinya sama.", "A word-for-word copy of the original given to the parties, stating that it reads the same.") },
  { id: "protokol", term: "Protokol notaris", means: t("Kumpulan dokumen yang merupakan arsip negara dan wajib disimpan serta dipelihara notaris.", "The collection of documents that form a state archive, which the notary must keep and maintain.") },
  { id: "legalisasi", term: "Legalisasi", means: t("Pengesahan tanda tangan pada surat di bawah tangan. Penanda tangan membubuhkannya di hadapan notaris.", "Certification of a signature on a private document. The signer signs in front of the notary.") },
  { id: "waarmerking", term: "Waarmerking", also: ["warmerking", "pembukuan"], means: t("Pembukuan surat di bawah tangan yang sudah ditandatangani. Notaris hanya mencatat bahwa surat itu ada pada tanggal tersebut.", "Registering a private document that is already signed. The notary only records that it existed on that date.") },
  { id: "bawah-tangan", term: "Surat di bawah tangan", means: t("Surat yang dibuat para pihak sendiri tanpa pejabat umum. Tetap sah, tetapi kekuatan buktinya di bawah akta autentik.", "A document made by the parties themselves without a public official. Valid, but with less evidentiary weight than an authentic deed.") },
  { id: "saksi", term: "Saksi akta", means: t("Dua orang yang hadir saat akta dibacakan dan ditandatangani. Biasanya pegawai kantor notaris.", "Two people present when a deed is read and signed. Usually staff of the notary's office.") },
  { id: "wilayah-jabatan", term: "Wilayah jabatan", means: t("Wilayah tempat notaris berwenang membuat akta, yaitu satu provinsi dari tempat kedudukannya.", "The area where a notary may make deeds: the province of their seat.") },
  { id: "skw", term: "Keterangan waris", also: ["skw", "surat keterangan waris"], means: t("Dokumen yang menyatakan siapa saja ahli waris seseorang. Diperlukan bank dan Kantor Pertanahan.", "A document stating who a person's heirs are. Banks and the Land Office require it.") },
  { id: "kbli", term: "KBLI", means: t("Klasifikasi Baku Lapangan Usaha Indonesia. Kode bidang usaha yang dicantumkan di akta dan NIB.", "Indonesia's standard industrial classification: the business codes listed in the deed and business ID.") },
  { id: "nib", term: "NIB", means: t("Nomor Induk Berusaha. Identitas pelaku usaha yang terbit dari sistem perizinan berusaha.", "Business Identification Number, issued through the business licensing system.") },
];

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** Mencari istilah dari kata bebas; cocok dengan nama, nama lain, maupun isi penjelasan. */
export function findTerms(query: string): Term[] {
  const text = plain(query);
  if (!text) return glossary;
  return glossary.filter((item) => [item.term, ...(item.also ?? []), item.means.id, item.means.en].some((field) => plain(field).includes(text)));
}

/** Mencari istilah yang disebut di dalam sebuah kalimat, misalnya "apa beda legalisasi dan waarmerking?". */
export function termsIn(sentence: string): Term[] {
  const text = ` ${plain(sentence)} `;
  const hits: { term: Term; at: number; length: number }[] = [];
  for (const item of glossary) {
    let best: { at: number; length: number } | null = null;
    for (const name of [item.term, ...(item.also ?? [])]) {
      const needle = plain(name);
      const at = text.indexOf(` ${needle} `);
      if (at >= 0 && (!best || needle.length > best.length)) best = { at, length: needle.length };
    }
    if (best) hits.push({ term: item, ...best });
  }
  // Istilah yang lebih panjang menang atas istilah pendek di tempat yang sama ("minuta akta" atas "akta").
  const kept = hits.filter((hit) => !hits.some((other) => other !== hit && other.length > hit.length && other.at <= hit.at && other.at + other.length >= hit.at + hit.length));
  return kept.sort((a, b) => a.at - b.at).map((hit) => hit.term);
}
