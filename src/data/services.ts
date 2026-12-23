import type { CostKind } from "../lib/cost.ts";
import type { Text } from "../lib/types.ts";

export type GroupId = "tanah" | "usaha" | "keluarga" | "perjanjian" | "legalisasi";
export type Party = "objek" | "penjual" | "pembeli" | "pemberi" | "penerima" | "ahliwaris" | "debitur" | "pemilik" | "pendiri" | "badan" | "pasangan" | "pihak" | "pemohon";

export type Ask = { id: string; ask: Text; options: { id: string; label: Text }[] };
export type Doc = { id: string; party: Party; text: Text; note?: Text; when?: Record<string, string[]> };

export type Service = {
  id: string;
  group: GroupId;
  name: Text;
  short: Text;
  /** Siapa pejabatnya: akta PPAT untuk pertanahan, akta notaris untuk selebihnya. */
  role: "ppat" | "notaris";
  who: Text;
  time: Text;
  steps: Text[];
  costs: Text[];
  basis: string[];
  asks: Ask[];
  docs: Doc[];
  calc?: CostKind;
  /** Kata yang biasa dipakai orang saat mencari layanan ini. */
  keys: string[];
};

const t = (id: string, en: string): Text => ({ id, en });

export const groups: { id: GroupId; name: Text; note: Text }[] = [
  { id: "tanah", name: t("Tanah & bangunan", "Land & property"), note: t("Akta PPAT dan pendaftarannya di Kantor Pertanahan", "PPAT deeds and their registration at the Land Office") },
  { id: "usaha", name: t("Badan usaha", "Business entities"), note: t("Pendirian, perubahan, dan rapat pemegang saham", "Set-up, amendments and shareholder meetings") },
  { id: "keluarga", name: t("Keluarga & waris", "Family & inheritance"), note: t("Perjanjian perkawinan, wasiat, dan keterangan waris", "Marital agreements, wills and inheritance certificates") },
  { id: "perjanjian", name: t("Perjanjian & kuasa", "Agreements & powers"), note: t("Akta autentik untuk kesepakatan dan jaminan", "Authentic deeds for agreements and security") },
  { id: "legalisasi", name: t("Legalisasi", "Legalisation"), note: t("Pengesahan tanda tangan, pembukuan surat, dan salinan", "Signature certification, registration and certified copies") },
];

export const partyName: Record<Party, Text> = {
  objek: t("Dokumen tanah & bangunan", "Property documents"),
  penjual: t("Penjual", "Seller"),
  pembeli: t("Pembeli", "Buyer"),
  pemberi: t("Pemberi hibah", "Giver"),
  penerima: t("Penerima hibah", "Recipient"),
  ahliwaris: t("Ahli waris", "Heirs"),
  debitur: t("Debitur", "Borrower"),
  pemilik: t("Pemilik jaminan", "Owner of the collateral"),
  pendiri: t("Para pendiri & pengurus", "Founders & officers"),
  badan: t("Dokumen badan usaha", "Entity documents"),
  pasangan: t("Calon suami & istri", "The couple"),
  pihak: t("Para pihak", "The parties"),
  pemohon: t("Pemohon", "Applicant"),
};

const marriedAsk = (id: string, who: Text): Ask => ({
  id,
  ask: who,
  options: [
    { id: "menikah", label: t("Menikah", "Married") },
    { id: "lajang", label: t("Belum menikah", "Never married") },
    { id: "cerai", label: t("Cerai hidup", "Divorced") },
    { id: "wafat", label: t("Pasangan sudah wafat", "Spouse has passed away") },
  ],
});

/** Pilihan pertama menjadi jawaban awal. */
const yesNo = (id: string, ask: Text, yes = t("Ya", "Yes"), no = t("Tidak", "No"), first: "ya" | "tidak" = "tidak"): Ask => {
  const options = [{ id: "tidak", label: no }, { id: "ya", label: yes }];
  return { id, ask, options: first === "ya" ? options.reverse() : options };
};

const person = (party: Party, prefix: string): Doc[] => [
  { id: `${prefix}-ktp`, party, text: t("KTP elektronik", "National ID card (e-KTP)") },
  { id: `${prefix}-kk`, party, text: t("Kartu Keluarga", "Family card (KK)") },
  { id: `${prefix}-npwp`, party, text: t("NPWP", "Tax ID (NPWP)") },
];

const marital = (party: Party, prefix: string, ask: string): Doc[] => [
  { id: `${prefix}-nikah`, party, text: t("Akta atau buku nikah, dan KTP pasangan", "Marriage certificate and the spouse's ID"), note: t("Pasangan ikut hadir untuk memberi persetujuan.", "The spouse attends to give consent."), when: { [ask]: ["menikah"] } },
  { id: `${prefix}-lajang`, party, text: t("Surat pernyataan belum menikah", "Statement of never having married"), when: { [ask]: ["lajang"] } },
  { id: `${prefix}-cerai`, party, text: t("Akta cerai dan pembagian harta bersama", "Divorce certificate and division of marital property"), when: { [ask]: ["cerai"] } },
  { id: `${prefix}-wafat`, party, text: t("Akta kematian pasangan dan surat keterangan waris", "Spouse's death certificate and inheritance certificate"), note: t("Para ahli waris ikut memberi persetujuan.", "The heirs also give their consent."), when: { [ask]: ["wafat"] } },
];

const land = (building = true): Doc[] => [
  { id: "sertipikat", party: "objek", text: t("Sertipikat asli", "Original land certificate"), note: t("Untuk sertipikat elektronik: akun pemegang hak sudah aktif.", "For an electronic certificate: the holder's account is active.") },
  { id: "pbb", party: "objek", text: t("SPPT PBB tahun berjalan dan bukti lunasnya", "Current-year land tax notice (SPPT PBB) and proof of payment"), note: t("Biasanya diminta bukti lunas lima tahun terakhir.", "Proof for the last five years is usually requested.") },
  ...(building ? [{ id: "pbg", party: "objek" as Party, text: t("IMB atau PBG", "Building permit (IMB or PBG)"), when: { bangunan: ["ya"] } }] : []),
];

