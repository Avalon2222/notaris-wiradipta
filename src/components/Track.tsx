"use client";

import { useEffect, useState } from "react";
import { on } from "@/lib/bus";
import { dateLabel, relativeDay, wibDay } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { normalizeCode, sampleCodes, track } from "@/lib/track";
import type { Tracked } from "@/lib/track";
import { kindName, normalizeVerify, sampleVerifyCodes, verify } from "@/lib/verify";
import type { VerifyResult } from "@/lib/verify";
import { Check } from "./Brand";

const stateText: Record<Tracked["stages"][number]["state"], [string, string]> = { selesai: ["Selesai", "Done"], berjalan: ["Sedang berjalan", "In progress"], menunggu: ["Menunggu", "Waiting"] };

/** Lacak berkas: posisi sebuah berkas pada hari ini, tahap demi tahap. */
export function Track() {
  const { t, tx, lang } = useLang();
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    setToday(wibDay());
    const code = normalizeCode(new URLSearchParams(window.location.search).get("kode") ?? "");
    if (code) {
      setDraft(code);
      setAsked(code);
    }
    return on("track", (value) => {
      setDraft(value);
      setAsked(value);
    });
  }, []);

  const found: Tracked | null = asked && today ? track(asked, today) : null;
  const look = (value: string) => {
    setDraft(value);
    setAsked(value);
  };

  return (
    <section id="lacak" className="band band--paper">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Lacak berkas", "Track a file")}</p>
          <h2>{t("Berkas Anda sedang di tahap mana?", "Where is your file right now?")}</h2>
          <p className="head__lede">
            {t(
              "Masukkan nomor berkas dari tanda terima. Tidak perlu menelepon kantor untuk tahu perkembangannya.",
              "Enter the file number from your receipt. No need to call the office for an update.",
            )}
          </p>
        </header>

        <form
          className="ask"
          onSubmit={(event) => {
            event.preventDefault();
            setAsked(draft);
          }}
        >
          <label className="ask__box">
            <span className="sr">{t("Nomor berkas", "File number")}</span>
            <input value={draft} onChange={(event) => setDraft(event.target.value.toUpperCase())} placeholder="NW-2612-0147" maxLength={20} autoComplete="off" spellCheck={false} />
          </label>
          <button type="submit" className="btn btn--seal" disabled={!draft.trim()}>
            {t("Lacak", "Track")}
          </button>
          <p className="ask__try">
            <span>{t("Berkas contoh:", "Sample files:")}</span>
            {sampleCodes().map((code) => (
              <button key={code} type="button" className="chip chip--mono" onClick={() => look(code)}>
                {code}
              </button>
            ))}
          </p>
        </form>

        <div aria-live="polite">
          {asked && today && !found && (
            <p className="empty">
              {normalizeCode(asked)
                ? t(`Berkas ${normalizeCode(asked)} tidak ada dalam daftar. Periksa lagi nomor pada tanda terima.`, `File ${normalizeCode(asked)} is not on the list. Please check the number on your receipt.`)
                : t("Bentuk nomor berkas: NW, empat angka, empat angka. Contoh: NW-2612-0147.", "A file number looks like NW, four digits, four digits. Example: NW-2612-0147.")}
            </p>
          )}
          {found && today && (
            <article className="file">
              <header className="file__head">
                <div>
                  <p className="file__code">{found.sample.code}</p>
                  <h3>{tx(found.sample.title)}</h3>
                  <p className="file__who">{found.sample.parties}</p>
                </div>
                <dl className="file__dates">
                  <div>
                    <dt>{t("Diterima", "Received")}</dt>
                    <dd>{dateLabel(found.received, lang)}</dd>
                  </div>
                  <div>
                    <dt>{found.done ? t("Selesai", "Completed") : t("Perkiraan selesai", "Expected by")}</dt>
                    <dd>
                      {dateLabel(found.finish, lang)}
                      {!found.done && <small>{relativeDay(found.finish, today, lang)}</small>}
                    </dd>
                  </div>
                </dl>
              </header>

              <div className="file__bar" role="img" aria-label={t(`Kemajuan ${Math.round(found.progress * 100)} persen`, `${Math.round(found.progress * 100)} percent complete`)}>
                <i style={{ width: `${Math.round(found.progress * 100)}%` }} />
              </div>
              <p className="file__now">
                <b>{found.done ? t("Selesai", "Completed") : t(`Tahap ${found.current + 1} dari ${found.stages.length}`, `Stage ${found.current + 1} of ${found.stages.length}`)}</b>
                {" · "}
                {tx(found.stages[found.current]!.name)}
              </p>
              {found.sample.note && <p className="file__note">{tx(found.sample.note)}</p>}

              <ol className="steps">
                {found.stages.map((stage) => (
                  <li key={stage.id} data-state={stage.state}>
                    <span className="steps__dot" aria-hidden="true">
                      {stage.state === "selesai" && <Check size={12} />}
                    </span>
                    <div>
                      <p className="steps__name">
                        {tx(stage.name)}
                        <span className="pill" data-state={stage.state}>
                          {t(...stateText[stage.state])}
                        </span>
                      </p>
                      <p className="steps__note">{tx(stage.note)}</p>
                      <p className="steps__meta">
                        {tx(stage.by)} · {stage.state === "menunggu" ? t(`perkiraan mulai ${dateLabel(stage.start, lang)}`, `expected to start ${dateLabel(stage.start, lang)}`) : stage.state === "berjalan" ? t(`sejak ${dateLabel(stage.start, lang)}`, `since ${dateLabel(stage.start, lang)}`) : dateLabel(stage.end, lang)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="file__foot">{t("Lama tiap tahap dihitung dalam hari kerja dan dapat bergeser mengikuti antrean instansi.", "Stage lengths are counted in working days and may shift with agency queues.")}</p>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}

const verdict: Record<VerifyResult["status"], [string, string]> = {
  berlaku: ["Terdaftar dan berlaku", "Registered and valid"],
  berakhir: ["Terdaftar, masa berlaku habis", "Registered, no longer valid"],
  dicabut: ["Sudah dicabut", "Withdrawn"],
  kosong: ["Tidak terdaftar", "Not registered"],
  format: ["Kode tidak dikenali", "Code not recognised"],
};

/** Verifikasi dokumen: pihak ketiga memeriksa keaslian covernote, legalisasi, atau salinan akta. */
export function Verify() {
  const { t, tx, lang } = useLang();
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    setToday(wibDay());
    const code = normalizeVerify(new URLSearchParams(window.location.search).get("kode") ?? "");
    if (code) {
      setDraft(code);
      setAsked(code);
    }
    return on("verify", (value) => {
      setDraft(value);
      setAsked(value);
    });
  }, []);

  const result = asked && today ? verify(asked, today) : null;

  return (
    <section id="verifikasi" className="band band--ink">
      <div className="wrap verify">
        <div className="verify__text">
          <p className="eyebrow eyebrow--light">{t("Verifikasi dokumen", "Verify a document")}</p>
          <h2>{t("Pastikan dokumen ini benar dari kantor kami.", "Confirm a document truly came from this office.")}</h2>
          <p>
            {t(
              "Bank, pembeli, atau rekan bisnis dapat memeriksa covernote, legalisasi, dan salinan akta lewat kode di sudut dokumen. Yang tampil hanya jenis, nomor, dan masa berlakunya, bukan isi dokumen.",
              "Banks, buyers or business partners can check a covernote, a legalisation or a deed copy using the code printed in its corner. Only the type, number and validity are shown, never the contents.",
            )}
          </p>
          <ul className="verify__points">
            <li>{t("Dua karakter terakhir adalah angka kontrol, jadi salah ketik langsung ketahuan.", "The last two characters are check digits, so typos are caught at once.")}</li>
            <li>{t("Covernote adalah surat keterangan proses, bukan pengganti sertipikat.", "A covernote states that a process is under way. It does not replace a certificate.")}</li>
          </ul>
        </div>

        <div className="verify__tool">
          <form
            className="ask ask--dark"
            onSubmit={(event) => {
              event.preventDefault();
              setAsked(draft);
            }}
          >
            <label className="ask__box">
              <span className="sr">{t("Kode verifikasi", "Verification code")}</span>
              <input value={draft} onChange={(event) => setDraft(event.target.value.toUpperCase())} placeholder="CN-0147-2612-U5" maxLength={24} autoComplete="off" spellCheck={false} />
            </label>
            <button type="submit" className="btn btn--brass" disabled={!draft.trim()}>
              {t("Periksa", "Check")}
            </button>
            <p className="ask__try">
              <span>{t("Kode contoh:", "Sample codes:")}</span>
              {sampleVerifyCodes()
                .filter((_, index) => [0, 1, 5, 2].includes(index))
                .map((code) => (
                  <button
                    key={code}
                    type="button"
                    className="chip chip--mono chip--dark"
                    onClick={() => {
                      setDraft(code);
                      setAsked(code);
                    }}
                  >
                    {code}
                  </button>
                ))}
            </p>
          </form>

          <div aria-live="polite">
            {result && (
              <article className="proof" data-status={result.status}>
                <p className="proof__seal" aria-hidden="true">
                  {result.status === "berlaku" ? "✓" : result.status === "berakhir" ? "!" : "×"}
                </p>
                <div className="proof__main">
                  <h3>{t(...verdict[result.status])}</h3>
                  {result.status === "format" && (
                    <p>
                      {result.reason === "kontrol"
                        ? t("Angka kontrol di ujung kode tidak cocok. Kemungkinan ada huruf atau angka yang salah ketik.", "The check digits at the end do not match. A letter or digit was probably mistyped.")
                        : t("Bentuk kode: dua huruf, empat angka, empat angka, dua karakter. Contoh: CN-0147-2612-U5.", "A code looks like two letters, four digits, four digits, two characters. Example: CN-0147-2612-U5.")}
                    </p>
                  )}
                  {result.status === "kosong" && (
                    <p>
                      {t(
                        `Kode ${result.code} tidak ada dalam daftar dokumen yang kami terbitkan. Mohon jangan mengandalkan dokumen tersebut sebelum menghubungi kantor.`,
                        `Code ${result.code} is not in the list of documents we have issued. Please do not rely on that document before contacting the office.`,
                      )}
                    </p>
                  )}
                  {"item" in result && (
                    <>
                      <dl className="proof__facts">
                        <div>
                          <dt>{t("Jenis", "Type")}</dt>
                          <dd>{tx(kindName[result.item.kind])}</dd>
                        </div>
                        <div>
                          <dt>{t("Nomor", "Number")}</dt>
                          <dd>{result.item.number}</dd>
                        </div>
                        <div>
                          <dt>{t("Perihal", "Subject")}</dt>
                          <dd>{tx(result.item.about)}</dd>
                        </div>
                        <div>
                          <dt>{t("Diterbitkan", "Issued")}</dt>
                          <dd>{dateLabel(result.issuedOn, lang)}</dd>
                        </div>
                        <div>
                          <dt>{t("Berlaku sampai", "Valid until")}</dt>
                          <dd>{result.until ? dateLabel(result.until, lang) : t("Tidak berbatas waktu", "No expiry")}</dd>
                        </div>
                      </dl>
                      {result.status === "dicabut" && result.item.revoked && <p>{tx(result.item.revoked)}</p>}
                      {result.status === "berakhir" && <p>{t("Dokumen ini asli, tetapi masa berlakunya sudah lewat. Mintalah keterangan terbaru dari kantor.", "This document is genuine, but its validity has lapsed. Please ask the office for an updated statement.")}</p>}
                    </>
                  )}
                </div>
              </article>
            )}
            {!result && <p className="proof__idle">{t("Hasil pemeriksaan akan tampil di sini.", "The result will appear here.")}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
