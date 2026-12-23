"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { groups, serviceById, services } from "@/data/services";
import type { GroupId, Service } from "@/data/services";
import { emit, goTo, on } from "@/lib/bus";
import { checklist, countDocs, rankServices } from "@/lib/checklist";
import { useLang } from "@/lib/i18n";

const roleText: Record<Service["role"], [string, string]> = { ppat: ["Akta PPAT", "PPAT deed"], notaris: ["Akta notaris", "Notarial deed"] };

const examples: [string, string][] = [
  ["mau jual rumah warisan", "selling an inherited house"],
  ["beli rumah pakai KPR", "buying a house with a mortgage"],
  ["mendirikan PT", "setting up a company"],
  ["pisah harta sebelum menikah", "prenuptial agreement"],
];

/** Daftar layanan, bisa dicari dengan kalimat sehari-hari, dengan rincian tiap layanan. */
export function Services() {
  const { t, tx, lang } = useLang();
  const [group, setGroup] = useState<GroupId | "semua">("semua");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Service | null>(null);
  const closer = useRef<HTMLButtonElement>(null);

  useEffect(
    () =>
      on("service", (id) => {
        const service = serviceById(id);
        if (service) setOpen(service);
      }),
    [],
  );

  useEffect(() => {
    if (!open) return;
    closer.current?.focus({ preventScroll: true });
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", close);
    document.documentElement.classList.add("is-locked");
    return () => {
      window.removeEventListener("keydown", close);
      document.documentElement.classList.remove("is-locked");
    };
  }, [open]);

  const searching = query.trim().length > 1;
  const list = useMemo(() => {
    if (searching) return rankServices(query, lang).map((item) => item.service);
    return services.filter((service) => group === "semua" || service.group === group);
  }, [searching, query, lang, group]);

  const act = (service: Service, action: "docs" | "calc" | "book") => {
    setOpen(null);
    if (action === "docs") emit("docs", { service: service.id });
    if (action === "calc" && service.calc) emit("calc", service.calc);
    if (action === "book") emit("book", service.id);
    goTo(action === "docs" ? "#dokumen" : action === "calc" ? "#biaya" : "#janji");
  };

  return (
    <section id="layanan" className="band">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Layanan", "Services")}</p>
          <h2>{t("Apa yang bisa dibuatkan aktanya?", "What can be put into a deed?")}</h2>
          <p className="head__lede">
            {t(
              "Sembilan belas layanan yang paling sering diminta. Tulis keperluan Anda dengan kalimat biasa, atau pilih dari kelompoknya.",
              "The nineteen services requested most often. Describe what you need in plain words, or pick a group.",
            )}
          </p>
        </header>

        <div className="find">
          <label className="find__box">
            <span className="sr">{t("Cari layanan", "Find a service")}</span>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
              <circle cx="7.6" cy="7.6" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="m11.8 11.8 4.2 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("Contoh: mau jual rumah warisan", "Example: selling an inherited house")} maxLength={80} enterKeyHint="search" />
          </label>
          <div className="find__try">
            <span>{t("Coba:", "Try:")}</span>
            {examples.map(([id, en]) => (
              <button key={id} type="button" className="chip" onClick={() => setQuery(lang === "en" ? en : id)}>
                {lang === "en" ? en : id}
              </button>
            ))}
          </div>
        </div>

        {!searching && (
          <div className="tabs" role="group" aria-label={t("Kelompok layanan", "Service groups")}>
            <button type="button" aria-pressed={group === "semua"} onClick={() => setGroup("semua")}>
              {t("Semua", "All")} <small>{services.length}</small>
            </button>
            {groups.map((item) => (
              <button key={item.id} type="button" aria-pressed={group === item.id} onClick={() => setGroup(item.id)}>
                {tx(item.name)} <small>{services.filter((service) => service.group === item.id).length}</small>
              </button>
            ))}
          </div>
        )}

        <p className="find__count" aria-live="polite">
          {searching
            ? list.length
              ? t(`${list.length} layanan paling dekat dengan "${query.trim()}"`, `${list.length} services closest to "${query.trim()}"`)
              : t("Belum ada yang cocok. Coba kata lain, atau tanyakan lewat asisten di pojok kanan bawah.", "Nothing matches yet. Try other words, or ask the assistant at the bottom right.")
            : group === "semua"
              ? t("Semua layanan", "All services")
              : tx(groups.find((item) => item.id === group)!.note)}
        </p>

        <ul className="svc">
          {list.map((service, index) => (
            <li key={service.id} className="svc__card" data-top={searching && index === 0 ? "" : undefined}>
              <p className="svc__role" data-role={service.role}>
                {t(...roleText[service.role])}
              </p>
              <h3>{tx(service.name)}</h3>
              <p className="svc__short">{tx(service.short)}</p>
              <div className="svc__acts">
                <button type="button" className="link" onClick={() => setOpen(service)}>
                  {t("Rincian", "Details")} <span aria-hidden="true">→</span>
                </button>
                <button type="button" className="link link--quiet" onClick={() => act(service, "docs")}>
                  {countDocs(checklist(service))} {t("dokumen", "documents")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {open && (
        <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <button type="button" className="sheet__back" aria-label={t("Tutup rincian", "Close details")} onClick={() => setOpen(null)} />
          <div className="sheet__panel">
            <header className="sheet__head">
              <div>
                <p className="svc__role" data-role={open.role}>
                  {t(...roleText[open.role])}
                </p>
                <h3 id="sheet-title">{tx(open.name)}</h3>
              </div>
              <button ref={closer} type="button" className="sheet__x" onClick={() => setOpen(null)} aria-label={t("Tutup", "Close")}>
                ×
              </button>
            </header>
            <div className="sheet__body">
              <p className="sheet__short">{tx(open.short)}</p>
              <dl className="sheet__facts">
                <div>
                  <dt>{t("Siapa yang hadir", "Who attends")}</dt>
                  <dd>{tx(open.who)}</dd>
                </div>
                <div>
                  <dt>{t("Perkiraan waktu", "Typical duration")}</dt>
                  <dd>{tx(open.time)}</dd>
                </div>
              </dl>
              <h4>{t("Tahapan", "Steps")}</h4>
              <ol className="sheet__steps">
                {open.steps.map((step) => (
                  <li key={step.id}>{tx(step)}</li>
                ))}
              </ol>
              <h4>{t("Komponen biaya", "Cost components")}</h4>
              <ul className="sheet__costs">
                {open.costs.map((cost) => (
                  <li key={cost.id}>{tx(cost)}</li>
                ))}
              </ul>
              <h4>{t("Dasar hukum", "Legal basis")}</h4>
              <p className="sheet__basis">
                {open.basis.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            </div>
            <footer className="sheet__foot">
              <button type="button" className="btn btn--seal" onClick={() => act(open, "docs")}>
                {t("Daftar dokumen", "Document checklist")}
              </button>
              {open.calc && (
                <button type="button" className="btn btn--line" onClick={() => act(open, "calc")}>
                  {t("Hitung biaya", "Estimate costs")}
                </button>
              )}
              <button type="button" className="btn btn--line" onClick={() => act(open, "book")}>
                {t("Janji temu", "Appointment")}
              </button>
            </footer>
          </div>
        </div>
      )}
    </section>
  );
}