export const services: Service[] = [
  {
    id: "ajb",
    group: "tanah",
    name: t("Jual beli tanah & bangunan (AJB)", "Sale and purchase of property (AJB)"),
    short: t("Akta jual beli di hadapan PPAT, lalu sertipikat dibalik nama ke pembeli.", "A sale deed before the PPAT, then the certificate is transferred to the buyer."),
    role: "ppat",
    who: t("Penjual dan pasangannya, pembeli, dan dua orang saksi dari kantor.", "The seller and spouse, the buyer, and two witnesses from the office."),
    time: t("Lazimnya 3–5 minggu sejak dokumen lengkap, tergantung antrean Kantor Pertanahan dan validasi pajak.", "Usually 3–5 weeks once documents are complete, depending on the Land Office and tax validation queues."),
    steps: [
      t("Sertipikat dicek ke Kantor Pertanahan: bersih dari sengketa, sita, dan blokir.", "The certificate is checked at the Land Office: free of disputes, seizure and blocks."),
      t("Pajak dihitung dan dibayar: PPh oleh penjual, BPHTB oleh pembeli, lalu divalidasi.", "Taxes are calculated and paid: income tax by the seller, BPHTB by the buyer, then validated."),
      t("Akta dibacakan dan ditandatangani di hadapan PPAT; harga dilunasi sesuai kesepakatan.", "The deed is read aloud and signed before the PPAT; the price is settled as agreed."),
      t("Akta disampaikan ke Kantor Pertanahan paling lambat 7 hari kerja setelah ditandatangani.", "The deed is delivered to the Land Office within 7 working days of signing."),
      t("Sertipikat atas nama pembeli diserahkan bersama salinan akta.", "The certificate in the buyer's name is handed over with a copy of the deed."),
    ],
    costs: [
      t("BPHTB 5% dari nilai setelah dikurangi nilai tidak kena pajak (pembeli)", "BPHTB at 5% of the value above the tax-free amount (buyer)"),
      t("PPh final 2,5% dari harga jual (penjual)", "Final income tax at 2.5% of the price (seller)"),
      t("PNBP pengecekan dan balik nama di Kantor Pertanahan", "Land Office fees for the check and the transfer"),
      t("Uang jasa PPAT, paling banyak 1% dan bertingkat menurun", "PPAT fee, capped at 1% on a sliding scale"),
    ],
    basis: ["PP 24/1997", "PP 37/1998 jo. PP 24/2016", "UU 1/2022", "PP 34/2016", "Permen ATR/BPN 33/2021"],
    asks: [
      marriedAsk("penjual", t("Status perkawinan penjual", "Seller's marital status")),
      yesNo("bangunan", t("Ada bangunan di atas tanah?", "Is there a building on the land?"), t("Ada bangunan", "Yes, a building"), t("Tanah kosong", "Vacant land"), "ya"),
      yesNo("kpr", t("Pembeli memakai KPR?", "Is the buyer using a mortgage?")),
    ],
    docs: [
      ...land(),
      ...person("penjual", "jual"),
      ...marital("penjual", "jual", "penjual"),
      { id: "jual-pph", party: "penjual", text: t("Bukti setor PPh final yang sudah divalidasi", "Validated proof of final income tax payment"), note: t("Kantor membantu menghitung dan memvalidasi.", "The office helps calculate and validate it.") },
      ...person("pembeli", "beli"),
      { id: "beli-nikah", party: "pembeli", text: t("Akta atau buku nikah (bila sudah menikah)", "Marriage certificate (if married)") },
      { id: "beli-bphtb", party: "pembeli", text: t("Bukti setor BPHTB yang sudah divalidasi", "Validated proof of BPHTB payment"), note: t("Kantor membantu menghitung dan memvalidasi.", "The office helps calculate and validate it.") },
      { id: "beli-sp3k", party: "pembeli", text: t("Surat persetujuan kredit dari bank (SP3K)", "Loan approval letter from the bank (SP3K)"), note: t("Akta kredit dan hak tanggungan ditandatangani pada hari yang sama.", "The loan and mortgage deeds are signed on the same day."), when: { kpr: ["ya"] } },
    ],
    calc: "jualbeli",
    keys: ["jual", "beli", "rumah", "tanah", "ajb", "balik nama", "apartemen", "ruko", "properti", "sell", "buy", "house", "land", "property", "transfer"],
  },
  {
    id: "hibah",
    group: "tanah",
    name: t("Hibah tanah & bangunan", "Gift of property"),
    short: t("Pemberian tanah atau bangunan saat pemberi masih hidup, misalnya dari orang tua ke anak.", "Giving land or a building during the giver's lifetime, for example from parent to child."),
    role: "ppat",
    who: t("Pemberi hibah dan pasangannya, penerima hibah, dan dua orang saksi.", "The giver and spouse, the recipient, and two witnesses."),
    time: t("Lazimnya 3–5 minggu sejak dokumen lengkap.", "Usually 3–5 weeks once documents are complete."),
    steps: [
      t("Sertipikat dicek ke Kantor Pertanahan.", "The certificate is checked at the Land Office."),
      t("BPHTB dibayar penerima; hibah orang tua ke anak kandung dimohonkan surat bebas PPh.", "The recipient pays BPHTB; a parent-to-child gift applies for an income tax exemption letter."),
      t("Akta hibah dibacakan dan ditandatangani di hadapan PPAT.", "The gift deed is read aloud and signed before the PPAT."),
      t("Balik nama didaftarkan, lalu sertipikat diserahkan ke penerima.", "The transfer is registered and the certificate handed to the recipient."),
    ],
    costs: [
      t("BPHTB 5% dari nilai pasar setelah dikurangi nilai tidak kena pajak (penerima)", "BPHTB at 5% of market value above the tax-free amount (recipient)"),
      t("PPh final 2,5%, dikecualikan untuk hibah orang tua dan anak kandung", "Final income tax at 2.5%, exempt between parent and child"),
      t("PNBP pengecekan dan balik nama", "Land Office fees for the check and the transfer"),
      t("Uang jasa PPAT sesuai batas peraturan", "PPAT fee within the regulated cap"),
    ],
    basis: ["PP 24/1997", "UU 1/2022", "PP 34/2016", "KUH Perdata Pasal 1666"],
    asks: [
      marriedAsk("pemberi", t("Status perkawinan pemberi hibah", "Giver's marital status")),
      yesNo("keluarga", t("Hibah antara orang tua dan anak kandung?", "Is this a gift between parent and child?")),
      yesNo("bangunan", t("Ada bangunan di atas tanah?", "Is there a building on the land?"), t("Ada bangunan", "Yes, a building"), t("Tanah kosong", "Vacant land"), "ya"),
    ],
    docs: [
      ...land(),
      ...person("pemberi", "beri"),
      ...marital("pemberi", "beri", "pemberi"),
      { id: "beri-setuju", party: "pemberi", text: t("Persetujuan anak-anak yang lain", "Consent of the other children"), note: t("Supaya hibah tidak dipersoalkan saat pembagian waris.", "So the gift is not contested when the estate is divided."), when: { keluarga: ["ya"] } },
      { id: "beri-skb", party: "pemberi", text: t("Akta kelahiran penerima untuk permohonan bebas PPh", "Recipient's birth certificate for the income tax exemption"), when: { keluarga: ["ya"] } },
      ...person("penerima", "terima"),
      { id: "terima-bphtb", party: "penerima", text: t("Bukti setor BPHTB yang sudah divalidasi", "Validated proof of BPHTB payment") },
    ],
    calc: "hibah",
    keys: ["hibah", "kasih", "beri", "orang tua", "anak", "gift", "give", "donate", "parent", "child"],
  },
  {
    id: "waris",
    group: "tanah",
    name: t("Balik nama waris", "Inheritance title transfer"),
    short: t("Sertipikat atas nama orang tua yang wafat dialihkan ke ahli waris.", "A certificate in a late parent's name is transferred to the heirs."),
    role: "ppat",
    who: t("Semua ahli waris. Yang berhalangan dapat memberi kuasa dengan akta notaris.", "All heirs. Anyone unable to attend may grant a notarial power of attorney."),
    time: t("Lazimnya 4–8 minggu, tergantung kelengkapan keterangan waris.", "Usually 4–8 weeks, depending on the inheritance certificate."),
    steps: [
      t("Keterangan waris disiapkan dan susunan ahli waris dipastikan.", "The inheritance certificate is prepared and the heirs are confirmed."),
      t("BPHTB waris dibayar; PPh dimohonkan surat keterangan bebas.", "Inheritance BPHTB is paid; an income tax exemption letter is requested."),
      t("Sertipikat dibalik nama ke semua ahli waris di Kantor Pertanahan.", "The certificate is transferred to all heirs at the Land Office."),
      t("Bila disepakati untuk satu orang saja, dibuat Akta Pembagian Hak Bersama.", "If the heirs agree on one owner, a Deed of Division of Joint Rights is drawn up."),
    ],
    costs: [
      t("BPHTB waris 5% dengan nilai tidak kena pajak yang lebih besar", "Inheritance BPHTB at 5% with a larger tax-free amount"),
      t("PPh dikecualikan dengan surat keterangan bebas", "Income tax is exempt with an exemption letter"),
      t("PNBP pengecekan dan balik nama", "Land Office fees for the check and the transfer"),
      t("Jasa pengurusan, disepakati saat konsultasi", "Service fee, agreed at consultation"),
    ],
    basis: ["PP 24/1997 Pasal 42", "Permen ATR/BPN 16/2021", "UU 1/2022", "PP 34/2016"],
    asks: [
      yesNo("satu", t("Tanah akan menjadi milik satu ahli waris saja?", "Will the land go to one heir only?"), t("Ya, satu orang", "Yes, one person"), t("Tidak, tetap bersama", "No, held jointly")),
      yesNo("anak", t("Ada ahli waris di bawah 18 tahun?", "Is any heir under 18?")),
    ],
    docs: [
      ...land(false),
      { id: "kematian", party: "ahliwaris", text: t("Akta kematian pewaris", "Death certificate of the deceased") },
      { id: "skw", party: "ahliwaris", text: t("Surat atau akta keterangan waris", "Inheritance certificate"), note: t("Bila belum ada, kantor dapat membuatkannya.", "If you do not have one, the office can prepare it.") },
      { id: "nikah-pewaris", party: "ahliwaris", text: t("Akta nikah pewaris", "Marriage certificate of the deceased") },
      { id: "waris-ktp", party: "ahliwaris", text: t("KTP dan Kartu Keluarga semua ahli waris", "ID and family cards of all heirs") },
      { id: "waris-lahir", party: "ahliwaris", text: t("Akta kelahiran semua ahli waris", "Birth certificates of all heirs") },
      { id: "waris-bphtb", party: "ahliwaris", text: t("Bukti setor BPHTB waris yang sudah divalidasi", "Validated proof of inheritance BPHTB payment") },
      { id: "waris-aphb", party: "ahliwaris", text: t("Kesepakatan pembagian yang ditandatangani semua ahli waris", "A division agreement signed by all heirs"), when: { satu: ["ya"] } },
      { id: "waris-wali", party: "ahliwaris", text: t("Penetapan pengadilan untuk perwalian anak", "Court order on guardianship of the minor"), note: t("Diperlukan bila bagian anak akan dialihkan.", "Required if the minor's share is to be transferred."), when: { anak: ["ya"] } },
    ],
    calc: "waris",
    keys: ["waris", "warisan", "meninggal", "wafat", "almarhum", "turun waris", "aphb", "inherit", "inheritance", "heir", "passed away", "estate"],
  },
  {
    id: "apht",
    group: "tanah",
    name: t("Hak tanggungan untuk kredit (SKMHT & APHT)", "Mortgage for a bank loan (SKMHT & APHT)"),
    short: t("Tanah dijadikan jaminan kredit bank, lalu didaftarkan secara elektronik.", "Land is pledged for a bank loan and registered electronically."),
    role: "ppat",
    who: t("Debitur, pemilik jaminan dan pasangannya, serta wakil bank.", "The borrower, the collateral owner and spouse, and the bank's representative."),
    time: t("Akta ditandatangani saat akad kredit; sertipikat hak tanggungan elektronik terbit pada hari ke-7 setelah berkas lengkap.", "Deeds are signed at loan closing; the electronic mortgage certificate is issued on the 7th day after a complete filing."),
    steps: [
      t("Sertipikat dicek dan data jaminan dicocokkan dengan perjanjian kredit.", "The certificate is checked and the collateral matched with the loan agreement."),
      t("Akta dibacakan dan ditandatangani saat akad kredit.", "The deeds are read aloud and signed at loan closing."),
      t("APHT didaftarkan lewat layanan hak tanggungan elektronik.", "The APHT is filed through the electronic mortgage service."),
      t("Sertipikat hak tanggungan terbit dan diteruskan ke bank.", "The mortgage certificate is issued and forwarded to the bank."),
    ],
    costs: [
      t("PNBP pendaftaran hak tanggungan, bertingkat menurut nilainya", "Mortgage registration fee, tiered by value"),
      t("PNBP pengecekan sertipikat", "Certificate check fee"),
      t("Uang jasa akta, disepakati saat konsultasi", "Deed fee, agreed at consultation"),
    ],
    basis: ["UU 4/1996", "Permen ATR/BPN 5/2020", "PP 128/2015"],
    asks: [
      yesNo("pihakketiga", t("Jaminan milik orang lain, bukan debitur?", "Does the collateral belong to someone other than the borrower?")),
      marriedAsk("pemilik", t("Status perkawinan pemilik jaminan", "Marital status of the collateral owner")),
    ],
    docs: [
      ...land(false),
      ...person("debitur", "deb"),
      { id: "deb-pk", party: "debitur", text: t("Perjanjian kredit atau surat persetujuan kredit dari bank", "Loan agreement or approval letter from the bank") },
      { id: "milik-ktp", party: "pemilik", text: t("KTP, Kartu Keluarga, dan NPWP pemilik jaminan", "ID, family card and tax ID of the collateral owner"), when: { pihakketiga: ["ya"] } },
      ...marital("pemilik", "milik", "pemilik"),
    ],
    calc: "kredit",
    keys: ["kpr", "kredit", "bank", "jaminan", "agunan", "hak tanggungan", "apht", "skmht", "pinjaman", "mortgage", "loan", "collateral"],
  },
  {
    id: "roya",
    group: "tanah",
    name: t("Roya setelah kredit lunas", "Mortgage release after the loan is repaid"),
    short: t("Catatan hak tanggungan dihapus dari sertipikat setelah kredit lunas.", "The mortgage entry is removed from the certificate once the loan is repaid."),
    role: "ppat",
    who: t("Pemilik sertipikat. Cukup datang sekali untuk menyerahkan dokumen.", "The certificate holder. One visit to hand over the documents is enough."),
    time: t("Lazimnya 1–2 minggu.", "Usually 1–2 weeks."),
    steps: [
      t("Surat lunas dan surat roya dari bank diperiksa.", "The bank's settlement and release letters are checked."),
      t("Permohonan roya diajukan ke Kantor Pertanahan.", "The release is filed with the Land Office."),
      t("Sertipikat yang sudah bersih dari catatan dikembalikan.", "The certificate, now clear of the entry, is returned."),
    ],
    costs: [t("PNBP roya per sertipikat", "Release fee per certificate"), t("Jasa pengurusan, disepakati saat konsultasi", "Service fee, agreed at consultation")],
    basis: ["UU 4/1996 Pasal 22", "Permen ATR/BPN 5/2020"],
    asks: [],
    docs: [
      { id: "sertipikat", party: "objek", text: t("Sertipikat tanah asli", "Original land certificate") },
      { id: "sht", party: "objek", text: t("Sertipikat hak tanggungan", "Mortgage certificate") },
      { id: "lunas", party: "pemohon", text: t("Surat keterangan lunas dan surat roya dari bank", "Settlement letter and release letter from the bank") },
      { id: "roya-ktp", party: "pemohon", text: t("KTP dan Kartu Keluarga pemilik", "Owner's ID and family card") },
    ],
    keys: ["roya", "lunas", "kpr lunas", "hapus", "release", "paid off", "discharge"],
  },
  {
    id: "pecah",
    group: "tanah",
    name: t("Pemecahan & penggabungan sertipikat", "Splitting & merging certificates"),
    short: t("Satu bidang dipecah menjadi beberapa sertipikat, atau beberapa bidang digabung.", "One parcel is split into several certificates, or several parcels are merged."),
    role: "ppat",
    who: t("Pemilik sertipikat.", "The certificate holder."),
    time: t("Lazimnya 4–8 minggu karena perlu pengukuran oleh Kantor Pertanahan.", "Usually 4–8 weeks, as the Land Office must survey the land."),
    steps: [
      t("Rencana pembagian bidang disiapkan bersama pemilik.", "The planned division is prepared with the owner."),
      t("Petugas Kantor Pertanahan mengukur dan memetakan bidang.", "Land Office surveyors measure and map the parcels."),
      t("Sertipikat baru terbit untuk tiap bidang.", "A new certificate is issued for each parcel."),
    ],
    costs: [t("PNBP pengukuran dan pendaftaran, menurut luas dan jumlah bidang", "Survey and registration fees, by area and number of parcels"), t("Jasa pengurusan, disepakati saat konsultasi", "Service fee, agreed at consultation")],
    basis: ["PP 24/1997 Pasal 48–50", "PP 128/2015"],
    asks: [],
    docs: [
      { id: "sertipikat", party: "objek", text: t("Sertipikat asli", "Original certificate") },
      { id: "pbb", party: "objek", text: t("SPPT PBB tahun berjalan dan bukti lunasnya", "Current-year land tax notice and proof of payment") },
      { id: "tapak", party: "objek", text: t("Sketsa atau rencana tapak pembagian bidang", "A sketch or site plan of the division") },
      { id: "pecah-ktp", party: "pemohon", text: t("KTP dan Kartu Keluarga pemilik", "Owner's ID and family card") },
    ],
    keys: ["pecah", "pemecahan", "split", "gabung", "kavling", "bagi tanah", "merge", "subdivide", "plot"],
  },
  {
    id: "ppjb",
    group: "tanah",
    name: t("PPJB & kuasa menjual", "Conditional sale agreement (PPJB)"),
    short: t("Pengikatan jual beli saat AJB belum bisa dibuat, misalnya pembayaran bertahap.", "A binding agreement when the sale deed cannot be signed yet, for example with staged payments."),
    role: "notaris",
    who: t("Penjual dan pasangannya, serta pembeli.", "The seller and spouse, and the buyer."),
    time: t("Lazimnya 3–7 hari kerja sejak dokumen lengkap.", "Usually 3–7 working days once documents are complete."),
    steps: [
      t("Syarat dan jadwal pembayaran dituangkan ke dalam rancangan akta.", "The terms and payment schedule are set out in a draft deed."),
      t("Rancangan dikirim ke para pihak untuk dibaca lebih dulu.", "The draft is sent to the parties to read in advance."),
      t("Akta dibacakan dan ditandatangani di hadapan notaris.", "The deed is read aloud and signed before the notary."),
      t("Setelah syarat terpenuhi, AJB dibuat di hadapan PPAT.", "Once the conditions are met, the sale deed is made before the PPAT."),
    ],
    costs: [t("Honorarium akta sesuai nilai ekonomisnya, dalam batas undang-undang", "Deed fee by economic value, within the statutory cap"), t("Meterai dan salinan", "Stamp duty and copies")],
    basis: ["UU 2/2014", "KUH Perdata Pasal 1338", "PP 12/2021"],
    asks: [marriedAsk("penjual", t("Status perkawinan penjual", "Seller's marital status"))],
    docs: [
      { id: "sertipikat", party: "objek", text: t("Sertipikat asli atau fotokopinya untuk dicek", "The certificate, original or a copy for checking") },
      { id: "pbb", party: "objek", text: t("SPPT PBB tahun berjalan", "Current-year land tax notice") },
      ...person("penjual", "jual"),
      ...marital("penjual", "jual", "penjual"),
      ...person("pembeli", "beli"),
      { id: "jadwal", party: "pihak", text: t("Harga, jadwal pembayaran, dan syarat yang disepakati", "The agreed price, payment schedule and conditions") },
    ],
    keys: ["ppjb", "pengikatan", "cicil", "bertahap", "indent", "kuasa menjual", "dp", "uang muka", "instalment", "down payment", "conditional"],
  },
  {
    id: "hgb",
    group: "tanah",
    name: t("Peningkatan HGB menjadi Hak Milik", "Upgrading HGB to freehold"),
    short: t("Hak Guna Bangunan rumah tinggal ditingkatkan menjadi Hak Milik.", "A residential right-to-build title is upgraded to freehold."),
    role: "ppat",
    who: t("Pemilik sertipikat, warga negara Indonesia.", "The certificate holder, an Indonesian citizen."),
    time: t("Lazimnya 2–4 minggu.", "Usually 2–4 weeks."),
    steps: [
      t("Syarat diperiksa: rumah tinggal dengan luas tanah sampai 600 m².", "Eligibility is checked: a residence on land of up to 600 m²."),
      t("Permohonan diajukan ke Kantor Pertanahan.", "The application is filed with the Land Office."),
      t("Sertipikat Hak Milik diserahkan.", "The freehold certificate is handed over."),
    ],
    costs: [t("PNBP pendaftaran perubahan hak", "Registration fee for the change of title"), t("Jasa pengurusan, disepakati saat konsultasi", "Service fee, agreed at consultation")],
    basis: ["Kepmen Agraria/BPN 6/1998", "PP 18/2021"],
    asks: [],
    docs: [
      { id: "sertipikat", party: "objek", text: t("Sertipikat HGB asli", "Original HGB certificate") },
      { id: "pbg", party: "objek", text: t("IMB atau PBG yang menyebut rumah tinggal", "Building permit stating residential use") },
      { id: "pbb", party: "objek", text: t("SPPT PBB tahun berjalan dan bukti lunasnya", "Current-year land tax notice and proof of payment") },
      { id: "hgb-ktp", party: "pemohon", text: t("KTP dan Kartu Keluarga", "ID and family card") },
      { id: "hgb-pernyataan", party: "pemohon", text: t("Pernyataan kepemilikan tanah tidak lebih dari lima bidang", "Statement of owning no more than five parcels") },
    ],
    keys: ["hgb", "shm", "hak milik", "peningkatan", "upgrade", "freehold", "ubah hak"],
  },
  {
    id: "pt",
    group: "usaha",
    name: t("Pendirian PT", "Setting up a company (PT)"),
    short: t("Akta pendirian, pengesahan badan hukum, sampai NIB siap dipakai.", "The deed of establishment, legal entity approval, through to a business ID (NIB)."),
    role: "notaris",
    who: t("Semua pendiri, paling sedikit dua orang, atau kuasanya.", "All founders, at least two, or their attorneys."),
    time: t("Lazimnya 5–10 hari kerja sejak nama dan data lengkap.", "Usually 5–10 working days once the name and details are complete."),
    steps: [
      t("Nama PT dicek dan dipesan.", "The company name is checked and reserved."),
      t("Akta pendirian dibacakan dan ditandatangani para pendiri.", "The deed of establishment is read aloud and signed by the founders."),
      t("Pengesahan badan hukum diajukan secara daring, lalu SK terbit.", "Legal entity approval is filed online and the decree is issued."),
      t("NPWP badan dan NIB diurus lewat sistem perizinan berusaha.", "The company tax ID and business ID are obtained through the licensing system."),
    ],
    costs: [t("PNBP pengesahan badan hukum, menurut modal dasar", "Legalisation fee, by authorised capital"), t("Honorarium akta, disepakati saat konsultasi", "Deed fee, agreed at consultation")],
    basis: ["UU 40/2007", "UU 6/2023", "PP 30/2026", "PP 28/2025"],
    asks: [
      { id: "kantor", ask: t("Alamat kantor PT", "The company's office address"), options: [{ id: "sendiri", label: t("Milik sendiri", "Owned") }, { id: "sewa", label: t("Sewa", "Rented") }, { id: "virtual", label: t("Kantor virtual", "Virtual office") }] },
      yesNo("badanhukum", t("Ada pendiri berupa badan hukum?", "Is any founder a legal entity?")),
    ],
    docs: [
      { id: "pt-ktp", party: "pendiri", text: t("KTP dan NPWP semua pendiri, direktur, dan komisaris", "ID and tax ID of every founder, director and commissioner") },
      { id: "pt-nama", party: "badan", text: t("Tiga pilihan nama PT", "Three options for the company name"), note: t("Nama terdiri atas paling sedikit tiga kata.", "A name has at least three words.") },
      { id: "pt-usaha", party: "badan", text: t("Bidang usaha dan kode KBLI yang dipilih", "Line of business and chosen KBLI codes") },
      { id: "pt-modal", party: "badan", text: t("Modal dasar, modal disetor, dan pembagian saham", "Authorised capital, paid-up capital and share split") },
      { id: "pt-susunan", party: "badan", text: t("Susunan direksi dan dewan komisaris", "The board of directors and commissioners") },
      { id: "pt-alamat", party: "badan", text: t("Alamat lengkap, surel, dan nomor telepon perusahaan", "Full address, email and phone number of the company") },
      { id: "pt-pbb", party: "badan", text: t("Bukti kepemilikan atau PBB tempat usaha", "Proof of ownership or land tax notice of the premises"), when: { kantor: ["sendiri"] } },
      { id: "pt-sewa", party: "badan", text: t("Perjanjian sewa tempat usaha", "Lease agreement for the premises"), when: { kantor: ["sewa"] } },
      { id: "pt-virtual", party: "badan", text: t("Perjanjian kantor virtual dan surat keterangan pengelola", "Virtual office agreement and a letter from the operator"), when: { kantor: ["virtual"] } },
      { id: "pt-induk", party: "pendiri", text: t("Akta, SK, dan persetujuan organ dari badan hukum pendiri", "Deeds, decree and corporate approval of the founding entity"), when: { badanhukum: ["ya"] } },
    ],
    calc: "pt",
    keys: ["pt", "perseroan", "perusahaan", "usaha", "bisnis", "nib", "startup", "company", "business", "incorporate", "firm"],
  },
  {
    id: "cv",
    group: "usaha",
    name: t("Pendirian CV, firma & persekutuan", "Partnerships (CV & firms)"),
    short: t("Akta pendirian dan pendaftaran badan usaha bukan badan hukum.", "A deed of establishment and registration for non-corporate businesses."),
    role: "notaris",
    who: t("Para sekutu: paling sedikit satu sekutu aktif dan satu sekutu pasif untuk CV.", "The partners: at least one active and one silent partner for a CV."),
    time: t("Lazimnya 3–7 hari kerja.", "Usually 3–7 working days."),
    steps: [
      t("Nama dicek dan dipesan di sistem badan usaha.", "The name is checked and reserved in the business register."),
      t("Akta pendirian dibacakan dan ditandatangani.", "The deed of establishment is read aloud and signed."),
      t("Pendaftaran diajukan, lalu surat keterangan terdaftar terbit.", "Registration is filed and a registration certificate is issued."),
      t("NPWP badan dan NIB diurus.", "The tax ID and business ID are obtained."),
    ],
    costs: [t("PNBP pemesanan nama dan pendaftaran", "Name reservation and registration fees"), t("Honorarium akta, disepakati saat konsultasi", "Deed fee, agreed at consultation")],
    basis: ["KUHD Pasal 16–35", "Permenkumham 17/2018"],
    asks: [],
    docs: [
      { id: "cv-ktp", party: "pendiri", text: t("KTP dan NPWP semua sekutu", "ID and tax ID of every partner") },
      { id: "cv-nama", party: "badan", text: t("Tiga pilihan nama", "Three name options") },
      { id: "cv-usaha", party: "badan", text: t("Bidang usaha dan kode KBLI", "Line of business and KBLI codes") },
      { id: "cv-alamat", party: "badan", text: t("Alamat lengkap tempat usaha", "Full address of the premises") },
      { id: "cv-modal", party: "badan", text: t("Pembagian modal dan peran tiap sekutu", "Capital contribution and role of each partner") },
    ],
    keys: ["cv", "firma", "persekutuan", "komanditer", "partnership", "umkm"],
  },
  {
    id: "yayasan",
    group: "usaha",
    name: t("Yayasan & perkumpulan", "Foundations & associations"),
    short: t("Akta pendirian dan pengesahan badan hukum untuk kegiatan sosial, keagamaan, atau kemanusiaan.", "Establishment and legal approval for social, religious or humanitarian work."),
    role: "notaris",
    who: t("Para pendiri, beserta calon pembina, pengurus, dan pengawas.", "The founders, with the proposed patrons, managers and supervisors."),
    time: t("Lazimnya 2–3 minggu.", "Usually 2–3 weeks."),
    steps: [
      t("Nama dicek dan dipesan.", "The name is checked and reserved."),
      t("Akta pendirian dibacakan dan ditandatangani.", "The deed of establishment is read aloud and signed."),
      t("Pengesahan badan hukum diajukan, lalu SK terbit.", "Legal approval is filed and the decree is issued."),
    ],
    costs: [t("PNBP pemesanan nama dan pengesahan", "Name reservation and approval fees"), t("Honorarium akta; untuk kegiatan sosial dapat diringankan", "Deed fee; may be reduced for social causes")],
    basis: ["UU 16/2001 jo. UU 28/2004", "PP 63/2008", "UU 2/2014 Pasal 37"],
    asks: [],
    docs: [
      { id: "ys-ktp", party: "pendiri", text: t("KTP dan NPWP pendiri, pembina, pengurus, dan pengawas", "ID and tax ID of founders, patrons, managers and supervisors") },
      { id: "ys-nama", party: "badan", text: t("Tiga pilihan nama", "Three name options") },
      { id: "ys-tujuan", party: "badan", text: t("Maksud, tujuan, dan kegiatan", "Purpose, objectives and activities") },
      { id: "ys-kekayaan", party: "badan", text: t("Surat pernyataan kekayaan awal yang dipisahkan", "Statement of the initial separated assets") },
      { id: "ys-alamat", party: "badan", text: t("Alamat lengkap sekretariat", "Full address of the secretariat") },
    ],
    keys: ["yayasan", "perkumpulan", "sosial", "panti", "masjid", "sekolah", "komunitas", "foundation", "association", "nonprofit", "charity"],
  },
  {
    id: "rups",
    group: "usaha",
    name: t("Perubahan anggaran dasar & RUPS", "Amendments & shareholder meetings"),
    short: t("Ganti pengurus, jual beli saham, tambah modal, atau pindah alamat.", "Changing officers, share transfers, capital increases or a new address."),
    role: "notaris",
    who: t("Direksi atau kuasa rapat. Notaris dapat hadir membuat berita acara rapat.", "A director or the meeting's proxy. The notary may attend to minute the meeting."),
    time: t("Lazimnya 3–7 hari kerja sejak keputusan rapat lengkap.", "Usually 3–7 working days once the resolution is complete."),
    steps: [
      t("Keputusan rapat diperiksa terhadap anggaran dasar.", "The resolution is checked against the articles."),
      t("Akta pernyataan keputusan rapat atau berita acara dibuat.", "A deed of resolution or the minutes are drawn up."),
      t("Persetujuan atau pemberitahuan diajukan, lalu surat penerimaan terbit.", "Approval or notification is filed and the acknowledgement is issued."),
    ],
    costs: [t("PNBP persetujuan atau pemberitahuan perubahan", "Fee for approval or notification of the change"), t("Honorarium akta, disepakati saat konsultasi", "Deed fee, agreed at consultation")],
    basis: ["UU 40/2007 Pasal 19–21", "PP 30/2026"],
    asks: [
      { id: "ubah", ask: t("Yang berubah", "What is changing"), options: [{ id: "pengurus", label: t("Pengurus", "Officers") }, { id: "saham", label: t("Pemegang saham", "Shareholders") }, { id: "modal", label: t("Modal atau anggaran dasar", "Capital or articles") }] },
    ],
    docs: [
      { id: "rups-akta", party: "badan", text: t("Akta pendirian dan semua perubahannya beserta SK", "The deed of establishment, all amendments and their decrees") },
      { id: "rups-npwp", party: "badan", text: t("NPWP dan NIB perusahaan", "Company tax ID and business ID") },
      { id: "rups-notulen", party: "badan", text: t("Notulen rapat atau keputusan pemegang saham", "Minutes of the meeting or the shareholders' resolution") },
      { id: "rups-ktp", party: "pendiri", text: t("KTP dan NPWP pengurus baru", "ID and tax ID of the incoming officers"), when: { ubah: ["pengurus"] } },
      { id: "rups-saham", party: "pendiri", text: t("KTP dan NPWP penjual dan pembeli saham", "ID and tax ID of the share seller and buyer"), when: { ubah: ["saham"] } },
      { id: "rups-setor", party: "badan", text: t("Bukti setor modal", "Proof of capital paid in"), when: { ubah: ["modal"] } },
    ],
    keys: ["rups", "perubahan", "direktur", "komisaris", "saham", "modal", "anggaran dasar", "pkr", "amend", "director", "shares", "shareholder", "meeting"],
  },
  {
    id: "kawin",
    group: "keluarga",
    name: t("Perjanjian perkawinan", "Marital agreement"),
    short: t("Pemisahan harta suami dan istri, dibuat sebelum atau selama perkawinan.", "Separation of the spouses' property, made before or during the marriage."),
    role: "notaris",
    who: t("Calon suami dan istri, atau suami dan istri, hadir bersama.", "The couple, engaged or married, attending together."),
    time: t("Lazimnya 3–5 hari kerja; sebaiknya selesai sebelum hari pernikahan.", "Usually 3–5 working days; ideally finished before the wedding day."),
    steps: [
      t("Isi perjanjian dibahas: harta bawaan, penghasilan, dan utang.", "The terms are discussed: prior assets, income and debts."),
      t("Akta dibacakan dan ditandatangani di hadapan notaris.", "The deed is read aloud and signed before the notary."),
      t("Perjanjian dicatatkan di KUA atau kantor catatan sipil.", "The agreement is recorded at the religious affairs or civil registry office."),
    ],
    costs: [t("Honorarium akta, disepakati saat konsultasi", "Deed fee, agreed at consultation"), t("Biaya pencatatan sesuai ketentuan instansi", "Recording costs as set by the registry")],
    basis: ["UU 1/1974 Pasal 29", "Putusan MK 69/PUU-XIII/2015"],
    asks: [yesNo("sudah", t("Sudah menikah?", "Already married?"), t("Sudah menikah", "Already married"), t("Belum, akan menikah", "Not yet"))],
    docs: [
      { id: "kw-ktp", party: "pasangan", text: t("KTP dan Kartu Keluarga keduanya", "ID and family cards of both") },
      { id: "kw-npwp", party: "pasangan", text: t("NPWP, bila ada", "Tax ID, if any") },
      { id: "kw-nikah", party: "pasangan", text: t("Akta atau buku nikah", "Marriage certificate"), when: { sudah: ["ya"] } },
      { id: "kw-harta", party: "pasangan", text: t("Daftar harta yang sudah dimiliki masing-masing", "A list of the assets each already owns"), when: { sudah: ["ya"] } },
      { id: "kw-rencana", party: "pasangan", text: t("Tanggal dan tempat pernikahan yang direncanakan", "The planned date and place of the wedding"), when: { sudah: ["tidak"] } },
    ],
    keys: ["nikah", "kawin", "pranikah", "pisah harta", "prenup", "postnup", "menikah", "suami", "istri", "wna", "marriage", "wedding", "prenuptial"],
  },
  {
    id: "skw",
    group: "keluarga",
    name: t("Keterangan hak waris", "Inheritance certificate"),
    short: t("Akta yang menyatakan siapa ahli waris dan berapa bagiannya.", "A deed stating who the heirs are and their shares."),
    role: "notaris",
    who: t("Para ahli waris dan dua orang saksi yang mengenal keluarga.", "The heirs and two witnesses who know the family."),
    time: t("Lazimnya 1–2 minggu, termasuk pengecekan wasiat.", "Usually 1–2 weeks, including the will register check."),
    steps: [
      t("Susunan keluarga pewaris ditelusuri dari dokumen kependudukan.", "The family tree is traced from civil records."),
      t("Ada tidaknya wasiat dicek ke daftar pusat wasiat.", "The central register is checked for any will."),
      t("Akta keterangan hak waris dibuat dan ditandatangani.", "The inheritance deed is drawn up and signed."),
    ],
    costs: [t("PNBP pengecekan wasiat", "Will register check fee"), t("Honorarium akta, disepakati saat konsultasi", "Deed fee, agreed at consultation")],
    basis: ["UU 2/2014 Pasal 15", "Permen ATR/BPN 16/2021", "KUH Perdata Buku II"],
    asks: [],
    docs: [
      { id: "kematian", party: "ahliwaris", text: t("Akta kematian pewaris", "Death certificate of the deceased") },
      { id: "nikah-pewaris", party: "ahliwaris", text: t("Akta nikah pewaris", "Marriage certificate of the deceased") },
      { id: "waris-ktp", party: "ahliwaris", text: t("KTP dan Kartu Keluarga semua ahli waris", "ID and family cards of all heirs") },
      { id: "waris-lahir", party: "ahliwaris", text: t("Akta kelahiran semua ahli waris", "Birth certificates of all heirs") },
      { id: "saksi", party: "ahliwaris", text: t("KTP dua orang saksi", "ID of two witnesses") },
    ],
    keys: ["waris", "ahli waris", "keterangan waris", "skw", "almarhum", "tabungan", "bank", "heir", "inheritance", "succession"],
  },
  {
    id: "wasiat",
    group: "keluarga",
    name: t("Akta wasiat", "Will"),
    short: t("Kehendak terakhir yang dituangkan dalam akta dan dilaporkan ke daftar pusat wasiat.", "Last wishes recorded in a deed and reported to the central register of wills."),
    role: "notaris",
    who: t("Pembuat wasiat sendiri, tidak dapat diwakilkan, dengan dua orang saksi.", "The testator in person, never by proxy, with two witnesses."),
    time: t("Lazimnya 2–5 hari kerja.", "Usually 2–5 working days."),
    steps: [
      t("Kehendak pembuat wasiat didengar langsung, tanpa pihak lain di ruangan.", "The testator's wishes are heard directly, with no one else in the room."),
      t("Akta wasiat dibacakan dan ditandatangani.", "The will is read aloud and signed."),
      t("Wasiat dilaporkan ke daftar pusat wasiat pada bulan berikutnya.", "The will is reported to the central register the following month."),
    ],
    costs: [t("PNBP pendaftaran wasiat", "Will registration fee"), t("Honorarium akta, disepakati saat konsultasi", "Deed fee, agreed at consultation")],
    basis: ["KUH Perdata Pasal 875 dan 931", "UU 2/2014 Pasal 16 ayat (1)"],
    asks: [],
    docs: [
      { id: "ws-ktp", party: "pemohon", text: t("KTP dan Kartu Keluarga pembuat wasiat", "Testator's ID and family card") },
      { id: "ws-harta", party: "pemohon", text: t("Daftar harta beserta bukti kepemilikannya", "A list of assets with proof of ownership") },
      { id: "ws-penerima", party: "pemohon", text: t("Data penerima wasiat dan pelaksana wasiat", "Details of the beneficiaries and the executor") },
    ],
    keys: ["wasiat", "testamen", "pesan terakhir", "will", "testament", "last wishes"],
  },
  {
    id: "perjanjian",
    group: "perjanjian",
    name: t("Akta perjanjian", "Agreements"),
    short: t("Sewa-menyewa, kerja sama, utang-piutang, dan kesepakatan lain dalam akta autentik.", "Leases, joint ventures, loans and other arrangements in an authentic deed."),
    role: "notaris",
    who: t("Semua pihak yang terikat, atau kuasanya.", "Every party to the agreement, or their attorneys."),
    time: t("Lazimnya 3–7 hari kerja, tergantung rumitnya isi.", "Usually 3–7 working days, depending on complexity."),
    steps: [
      t("Kesepakatan para pihak didengar dan dicatat.", "The parties' arrangement is heard and noted."),
      t("Rancangan akta dikirim untuk dibaca lebih dulu.", "A draft deed is sent to read in advance."),
      t("Akta dibacakan dan ditandatangani; tiap pihak menerima salinan.", "The deed is read aloud and signed; each party receives a copy."),
    ],
    costs: [t("Honorarium menurut nilai ekonomis akta, dalam batas undang-undang", "Fee by the deed's economic value, within the statutory cap"), t("Meterai dan salinan", "Stamp duty and copies")],
    basis: ["UU 2/2014 Pasal 15 dan 36", "KUH Perdata Pasal 1320 dan 1868"],
    asks: [yesNo("badan", t("Ada pihak berupa perusahaan?", "Is any party a company?"))],
    docs: [
      { id: "pj-ktp", party: "pihak", text: t("KTP dan NPWP semua pihak", "ID and tax ID of all parties") },
      { id: "pj-isi", party: "pihak", text: t("Pokok kesepakatan: objek, nilai, jangka waktu, dan syarat", "Key terms: subject, value, duration and conditions") },
      { id: "pj-objek", party: "pihak", text: t("Bukti kepemilikan objek perjanjian", "Proof of ownership of the subject matter") },
      { id: "pj-badan", party: "badan", text: t("Akta pendirian dan perubahan terakhir, SK, serta NIB", "Deed of establishment, latest amendment, decree and business ID"), when: { badan: ["ya"] } },
      { id: "pj-wenang", party: "badan", text: t("Persetujuan organ perusahaan bila diwajibkan anggaran dasar", "Corporate approval where the articles require it"), when: { badan: ["ya"] } },
    ],
    keys: ["perjanjian", "kontrak", "sewa", "kerja sama", "utang", "piutang", "pinjam", "pengakuan utang", "agreement", "contract", "lease", "rent", "loan", "joint venture"],
  },
  {
    id: "kuasa",
    group: "perjanjian",
    name: t("Akta kuasa", "Power of attorney"),
    short: t("Kuasa untuk mengurus, menjual, atau mewakili saat pemberi kuasa berhalangan.", "Authority to manage, sell or represent when the grantor cannot attend."),
    role: "notaris",
    who: t("Pemberi kuasa hadir sendiri. Penerima kuasa tidak wajib hadir.", "The grantor attends in person. The attorney need not attend."),
    time: t("Lazimnya 1–3 hari kerja.", "Usually 1–3 working days."),
    steps: [
      t("Lingkup kuasa dirumuskan secara khusus, bukan kuasa umum.", "The scope is defined specifically, not as a blanket power."),
      t("Akta dibacakan dan ditandatangani pemberi kuasa.", "The deed is read aloud and signed by the grantor."),
      t("Salinan diserahkan untuk dipakai penerima kuasa.", "A copy is issued for the attorney's use."),
    ],
    costs: [t("Honorarium akta, disepakati saat konsultasi", "Deed fee, agreed at consultation")],
    basis: ["KUH Perdata Pasal 1792–1819", "PP 24/1997 Pasal 39"],
    asks: [],
    docs: [
      { id: "ks-ktp", party: "pemohon", text: t("KTP dan Kartu Keluarga pemberi kuasa", "Grantor's ID and family card") },
      { id: "ks-penerima", party: "pemohon", text: t("KTP penerima kuasa", "Attorney's ID") },
      { id: "ks-objek", party: "pemohon", text: t("Dokumen objek yang dikuasakan, misalnya sertipikat", "Documents of the subject matter, such as the certificate") },
      { id: "ks-nikah", party: "pemohon", text: t("Akta nikah dan persetujuan pasangan untuk harta bersama", "Marriage certificate and spousal consent for joint property") },
    ],
    keys: ["kuasa", "wakil", "mewakili", "luar negeri", "luar kota", "berhalangan", "power of attorney", "proxy", "represent", "abroad"],
  },
  {
    id: "fidusia",
    group: "perjanjian",
    name: t("Jaminan fidusia", "Fiduciary security"),
    short: t("Kendaraan, mesin, atau persediaan dijadikan jaminan tanpa berpindah tangan.", "Vehicles, machinery or stock pledged as security without changing hands."),
    role: "notaris",
    who: t("Pemberi fidusia dan wakil kreditur.", "The grantor and the creditor's representative."),
    time: t("Akta 1–3 hari kerja; pendaftaran paling lambat 30 hari sejak akta.", "Deed in 1–3 working days; registration within 30 days of the deed."),
    steps: [
      t("Benda jaminan dan nilai penjaminan dicocokkan dengan perjanjian pokok.", "The asset and secured amount are matched with the main agreement."),
      t("Akta jaminan fidusia dibacakan dan ditandatangani.", "The fiduciary deed is read aloud and signed."),
      t("Fidusia didaftarkan secara daring, lalu sertifikat terbit.", "The security is registered online and a certificate is issued."),
    ],
    costs: [t("PNBP pendaftaran, bertingkat menurut nilai penjaminan", "Registration fee, tiered by the secured amount"), t("Honorarium akta dalam batas peraturan", "Deed fee within the regulated cap")],
    basis: ["UU 42/1999", "PP 21/2015"],
    asks: [],
    docs: [
      { id: "fd-ktp", party: "pihak", text: t("KTP dan NPWP pemberi fidusia", "Grantor's ID and tax ID") },
      { id: "fd-pokok", party: "pihak", text: t("Perjanjian kredit atau pembiayaan", "The loan or financing agreement") },
      { id: "fd-benda", party: "pihak", text: t("Bukti kepemilikan benda: BPKB, faktur, atau daftar persediaan", "Proof of ownership: vehicle title, invoices or a stock list") },
      { id: "fd-nikah", party: "pihak", text: t("Persetujuan pasangan bila benda termasuk harta bersama", "Spousal consent where the asset is joint property") },
    ],
    keys: ["fidusia", "kendaraan", "mobil", "motor", "mesin", "leasing", "pembiayaan", "bpkb", "fiduciary", "vehicle", "machinery", "financing"],
  },
  {
    id: "legalisasi",
    group: "legalisasi",
    name: t("Legalisasi, waarmerking & salinan sesuai asli", "Legalisation, registration & certified copies"),
    short: t("Pengesahan tanda tangan, pembukuan surat di bawah tangan, dan pencocokan fotokopi.", "Certifying signatures, registering private documents and matching copies to originals."),
    role: "notaris",
    who: t("Legalisasi: penanda tangan hadir. Waarmerking dan salinan: cukup membawa dokumen.", "Legalisation: the signer attends. Registration and copies: bring the document."),
    time: t("Umumnya selesai pada hari yang sama.", "Usually done the same day."),
    steps: [
      t("Dokumen dan identitas diperiksa.", "The document and identity are checked."),
      t("Legalisasi: surat ditandatangani di hadapan notaris, lalu diberi nomor dan tanggal.", "Legalisation: the document is signed before the notary, then numbered and dated."),
      t("Tiap dokumen dicatat di buku daftar dan mendapat kode verifikasi.", "Each document is entered in the register and receives a verification code."),
    ],
    costs: [t("Biaya per dokumen, disampaikan sebelum pekerjaan dimulai", "A fee per document, stated before work begins")],
    basis: ["UU 2/2014 Pasal 15 ayat (2)"],
    asks: [{ id: "jenis", ask: t("Yang diperlukan", "What you need"), options: [{ id: "legalisasi", label: t("Legalisasi tanda tangan", "Signature legalisation") }, { id: "waarmerking", label: t("Waarmerking", "Registration") }, { id: "salinan", label: t("Salinan sesuai asli", "Certified copy") }] }],
    docs: [
      { id: "lg-ktp", party: "pemohon", text: t("KTP pemohon", "Applicant's ID") },
      { id: "lg-surat", party: "pemohon", text: t("Surat yang belum ditandatangani", "The document, not yet signed"), note: t("Tanda tangan dibubuhkan di hadapan notaris.", "It is signed in front of the notary."), when: { jenis: ["legalisasi"] } },
      { id: "lg-semua", party: "pemohon", text: t("Semua penanda tangan hadir membawa KTP", "Every signer attends with their ID"), when: { jenis: ["legalisasi"] } },
      { id: "lg-ttd", party: "pemohon", text: t("Surat yang sudah ditandatangani dan bermeterai", "The signed and stamped document"), when: { jenis: ["waarmerking"] } },
      { id: "lg-asli", party: "pemohon", text: t("Dokumen asli dan fotokopinya", "The original document and its copies"), when: { jenis: ["salinan"] } },
    ],
    keys: ["legalisasi", "legalisir", "waarmerking", "cap", "tanda tangan", "fotokopi", "sesuai asli", "pengesahan", "ijazah", "legalise", "certify", "certified copy", "signature", "stamp"],
  },
];

export const serviceById = (id: string): Service | undefined => services.find((service) => service.id === id);
