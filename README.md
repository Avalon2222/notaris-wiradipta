# Notaris Wiradipta

[![CI](https://github.com/Avalon2222/notaris-wiradipta/actions/workflows/ci.yml/badge.svg)](https://github.com/Avalon2222/notaris-wiradipta/actions/workflows/ci.yml)

**One deed, one scroll.** Website kantor Notaris & PPAT yang membuka diri dengan perjalanan satu akta jual beli: berkas diperiksa, akta diketik kata demi kata, ditandatangani empat pihak, dicap, diarsipkan, sampai sertipikat berganti nama. Semuanya terjadi di atas foto asli yang bergerak mengikuti scroll. Di bawahnya ada alat yang memang dipakai klien kantor notaris: daftar dokumen per layanan, simulasi pajak dan biaya resmi, lacak berkas, verifikasi covernote, janji temu, dan asisten tanya jawab.

> **Proyek konsep** rancangan [ADFA STONES](https://adfastones.com/?ref=notaris-wiradipta). Kantor Notaris & PPAT Anindita Wiradipta adalah kantor rekaan. Nama, alamat, nomor surat keputusan, nomor berkas, dan kode dokumen di dalamnya adalah data contoh untuk memperlihatkan cara kerja situsnya.

Demo: [wiradipta.adfastones.com](https://wiradipta.adfastones.com)

![Pembuka](docs/screenshots/01-hero.jpg)

## 🇬🇧 In English

A concept website for an Indonesian notary and land deed office (Notaris & PPAT). The office is made up, and every name, decree number, file number and document code is sample data; the page says so itself.

The opening follows one sale deed from the first document to the day the certificate carries a new name. It is built from six real photographs rather than 3D models or video: the camera pushes into each photo with depth parallax, and on the photo of a blank sheet the deed is actually typed line by line, signed by four hands and stamped, all drawn live in the browser and tied to the scroll position.

Below the story are the tools a notary's clients keep asking for: 19 services searchable in plain words, a document checklist that adapts to the client's situation, a tax and state-fee estimate with the legal basis of every line, file tracking by receipt number, verification of covernotes and legalisations by code, appointment booking, a glossary, and an assistant that answers from the same data the page uses.

The tone follows the profession's code of ethics: informational, no testimonials, no superlatives, no promises about outcomes. Indonesian by default, English with one click. No trackers, no third-party requests, self-hosted fonts.

## Adegan scroll

| | |
| --- | --- |
| ![Akta disusun](docs/screenshots/02-akta-disusun.jpg) | ![Tanda tangan](docs/screenshots/03-tanda-tangan.jpg) |
| **02 Disusun.** Kop, komparisi, dan isi akta diketik baris demi baris di atas foto selembar kertas kosong. | **03 Ditandatangani.** Penjual, pembeli, dua saksi, lalu pejabat. Tiap tanda tangan digoreskan saat gilirannya, dan daftar di samping ikut tercentang. |
| ![Cap jabatan](docs/screenshots/04-cap-jabatan.jpg) | ![Diserahkan](docs/screenshots/05-diserahkan.jpg) |
| **04 Dicap.** Bayangan cap turun, lalu tinta merahnya menempel di kertas. | **06 Diserahkan.** Nama lama dicoret, nama baru tertulis, dan sertipikat diserahkan bersama kuncinya. |

Cara kerjanya:

- Enam foto asli (lampu meja, berkas yang diperiksa, kertas dan pena, pena tinta, rak arsip, kunci rumah) disusun menjadi satu alur. Tidak ada video dan tidak ada model 3D.
- Tiap foto punya peta kedalaman, sehingga kamera bisa maju pelan dan bergeser mengikuti kursor tanpa membuat garis lurus ikut melengkung.
- Empat sudut kertas pada foto dipetakan sekali. Teks akta, tanda tangan, dan cap digambar pada bidang itu lalu dikalikan ke warna kertas, jadi tinta mengikuti serat, bayangan, dan cahaya fotonya.
- Satu angka posisi scroll menggerakkan semuanya: pergantian foto, baris yang sedang diketik, giliran tanda tangan, dan saat cap turun. Daftar centang, nomor buku daftar akta, dan kartu sertipikat di sampingnya memakai angka yang sama.
- Di layar tegak (HP) tiap foto punya sudut pandang sendiri supaya kertas dan tanda tangannya tetap terbaca.
- Kalau perangkat kewalahan, ketajaman gambar diturunkan sedikit demi sedikit. Tanpa WebGL atau saat *reduce motion* aktif, cerita tampil sebagai tujuh gambar diam berurutan dan seluruh isi tetap terbaca. Ada tautan "Lewati cerita" untuk pengguna keyboard.

## Fitur

- **19 layanan, dicari dengan kalimat biasa.** Tulis "mau jual rumah warisan" atau "pisah harta sebelum menikah" dan layanan yang cocok naik ke atas. Tiap layanan punya rincian: siapa yang hadir, perkiraan waktu, tahapan, komponen biaya, dan dasar hukumnya.
- **Daftar dokumen yang menyesuaikan diri.** Pilih layanan, jawab beberapa pertanyaan (status perkawinan, ada bangunan atau tidak, memakai KPR atau tidak), dan daftarnya berubah per pihak. Bisa dicentang, dicetak satu halaman, dikirim lewat WhatsApp, atau dibagikan sebagai tautan. Centangnya tersimpan di perangkat pengunjung.
- **Simulasi pajak dan biaya resmi.** Jual beli, hibah, waris, kredit bank, dan pendirian PT. Tiap baris memuat rumus, siapa yang membayar, dan peraturan yang menjadi dasarnya. Uang jasa tidak dipasang sebagai harga, hanya ditampilkan batas atas menurut peraturan.
- **Lacak berkas.** Nomor dari tanda terima membuka tahapan berkas, siapa yang sedang memegangnya, dan perkiraan selesai. Nama para pihak disamarkan.
- **Verifikasi dokumen.** Bank atau pembeli memeriksa covernote, legalisasi, dan salinan akta lewat kode di sudut dokumen. Dua karakter terakhir kode adalah angka kontrol, jadi salah ketik langsung ketahuan. Yang tampil hanya jenis, nomor, dan masa berlaku, bukan isi dokumen. Covernote yang kedaluwarsa atau dicabut diberi tanda jelas.
- **Janji temu.** Pilih keperluan, tempat, hari, dan jam, lalu kirim ringkasannya lewat WhatsApp atau simpan ke kalender sebagai berkas `.ics`.
- **Asisten "Tera".** Tulis "biaya jual beli rumah 2,45 miliar di Jakarta", "syarat bikin PT", atau tempel nomor berkas, dan jawabannya datang bersama kartu yang langsung mengisi simulasi, membuka daftar dokumen, atau menampilkan posisi berkas.
- **Angka tidak pernah dari model.** Pajak, biaya, daftar dokumen, dan status berkas selalu dihitung mesin aturan dari berkas data. Model bahasa, kalau diaktifkan, hanya merapikan kalimat pembuka. Asisten tidak memberi pendapat hukum dan mengarahkan pertanyaan semacam itu ke konsultasi.
- **Kamus istilah.** 31 istilah seperti AJB, PPJB, BPHTB, roya, dan covernote dalam bahasa sehari-hari, ditambah delapan pertanyaan yang paling sering muncul.
- **Dua bahasa**, Indonesia dan Inggris. Tanpa pelacak, tanpa cookie pihak ketiga, font di-host sendiri.

| Layanan | Daftar dokumen |
| --- | --- |
| ![Layanan](docs/screenshots/06-layanan.jpg) | ![Daftar dokumen](docs/screenshots/07-dokumen.jpg) |

| Simulasi biaya dan pajak | Lacak berkas |
| --- | --- |
| ![Simulasi biaya](docs/screenshots/08-biaya.jpg) | ![Lacak berkas](docs/screenshots/09-lacak.jpg) |

| Verifikasi dokumen | Janji temu |
| --- | --- |
| ![Verifikasi dokumen](docs/screenshots/10-verifikasi.jpg) | ![Janji temu](docs/screenshots/11-janji-temu.jpg) |

Asisten Tera:

![Asisten Tera](docs/screenshots/12-asisten.jpg)

Tampilan HP:

![Tampilan HP](docs/screenshots/13-ponsel.jpg)

## Dasar perhitungan

Simulasi memakai rumus resmi berikut. Hasilnya perkiraan, bukan tagihan, dan selalu ditulis begitu di halaman.

| Komponen | Rumus | Dasar |
| --- | --- | --- |
| BPHTB | 5% × (nilai perolehan − nilai tidak kena pajak) | UU 1/2022 dan peraturan daerah setempat |
| Nilai tidak kena BPHTB | Jakarta Rp250 juta, waris Rp1 miliar. Daerah lain paling sedikit Rp80 juta, waris Rp300 juta, atau diisi sendiri | Perda DKI Jakarta 1/2024, UU 1/2022 Pasal 46 |
| PPh final penjual | 2,5% × harga jual | PP 34/2016 |
| PNBP balik nama | (luas tanah × nilai tanah per m²) ÷ 1.000 + Rp50.000 | PP 128/2015 |
| PNBP pengecekan sertipikat | Rp50.000 per sertipikat | PP 128/2015 |
| PNBP hak tanggungan | Bertingkat menurut nilai hak tanggungan | PP 128/2015 |
| Uang jasa PPAT | Batas atas 1%, 0,75%, 0,5%, atau 0,25% menurut nilai transaksi | Permen ATR/BPN 33/2021 |
| Honorarium notaris | Batas atas menurut nilai ekonomis akta | UU 2/2014 Pasal 36 |
| Pengesahan badan hukum PT | Bertingkat menurut modal dasar | PP 30/2026 |

Peraturan dan tarif dapat berubah. Angka di `src/lib/cost.ts` perlu diperiksa ulang sebelum situs dipakai kantor sungguhan.

## Yang sengaja dijaga

Jabatan notaris terikat kode etik yang melarang promosi. Karena itu isi situs dibuat informatif saja:

- Tidak ada testimoni, klaim "terbaik" atau "termurah", dan janji hasil. Ada tes otomatis yang memeriksa seluruh teks data untuk kata-kata semacam itu.
- Uang jasa tidak ditampilkan sebagai harga, hanya batas atas menurut peraturan, dan disepakati saat konsultasi.
- Lacak berkas dan verifikasi hanya membuka informasi seperlunya: nama disamarkan, isi dokumen tidak pernah tampil.
- Tanda tangan akta tetap dilakukan tatap muka. Situs hanya menyiapkan berkas dan jadwalnya.

## Mode demo dan mode resmi

Satu sakelar di `src/data/site.ts` menentukan perilaku situs:

```ts
official: false,
```

| | `official: false` (sekarang) | `official: true` |
| --- | --- | --- |
| Keterangan "Proyek konsep" | Tampil di header, di bawah adegan, dan di footer | Hilang |
| Tombol WhatsApp | Membuka WhatsApp tanpa nomor tujuan | Langsung ke nomor kantor |
| Mesin pencari | Diminta tidak mengindeks | Boleh mengindeks |

Untuk memakainya di kantor sungguhan, isi nama, alamat, dan nomor surat keputusan di `site.ts`, sesuaikan layanan dan tarif daerah, sambungkan lacak berkas dan verifikasi ke buku register kantor, lalu ubah satu baris itu.

## Data

Semua isi halaman tinggal di berkas data dan mudah diganti:

- `src/data/site.ts`: nama notaris, alamat, jam buka, nomor surat keputusan.
- `src/data/services.ts`: 19 layanan dengan pihak yang hadir, tahapan, komponen biaya, dokumen, dan pertanyaan yang mengubah daftar dokumennya.
- `src/data/files.ts`: berkas dan dokumen contoh untuk lacak berkas dan verifikasi. Di sinilah sambungan ke register kantor yang sebenarnya dipasang.
- `src/data/glossary.ts` dan `src/data/faq.ts`: kamus istilah dan pertanyaan umum.
- `src/data/story.ts`: teks keterangan tiap babak adegan.
- `src/lib/cost.ts`: rumus pajak dan biaya beserta dasar hukumnya.
- `src/film/timeline.ts`: urutan foto, sudut pandang kamera, isi akta, dan saat tiap kejadian.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Beberapa parameter berguna untuk demo:

- `?lang=en` membuka versi bahasa Inggris.
- `?hitung=jualbeli&nilai=2450000000&wilayah=dkj&luas=180&znt=9500000` langsung mengisi simulasi biaya. Jenis lain: `hibah`, `waris`, `kredit`, `pt`.
- `?layanan=ajb` langsung membuka daftar dokumen layanan tersebut.
- `?kode=NW-2612-0147` langsung membuka hasil lacak berkas contoh.

```bash
npm test          # 59 tes untuk biaya, daftar dokumen, lacak berkas, verifikasi, janji temu, tanya jawab, konsistensi data, dan alur adegan
npm run typecheck
npm run build
```

Asisten berjalan tanpa konfigurasi. Untuk kalimat pembuka dari model bahasa, isi `GROQ_API_KEY` (lihat `.env.example`); faktanya tetap dibatasi pada data di `src/data/`. Respons `/api/chat` memuat `mode`: `ai` kalau pembukanya ditulis model, `quick` kalau seluruhnya dari mesin aturan.

Foto adegan diolah sekali dengan `tools/build_assets.py` (butuh Python dengan OpenCV, Pillow, onnxruntime, dan berkas model kedalaman dalam format ONNX). Skrip itu membuat foto ukuran layar, peta kedalaman, dan menghitung empat sudut kertas. Halaman `/studio` hanya ada saat pengembangan dan dipakai untuk memotret gambar diam adegan.

## Struktur

```
src/film/        adegan scroll: urutan foto, kamera, tinta di atas kertas, dan pengait scroll
src/components/  tampilan tiap bagian halaman
src/data/        isi: kantor, layanan, berkas contoh, kamus, teks cerita
src/lib/         mesin: biaya, daftar dokumen, lacak berkas, verifikasi, janji temu, tanya jawab
src/app/         halaman, gaya, dan rute /api/chat
public/film/     foto adegan, peta kedalaman, dan gambar diam
tools/           pengolah foto sumber
tests/           tes mesin, konsistensi data, dan alur adegan
```

Dibangun dengan Next.js 16, React 19, TypeScript, three.js, dan CSS biasa.

## Kredit

- Foto adegan dari [Unsplash](https://unsplash.com), karya [Ries Bosch](https://unsplash.com/@ries_bosch), [Dimitri Karastelev](https://unsplash.com/@dkfra19), [Kelly Sikkema](https://unsplash.com/@kellysikkema), [Sunrise King](https://unsplash.com/@sunriseking), [Leiada Krözjhen](https://unsplash.com/@leiadakrozjhen), dan [Filip Szalbot](https://unsplash.com/@fess0). Teks akta, tanda tangan, dan cap pada kertas digambar oleh situs ini, bukan bagian dari fotonya.
- Font: Newsreader, Public Sans, dan Courier Prime (SIL Open Font License).

## Lisensi

Hak cipta dilindungi, bukan open source. Lihat [LICENSE](LICENSE).
