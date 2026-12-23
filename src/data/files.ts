import type { Text } from "../lib/types.ts";

const t = (id: string, en: string): Text => ({ id, en });

/** Tahap pekerjaan beserta lamanya dalam hari kerja. */
export type Stage = { id: string; name: Text; note: Text; days: number; by: Text };

const office = t("Kantor", "Office");
const land = t("Kantor Pertanahan", "Land Office");
const client = t("Para pihak", "The parties");

export const flows: Record<string, Stage[]> = {
  ajb: [
    { id: "terima", name: t("Berkas diterima", "File received"), note: t("Dokumen diperiksa kelengkapannya dan diberi nomor berkas.", "Documents are checked for completeness and given a file number."), days: 1, by: office },
    { id: "cek", name: t("Pengecekan sertipikat", "Certificate check"), note: t("Sertipikat dicocokkan dengan buku tanah di Kantor Pertanahan.", "The certificate is matched against the land book at the Land Office."), days: 3, by: land },
    { id: "pajak", name: t("Pajak dibayar & divalidasi", "Taxes paid & validated"), note: t("PPh penjual dan BPHTB pembeli dibayar, lalu divalidasi.", "The seller's income tax and the buyer's BPHTB are paid, then validated."), days: 5, by: client },
    { id: "akta", name: t("Akta ditandatangani", "Deed signed"), note: t("Akta dibacakan dan ditandatangani di hadapan PPAT.", "The deed is read aloud and signed before the PPAT."), days: 1, by: office },
    { id: "daftar", name: t("Didaftarkan untuk balik nama", "Filed for transfer"), note: t("Akta disampaikan ke Kantor Pertanahan dalam 7 hari kerja.", "The deed is delivered to the Land Office within 7 working days."), days: 3, by: office },
    { id: "proses", name: t("Proses balik nama", "Transfer in progress"), note: t("Nama pemegang hak diganti di buku tanah dan sertipikat.", "The holder's name is changed in the land book and the certificate."), days: 7, by: land },
    { id: "serah", name: t("Sertipikat siap diambil", "Certificate ready"), note: t("Sertipikat dan salinan akta diserahkan dengan tanda terima.", "The certificate and a copy of the deed are handed over against a receipt."), days: 0, by: office },
  ],
  pt: [
    { id: "terima", name: t("Berkas diterima", "File received"), note: t("Data pendiri dan rencana usaha diperiksa.", "Founder details and the business plan are checked."), days: 1, by: office },
    { id: "nama", name: t("Nama dipesan", "Name reserved"), note: t("Nama PT dicek dan dipesan.", "The company name is checked and reserved."), days: 1, by: office },
    { id: "akta", name: t("Akta ditandatangani", "Deed signed"), note: t("Akta pendirian dibacakan dan ditandatangani para pendiri.", "The deed of establishment is read aloud and signed by the founders."), days: 2, by: office },
    { id: "sk", name: t("Pengesahan badan hukum", "Legal entity approval"), note: t("Permohonan diajukan secara daring sampai SK terbit.", "The application is filed online until the decree is issued."), days: 2, by: office },
    { id: "nib", name: t("NPWP & NIB", "Tax ID & business ID"), note: t("NPWP badan dan NIB diurus lewat sistem perizinan.", "The tax ID and business ID are obtained through the licensing system."), days: 2, by: office },
    { id: "serah", name: t("Dokumen siap diambil", "Documents ready"), note: t("Salinan akta, SK, NPWP, dan NIB diserahkan.", "Copies of the deed, decree, tax ID and business ID are handed over."), days: 0, by: office },
  ],
  apht: [
    { id: "terima", name: t("Berkas diterima", "File received"), note: t("Order dari bank dan dokumen jaminan diperiksa.", "The bank's order and the collateral documents are checked."), days: 1, by: office },
    { id: "cek", name: t("Pengecekan sertipikat", "Certificate check"), note: t("Sertipikat dicek ke Kantor Pertanahan.", "The certificate is checked at the Land Office."), days: 3, by: land },
    { id: "akta", name: t("Akad & akta ditandatangani", "Closing & deeds signed"), note: t("Akta dibacakan dan ditandatangani saat akad kredit.", "The deeds are read aloud and signed at loan closing."), days: 1, by: office },
    { id: "daftar", name: t("Didaftarkan secara elektronik", "Filed electronically"), note: t("APHT didaftarkan lewat layanan hak tanggungan elektronik.", "The APHT is filed through the electronic mortgage service."), days: 2, by: office },
    { id: "proses", name: t("Menunggu penerbitan", "Awaiting issuance"), note: t("Sertipikat hak tanggungan terbit pada hari ke-7.", "The mortgage certificate is issued on the 7th day."), days: 7, by: land },
    { id: "serah", name: t("Diserahkan ke bank", "Handed to the bank"), note: t("Sertipikat dan salinan akta diteruskan ke bank.", "The certificate and copies of the deeds go to the bank."), days: 0, by: office },
  ],
  waris: [
    { id: "terima", name: t("Berkas diterima", "File received"), note: t("Dokumen pewaris dan ahli waris diperiksa.", "Documents of the deceased and the heirs are checked."), days: 2, by: office },
    { id: "skw", name: t("Keterangan waris", "Inheritance certificate"), note: t("Daftar wasiat dicek, lalu keterangan waris dibuat.", "The will register is checked, then the certificate is prepared."), days: 6, by: office },
    { id: "pajak", name: t("BPHTB waris divalidasi", "Inheritance BPHTB validated"), note: t("BPHTB dibayar dan surat bebas PPh dimohonkan.", "BPHTB is paid and the income tax exemption is requested."), days: 6, by: client },
    { id: "proses", name: t("Proses balik nama", "Transfer in progress"), note: t("Sertipikat dibalik nama ke para ahli waris.", "The certificate is transferred to the heirs."), days: 9, by: land },
    { id: "serah", name: t("Sertipikat siap diambil", "Certificate ready"), note: t("Sertipikat diserahkan dengan tanda terima.", "The certificate is handed over against a receipt."), days: 0, by: office },
  ],
};

