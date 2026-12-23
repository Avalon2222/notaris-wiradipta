"use client";

import { useRef } from "react";
import { captions, chapterNames } from "@/data/story";
import { beat, chapters } from "@/film/timeline";
import { useFilm } from "@/film/useFilm";
import { goTo } from "@/lib/bus";
import { useLang } from "@/lib/i18n";
import { Check } from "./Brand";

const jump = (hash: string) => (event: React.MouseEvent) => {
  event.preventDefault();
  goTo(hash);
};

/** Adegan pembuka: satu akta jual beli diikuti dari berkas pertama sampai sertipikat berganti nama. */
export function Film() {
  const { t, tx } = useLang();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { mode, chapter, seek } = useFilm(root, canvas);

  return (
    <section id="akta" ref={root} className={`film film--${mode}`} aria-label={t("Perjalanan sebuah akta, dari berkas pertama sampai sertipikat diserahkan", "The journey of a deed, from the first document to the certificate handover")}>
      <div className="film__stage">
        <div className="film__poster" aria-hidden="true" />
        <canvas ref={canvas} className="film__canvas" aria-hidden="true" />
        <div className="film__veil" data-band="-1,-1,0.022,0.056" aria-hidden="true" />

        <div className="film__hero" data-band="-1,-1,0.02,0.05">
          <p className="eyebrow eyebrow--light">{t("Notaris & PPAT · Jakarta Selatan", "Notary & PPAT · South Jakarta")}</p>
          <h1>
            {t("Dari berkas pertama", "From the first document")}
            <br />
            <em>{t("sampai sertipikat berganti nama.", "to a certificate in a new name.")}</em>
          </h1>
          <p className="film__lede">
            {t(
              "Gulir untuk mengikuti satu akta jual beli: dokumen diperiksa, akta disusun dan dibacakan, ditandatangani, dicap, diarsipkan, lalu diserahkan.",
              "Scroll to follow one sale deed: documents are checked, the deed is drafted and read aloud, signed, sealed, filed, then handed over.",
            )}
          </p>
          <div className="film__cta">
            <button type="button" className="btn btn--brass" onClick={() => (mode === "flat" ? goTo("#cerita") : seek(0.106))}>
              {t("Ikuti perjalanan akta", "Follow the deed")}
              <span aria-hidden="true"> ↓</span>
            </button>
            <a className="btn btn--glass" href="#dokumen" onClick={jump("#dokumen")}>
              {t("Siapkan dokumen", "Prepare documents")}
            </a>
          </div>
        </div>

        {captions.map((caption) => (
          <article key={caption.id} className={`cap cap--${caption.side}${caption.slim ? " cap--slim" : ""}`} data-band={caption.band.join(",")}>
            <p className="cap__kicker">{tx(caption.kicker)}</p>
            <h2>{tx(caption.title)}</h2>
            <p className="cap__body">{tx(caption.body)}</p>
            {caption.ticks && (
              <ul className="cap__ticks">
                {caption.ticks.map((tick) => (
                  <li key={tick.text.id} data-band={`${tick.at},${tick.at + 0.008},2,2`}>
                    <Check />
                    {tx(tick.text)}
                  </li>
                ))}
              </ul>
            )}
            {caption.extra === "register" && (
              <p className="cap__register" data-band={`${beat.shelf[0]},${beat.shelf[0] + 0.014},2,2`}>
                <span>{t("Buku daftar akta", "Register of deeds")}</span>
                <b>No. 147 · {t("14 Desember 2026", "14 December 2026")}</b>
                <i>{t("Minuta tersimpan", "Original filed")}</i>
              </p>
            )}
            {caption.extra === "certificate" && (
              <div className="deedcard" aria-label={t("Kutipan sertipikat: nama pemegang hak berganti", "Certificate excerpt: the holder's name changes")}>
                <p className="deedcard__head">
                  <span>{t("Sertipikat Hak Milik", "Freehold Certificate")}</span>
                  <span>No. 02417</span>
                </p>
                <p className="deedcard__label">{t("Pemegang hak", "Holder")}</p>
                <p className="deedcard__old">
                  <span>BIMA ARYASATYA</span>
                </p>
                <p className="deedcard__new">
                  <span>KIRANA MAHESWARI</span>
                </p>
                <p className="deedcard__stamp">{t("Balik nama dicatat", "Transfer recorded")}</p>
              </div>
            )}
            {caption.link && (
              <a className="cap__link" href={caption.link.href} onClick={jump(caption.link.href)}>
                {tx(caption.link.label)} <span aria-hidden="true">→</span>
              </a>
            )}
          </article>
        ))}

        <div className="film__end" data-band="0.981,0.993,2,2">
          <p className="eyebrow eyebrow--light">{t("Perjalanan akta selesai", "The deed's journey is complete")}</p>
          <h2>{t("Sekarang giliran berkas Anda.", "Now it is your file's turn.")}</h2>
          <div className="film__cta">
            <a className="btn btn--brass" href="#dokumen" onClick={jump("#dokumen")}>
              {t("Siapkan dokumen", "Prepare documents")}
            </a>
            <a className="btn btn--glass" href="#biaya" onClick={jump("#biaya")}>
              {t("Simulasi biaya & pajak", "Estimate costs & taxes")}
            </a>
            <a className="btn btn--glass" href="#janji" onClick={jump("#janji")}>
              {t("Buat janji temu", "Book an appointment")}
            </a>
          </div>
        </div>

        <nav className="rail" aria-label={t("Tahap perjalanan akta", "Stages of the deed")}>
          {chapters.map((item, index) => (
            <button key={item.id} type="button" className="rail__dot" aria-current={chapter === index ? "step" : undefined} data-done={index < chapter || undefined} onClick={() => seek(item.from + (index === 0 ? 0.106 : index === 2 ? 0.036 : 0.03))}>
              <span className="rail__num">{String(index + 1).padStart(2, "0")}</span>
              <span className="rail__name">{tx(chapterNames[item.id])}</span>
            </button>
          ))}
        </nav>

        <a className="film__skip" href="#layanan" onClick={jump("#layanan")}>
          {t("Lewati cerita", "Skip the story")} <span aria-hidden="true">↓</span>
        </a>
        <p className="film__hint" data-band="-1,-1,0.008,0.024" aria-hidden="true">
          <span />
          {t("Gulir pelan-pelan", "Scroll slowly")}
        </p>
        <p className="film__wait" aria-hidden="true">
          {t("Menyiapkan adegan…", "Preparing the scene…")}
        </p>
      </div>

      {mode === "flat" && (
        <ol id="cerita" className="flat">
          {captions.map((caption) => (
            <li key={caption.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={caption.still} alt={tx(caption.alt)} width={1400} height={933} loading="lazy" decoding="async" />
              <div>
                <p className="cap__kicker">{tx(caption.kicker)}</p>
                <h2>{tx(caption.title)}</h2>
                <p>{tx(caption.body)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
