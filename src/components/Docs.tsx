"use client";

import { useEffect, useMemo, useState } from "react";
import { groups, partyName, serviceById, services } from "@/data/services";
import { whatsappLink } from "@/lib/booking";
import { copyText, emit, on } from "@/lib/bus";
import { checklist, checklistText, countDocs, fromQuery, settle, tickKey, toQuery } from "@/lib/checklist";
import type { Answers } from "@/lib/checklist";
import { useLang } from "@/lib/i18n";

const KEY = "wiradipta-docs:v1";

/** Daftar dokumen yang menyesuaikan diri dengan layanan dan keadaan para pihak. */
export function Docs() {
  const { t, tx, lang } = useLang();
  const [serviceId, setServiceId] = useState("ajb");
  const [answers, setAnswers] = useState<Answers>({});
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const service = serviceById(serviceId) ?? services[0]!;

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as string[];
      if (Array.isArray(saved)) setTicked(new Set(saved.filter((item) => typeof item === "string").slice(0, 400)));
    } catch {
      // Simpanan yang rusak diabaikan.
    }
    const shared = fromQuery(new URLSearchParams(window.location.search));
    if (shared) {
      setServiceId(shared.service.id);
      setAnswers(shared.answers);
    }
    setLoaded(true);
    return on("docs", (detail) => {
      const next = serviceById(detail.service);
      if (!next) return;
      setServiceId(next.id);
      setAnswers(settle(next, detail.answers));
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify([...ticked]));
    } catch {
      // Tanpa penyimpanan, centang tetap berlaku selama halaman terbuka.
    }
  }, [ticked, loaded]);

  const settled = useMemo(() => settle(service, answers), [service, answers]);
  const list = useMemo(() => checklist(service, settled), [service, settled]);
  const total = countDocs(list);
  const ready = list.reduce((sum, group) => sum + group.items.filter((doc) => ticked.has(tickKey(service.id, doc.id))).length, 0);

  const toggle = (id: string) =>
    setTicked((current) => {
      const next = new Set(current);
      const key = tickKey(service.id, id);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const text = () => checklistText(service, settled, lang, ticked);
  const share = async () => {
    const url = new URL(window.location.href);
    url.search = toQuery(service, settled);
    if (lang === "en") url.searchParams.set("lang", "en");
    url.hash = "dokumen";
    emit("toast", (await copyText(url.toString())) ? t("Tautan daftar disalin", "Checklist link copied") : t("Tautan tidak bisa disalin di peramban ini", "This browser blocked copying"));
  };

  return (
    <section id="dokumen" className="band band--paper">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Daftar dokumen", "Document checklist")}</p>
          <h2>{t("Datang sekali, berkas sudah lengkap.", "Come once, with everything in hand.")}</h2>
          <p className="head__lede">
            {t(
              "Pilih layanan dan jawab beberapa pertanyaan singkat. Daftarnya menyesuaikan diri, bisa dicentang, dicetak, atau dikirim ke keluarga.",
              "Pick a service and answer a few short questions. The list adapts, and you can tick it off, print it or send it to family.",
            )}
          </p>
        </header>

        <div className="docs">
          <form className="docs__form" onSubmit={(event) => event.preventDefault()}>
            <label className="field">
              <span>{t("Layanan", "Service")}</span>
              <select
                value={service.id}
                onChange={(event) => {
                  setServiceId(event.target.value);
                  setAnswers({});
                }}
              >
                {groups.map((group) => (
                  <optgroup key={group.id} label={tx(group.name)}>
                    {services
                      .filter((item) => item.group === group.id)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {tx(item.name)}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>

            {service.asks.map((ask) => (
              <fieldset key={ask.id} className="pick">
                <legend>{tx(ask.ask)}</legend>
                <div className="pick__row">
                  {ask.options.map((option) => (
                    <label key={option.id}>
                      <input type="radio" name={`ask-${ask.id}`} checked={settled[ask.id] === option.id} onChange={() => setAnswers({ ...settled, [ask.id]: option.id })} />
                      <span>{tx(option.label)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}

            <div className="docs__meter" aria-live="polite">
              <p>
                <b>{ready}</b> {t("dari", "of")} {total} {t("dokumen sudah siap", "documents ready")}
              </p>
              <div className="meter" role="img" aria-label={t(`${ready} dari ${total} dokumen siap`, `${ready} of ${total} documents ready`)}>
                <i style={{ width: `${total ? (ready / total) * 100 : 0}%` }} />
              </div>
              <p className="docs__time">{tx(service.time)}</p>
            </div>
          </form>

          <div className="docs__sheet">
            <header className="docs__top">
              <div>
                <p className="docs__kicker">{t("Daftar dokumen", "Document checklist")}</p>
                <h3>{tx(service.name)}</h3>
              </div>
              <button type="button" className="link" onClick={() => emit("service", service.id)}>
                {t("Tahapan & biaya", "Steps & costs")} <span aria-hidden="true">→</span>
              </button>
            </header>
            {list.map((group) => (
              <div key={group.party} className="docs__group">
                <h4>{tx(partyName[group.party])}</h4>
                <ul>
                  {group.items.map((doc) => {
                    const done = ticked.has(tickKey(service.id, doc.id));
                    return (
                      <li key={doc.id}>
                        <label className="tick" data-done={done || undefined}>
                          <input type="checkbox" checked={done} onChange={() => toggle(doc.id)} />
                          <span className="tick__box" aria-hidden="true" />
                          <span className="tick__text">
                            {tx(doc.text)}
                            {doc.note && <small>{tx(doc.note)}</small>}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <p className="docs__note">
              {t(
                "Dokumen asli dibawa saat tanda tangan. Dokumen tambahan dapat diminta setelah pemeriksaan.",
                "Bring the originals when signing. Extra documents may be requested after review.",
              )}
            </p>
            <footer className="docs__acts">
              <button type="button" className="btn btn--seal" onClick={() => window.print()}>
                {t("Cetak daftar", "Print")}
              </button>
              <a className="btn btn--line" href={whatsappLink(text())} target="_blank" rel="noopener noreferrer">
                {t("Kirim lewat WhatsApp", "Send via WhatsApp")}
              </a>
              <button type="button" className="btn btn--line" onClick={async () => emit("toast", (await copyText(text())) ? t("Daftar disalin", "Checklist copied") : t("Tidak bisa menyalin di peramban ini", "This browser blocked copying"))}>
                {t("Salin teks", "Copy text")}
              </button>
              <button type="button" className="btn btn--line" onClick={share}>
                {t("Salin tautan", "Copy link")}
              </button>
              {ready > 0 && (
                <button type="button" className="link link--quiet" onClick={() => setTicked((current) => new Set([...current].filter((key) => !key.startsWith(`${service.id}:`))))}>
                  {t("Hapus centang", "Clear ticks")}
                </button>
              )}
            </footer>
          </div>
        </div>
      </div>
    </section>
  );
}