/** Berkas contoh. Tanggalnya dihitung mundur dari hari ini, jadi selalu terlihat sedang berjalan. */
export type FileSample = {
  code: string;
  flow: keyof typeof flows;
  service: string;
  title: Text;
  /** Nama disamarkan: kode hanya dipegang para pihak. */
  parties: string;
  /** Berapa hari kerja yang lalu berkas diterima. */
  age: number;
  /** Catatan dari kantor untuk para pihak. */
  note?: Text;
};

export const samples: FileSample[] = [
  { code: "NW-2612-0147", flow: "ajb", service: "ajb", title: t("Jual beli rumah, Kebayoran Baru", "House sale, Kebayoran Baru"), parties: "B*** A*** → K*** M***", age: 11, note: t("Akta No. 147/2026 sudah ditandatangani. Balik nama sedang menunggu giliran.", "Deed No. 147/2026 is signed. The transfer is waiting its turn.") },
  { code: "NW-2612-0152", flow: "apht", service: "apht", title: t("Hak tanggungan KPR, Cilandak", "Mortgage, Cilandak"), parties: "R*** P*** · Bank", age: 3, note: t("Akad dijadwalkan setelah hasil pengecekan keluar.", "Closing is scheduled once the check result is out.") },
  { code: "NW-2611-0131", flow: "pt", service: "pt", title: t("Pendirian PT, bidang logistik", "Company set-up, logistics"), parties: "PT S*** L*** N***", age: 14, note: t("Semua dokumen sudah dapat diambil pada jam kerja.", "All documents can be collected during office hours.") },
  { code: "NW-2611-0118", flow: "waris", service: "waris", title: t("Balik nama waris, Pasar Minggu", "Inheritance transfer, Pasar Minggu"), parties: "Ahli waris Alm. H*** S***", age: 12 },
];

/** Dokumen contoh yang bisa dicek keasliannya. Masa berlaku dihitung dari hari ini. */
export type IssuedSample = {
  code: string;
  kind: "covernote" | "legalisasi" | "waarmerking" | "salinan";
  number: string;
  about: Text;
  /** Berapa hari yang lalu dokumen diterbitkan. */
  age: number;
  /** Masa berlaku dalam hari sejak terbit; kosong berarti tidak berbatas waktu. */
  valid?: number;
  revoked?: Text;
};

export const issued: IssuedSample[] = [
  { code: "CN-0147-2612", kind: "covernote", number: "147/CN/NW/XII/2026", about: t("Keterangan proses balik nama, satu bidang tanah di Jakarta Selatan", "Statement of a title transfer in progress, one parcel in South Jakarta"), age: 6, valid: 90 },
  { code: "CN-0098-2609", kind: "covernote", number: "098/CN/NW/IX/2026", about: t("Keterangan proses pemasangan hak tanggungan", "Statement of a mortgage registration in progress"), age: 104, valid: 90 },
  { code: "LG-0412-2612", kind: "legalisasi", number: "412/L/NW/XII/2026", about: t("Legalisasi tanda tangan pada surat perjanjian, 2 penanda tangan", "Signature legalisation on an agreement, 2 signers"), age: 2 },
  { code: "WM-0077-2611", kind: "waarmerking", number: "077/W/NW/XI/2026", about: t("Pembukuan surat pernyataan di bawah tangan", "Registration of a private statement"), age: 33 },
  { code: "SA-0131-2611", kind: "salinan", number: "Salinan Akta No. 131", about: t("Salinan akta pendirian perseroan terbatas", "Copy of a deed of establishment of a limited company"), age: 12 },
  { code: "CN-0062-2607", kind: "covernote", number: "062/CN/NW/VII/2026", about: t("Keterangan proses balik nama", "Statement of a title transfer in progress"), age: 150, valid: 90, revoked: t("Dicabut karena proses sudah selesai dan sertipikat telah diserahkan.", "Withdrawn because the process is complete and the certificate has been handed over.") },
];
