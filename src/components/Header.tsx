"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { goTo } from "@/lib/bus";
import { useLang } from "@/lib/i18n";
import { Wordmark } from "./Brand";

const links: [string, string, string][] = [
  ["akta", "Akta", "The deed"],
  ["layanan", "Layanan", "Services"],
  ["dokumen", "Dokumen", "Documents"],
  ["biaya", "Biaya", "Costs"],
  ["lacak", "Lacak", "Track"],
  ["verifikasi", "Verifikasi", "Verify"],
  ["kantor", "Kantor", "Office"],
];

export function Header() {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("akta");

  useEffect(() => {
    const nodes = [...links.map(([id]) => id), "janji", "kamus"].map((id) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    nodes.forEach((node) => watcher.observe(node));
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const go = (id: string) => (event: React.MouseEvent) => {
    event.preventDefault();
    setOpen(false);
    goTo(`#${id}`);
  };

  return (
    <header className="top" data-open={open || undefined}>
      <a className="top__brand" href="#akta" onClick={go("akta")} aria-label={site.office}>
        <Wordmark />
        {!site.official && <span className="top__tag">{t("konsep", "concept")}</span>}
      </a>
      <nav className="top__nav" aria-label={t("Bagian halaman", "Page sections")}>
        {links.map(([id, label, english]) => (
          <a key={id} href={`#${id}`} onClick={go(id)} aria-current={active === id ? "location" : undefined}>
            {t(label, english)}
          </a>
        ))}
        <a className="top__nav-book" href="#janji" onClick={go("janji")}>
          {t("Janji temu", "Appointment")}
        </a>
      </nav>
      <div className="top__tools">
        <div className="lang" role="group" aria-label={t("Bahasa", "Language")}>
          {(["id", "en"] as const).map((code) => (
            <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)}>
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <a className="top__book" href="#janji" onClick={go("janji")} aria-current={active === "janji" ? "location" : undefined}>
          {t("Janji temu", "Appointment")}
        </a>
        <button type="button" className="top__menu" aria-expanded={open} aria-label={t("Menu", "Menu")} onClick={() => setOpen((value) => !value)}>
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
