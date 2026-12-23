import type { Text } from "../lib/types.ts";

/**
 * Identitas kantor. Kantor ini adalah proyek konsep, jadi nama notaris, alamat,
 * nomor surat keputusan, nomor telepon, dan seluruh data berkas hanyalah contoh.
 */
export const site = {
  name: "Notaris Wiradipta",
  office: "Kantor Notaris & PPAT Anindita Wiradipta, S.H., M.Kn.",
  notary: "Anindita Wiradipta, S.H., M.Kn.",
  monogram: "AW",
  tagline: { id: "Notaris & Pejabat Pembuat Akta Tanah di Jakarta Selatan", en: "Notary & Land Deed Official in South Jakarta" } satisfies Text,
  since: 2014,
  /** false = situs masih berupa demo: muncul keterangan proyek konsep dan mesin pencari tidak mengindeks. */
  official: false,
  studio: { name: "ADFA STONES", url: "https://adfa-stones.vercel.app/?ref=notaris-wiradipta" },
  address: { street: "Jl. Senandika No. 27", area: "Kebayoran Baru", city: "Jakarta Selatan", postal: "12160" },
  /** Wilayah jabatan notaris meliputi satu provinsi; daerah kerja PPAT mengikuti surat keputusannya. */
  notaryArea: { id: "Provinsi Daerah Khusus Jakarta", en: "Special Region of Jakarta" } satisfies Text,
  ppatArea: { id: "Kota Administrasi Jakarta Selatan", en: "South Jakarta" } satisfies Text,
  decrees: {
    notary: "AHU-00147.AH.02.01 Tahun 2014",
    ppat: "147/KEP-17.3/IV/2014",
  },
  hours: {
    weekday: { id: "Senin sampai Jumat, 09.00 sampai 17.00 WIB", en: "Monday to Friday, 09:00 to 17:00 WIB" } satisfies Text,
    saturday: { id: "Sabtu, 09.00 sampai 12.00 WIB (dengan janji)", en: "Saturday, 09:00 to 12:00 WIB (by appointment)" } satisfies Text,
  },
  /** Sengaja kosong. Tanpa nomor, tautan WhatsApp membuka pilihan kontak milik pengunjung. */
  whatsapp: "",
  phoneLabel: "021-5550-0127",
  email: "kantor@notariswiradipta.example",
  assistant: "Tera",
} as const;

export const officeAddress = `${site.address.street}, ${site.address.area}, ${site.address.city} ${site.address.postal}`;
