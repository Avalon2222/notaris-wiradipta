"use client";

import { useMemo, useState } from "react";
import { faq } from "@/data/faq";
import { findTerms, glossary } from "@/data/glossary";
import { officeAddress, site } from "@/data/site";
import { emit, goTo } from "@/lib/bus";
import { useLang } from "@/lib/i18n";
import { Emblem } from "./Brand";

/** Empat keterangan pokok tepat di bawah adegan pembuka. */
export function Strip() {
  const { t, tx } = useLang();
  const facts: [string, string][] = [
    [t("Menjabat sejak", "In office since"), String(site.since)],
    [t("Wilayah jabatan notaris", "Notary's area of office"), tx(site.notaryArea)],
    [t("Daerah kerja PPAT", "PPAT working area"), tx(site.ppatArea)],
    [t("Jam buka", "Opening hours"), t("Senin–Jumat 09.00–17.00", "Mon–Fri 09:00–17:00")],
  ];
  return (
    <section className="strip" aria-label={t("Ringkasan kantor", "Office summary")}>
      <dl className="wrap">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const principles: { id: string; title: [string, string]; body: [string, string] }[] = [
  {
    id: "hadir",
    title: ["Dibacakan dan dijelaskan", "Read aloud and explained"],
    body: ["Setiap akta dibacakan di hadapan para pihak. Bagian yang belum jelas dijelaskan dulu, baru ditandatangani.", "Every deed is read aloud to the parties. Anything unclear is explained first, then signed."],
  },
  {
    id: "netral",
    title: ["Tidak berpihak", "Impartial"],
    body: ["Pejabat menjaga kepentingan semua pihak dalam akta, bukan hanya pihak yang datang lebih dulu.", "The official safeguards the interests of every party to a deed, not just the one who came first."],
  },
  {
    id: "rahasia",
    title: ["Rahasia jabatan", "Professional secrecy"],
    body: ["Isi akta dan keterangan yang diperoleh tidak dibuka kepada pihak lain, kecuali diwajibkan undang-undang.", "The contents of a deed and what is learned are not disclosed to others, unless the law requires it."],
  },
  {
    id: "biaya",
    title: ["Biaya dijelaskan di depan", "Costs explained up front"],
    body: ["Pajak, biaya negara, dan uang jasa dirinci sebelum pekerjaan dimulai. Tidak ada biaya yang muncul di tengah jalan.", "Taxes, state fees and the service fee are itemised before work starts. No costs appear midway."],
  },
];

/** Profil kantor, prinsip kerja, alamat, dan jam buka. */
export function Office() {
  const { t, tx } = useLang();
  return (
    <section id="kantor" className="band band--paper">
      <div className="wrap office">
        <div className="office__main">
          <p className="eyebrow">{t("Kantor", "The office")}</p>
          <h2>{site.notary}</h2>
          <p className="office__lede">
            {t(
              `Notaris dan Pejabat Pembuat Akta Tanah yang berkedudukan di Jakarta Selatan sejak ${site.since}. Kantor menangani akta pertanahan, badan usaha, keluarga dan waris, serta perjanjian.`,
              `A notary and Land Deed Official seated in South Jakarta since ${site.since}. The office handles land deeds, business entities, family and inheritance matters, and agreements.`,
            )}
          </p>
          <ul className="creed">
            {principles.map((item) => (
              <li key={item.id}>
                <h3>{t(...item.title)}</h3>
                <p>{t(...item.body)}</p>
              </li>
            ))}
          </ul>
        </div>

        <aside className="card office__card">
          <Emblem size={56} tone="var(--ink)" />
          <dl>
            <div>
              <dt>{t("Alamat", "Address")}</dt>
              <dd>{officeAddress}</dd>
            </div>
            <div>
              <dt>{t("Jam buka", "Hours")}</dt>
              <dd>
                {tx(site.hours.weekday)}
                <br />
                {tx(site.hours.saturday)}
              </dd>
            </div>
            <div>
              <dt>{t("Telepon", "Phone")}</dt>
              <dd>{site.phoneLabel}</dd>
            </div>
            <div>
              <dt>{t("SK Notaris", "Notary decree")}</dt>
              <dd className="mono">{site.decrees.notary}</dd>
            </div>
            <div>
              <dt>{t("SK PPAT", "PPAT decree")}</dt>
              <dd className="mono">{site.decrees.ppat}</dd>
            </div>
          </dl>
          {!site.official && <p className="office__sample">{t("Nama, alamat, nomor telepon, dan nomor SK di atas adalah contoh.", "The name, address, phone number and decree numbers above are samples.")}</p>}
          <button type="button" className="btn btn--seal" onClick={() => goTo("#janji")}>
            {t("Buat janji temu", "Book an appointment")}
          </button>
        </aside>
      </div>
    </section>
  );
}

/** Kamus istilah dan pertanyaan yang sering diajukan. */
export function Lexicon() {
  const { t, tx } = useLang();
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const found = useMemo(() => findTerms(query), [query]);
  const searching = query.trim().length > 0;
  const shown = searching || all ? found : found.slice(0, 9);

  return (
    <section id="kamus" className="band">
      <div className="wrap lex">
        <div className="lex__terms">
          <header className="head head--left">
            <p className="eyebrow">{t("Kamus istilah", "Glossary")}</p>
            <h2>{t("Istilah kantor notaris, dalam bahasa sehari-hari.", "Notary terms, in everyday language.")}</h2>
          </header>
          <label className="find__box find__box--small">
            <span className="sr">{t("Cari istilah", "Search terms")}</span>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
              <circle cx="7.6" cy="7.6" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="m11.8 11.8 4.2 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("Contoh: covernote, roya, BPHTB", "Example: covernote, roya, BPHTB")} maxLength={40} />
          </label>
          <dl className="terms" aria-live="polite">
            {shown.map((item) => (
              <div key={item.id}>
                <dt>{item.term}</dt>
                <dd>{tx(item.means)}</dd>
              </div>
            ))}
          </dl>
          {found.length === 0 && (
            <p className="empty">
              {t("Istilah itu belum ada di kamus.", "That term is not in the glossary yet.")}{" "}
              <button type="button" className="link" onClick={() => emit("chat", query.trim())}>
                {t("Tanyakan ke asisten", "Ask the assistant")} →
              </button>
            </p>
          )}
          {!searching && found.length > 9 && (
            <button type="button" className="link" onClick={() => setAll((value) => !value)}>
              {all ? t("Tampilkan lebih sedikit", "Show fewer") : t(`Tampilkan semua ${glossary.length} istilah`, `Show all ${glossary.length} terms`)}
            </button>
          )}
        </div>

        <div className="lex__faq">
          <header className="head head--left">
            <p className="eyebrow">{t("Sering ditanyakan", "Frequently asked")}</p>
          </header>
          <div className="faq">
            {faq.map((item, index) => (
              <details key={item.id} open={index === 0}>
                <summary>{tx(item.q)}</summary>
                <p>{tx(item.a)}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const credits: [string, string][] = [
  ["Ries Bosch", "https://unsplash.com/@ries_bosch"],
  ["Dimitri Karastelev", "https://unsplash.com/@dkfra19"],
  ["Kelly Sikkema", "https://unsplash.com/@kellysikkema"],
  ["Sunrise King", "https://unsplash.com/@sunriseking"],
  ["Leiada Krözjhen", "https://unsplash.com/@leiadakrozjhen"],
  ["Filip Szalbot", "https://unsplash.com/@fess0"],
];

export function Footer() {
  const { t, tx } = useLang();
  return (
    <footer className="foot">
      <div className="wrap foot__grid">
        <div>
          <p className="foot__name">
            <Emblem size={40} tone="#f3efe6" accent="var(--brass-light)" />
            <span>
              <b>{site.notary}</b>
              <small>{tx(site.tagline)}</small>
            </span>
          </p>
          <p className="foot__text">
            {officeAddress}
            <br />
            {tx(site.hours.weekday)}
          </p>
        </div>
        <nav className="foot__nav" aria-label={t("Tautan cepat", "Quick links")}>
          {(
            [
              ["#layanan", "Layanan", "Services"],
              ["#dokumen", "Daftar dokumen", "Document checklist"],
              ["#biaya", "Simulasi biaya", "Cost estimate"],
              ["#lacak", "Lacak berkas", "Track a file"],
              ["#verifikasi", "Verifikasi dokumen", "Verify a document"],
              ["#janji", "Janji temu", "Appointment"],
              ["#kamus", "Kamus istilah", "Glossary"],
            ] as const
          ).map(([href, id, en]) => (
            <a
              key={href}
              href={href}
              onClick={(event) => {
                event.preventDefault();
                goTo(href);
              }}
            >
              {t(id, en)}
            </a>
          ))}
        </nav>
        <div className="foot__notes">
          <p>
            {t(
              "Isi situs ini adalah informasi umum dan bukan nasihat hukum. Setiap keadaan berbeda; keputusan sebaiknya diambil setelah berkonsultasi.",
              "This site offers general information, not legal advice. Every situation differs; decisions are best made after a consultation.",
            )}
          </p>
          {!site.official && (
            <p className="foot__concept">
              {t("Proyek konsep oleh ", "A concept project by ")}
              <a href={site.studio.url} target="_blank" rel="noopener noreferrer">
                {site.studio.name}
              </a>
              {t(". Kantor, nama notaris, nomor SK, dan seluruh data berkas hanyalah contoh.", ". The office, the notary's name, decree numbers and all file data are samples.")}
            </p>
          )}
          <p className="foot__credits">
            {t("Foto: ", "Photos: ")}
            {credits.map(([name, url], index) => (
              <span key={name}>
                <a href={`${url}?utm_source=notaris-wiradipta&utm_medium=referral`} target="_blank" rel="noopener noreferrer">
                  {name}
                </a>
                {index < credits.length - 1 ? ", " : ""}
              </span>
            ))}
            {t(" di Unsplash.", " on Unsplash.")}
          </p>
        </div>
      </div>
    </footer>
  );
}
