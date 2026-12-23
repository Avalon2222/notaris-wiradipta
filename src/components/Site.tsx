"use client";

import { useEffect } from "react";
import { site } from "@/data/site";
import { LangProvider, useLang } from "@/lib/i18n";
import { normalizeCode } from "@/lib/track";
import { Booking } from "./Booking";
import { Toaster } from "./Brand";
import { Chat } from "./Chat";
import { Cost } from "./Cost";
import { Docs } from "./Docs";
import { Film } from "./Film";
import { Header } from "./Header";
import { Footer, Lexicon, Office, Strip } from "./Office";
import { Services } from "./Services";
import { Track, Verify } from "./Track";

function Page() {
  const { t } = useLang();

  useEffect(() => {
    // Tautan berbagi membawa pengunjung langsung ke bagian yang dimaksud.
    const query = new URLSearchParams(window.location.search);
    const hash = window.location.hash;
    const code = query.get("kode");
    const place = hash.length > 1 ? hash : query.has("hitung") ? "#biaya" : query.has("layanan") ? "#dokumen" : code ? (normalizeCode(code) ? "#lacak" : "#verifikasi") : "";
    if (place && place !== "#akta") window.setTimeout(() => document.querySelector(place)?.scrollIntoView(), 80);
  }, []);

  return (
    <>
      <a className="skip" href="#layanan">
        {t("Langsung ke layanan", "Skip to services")}
      </a>
      <Header />
      <main>
        <Film />
        {!site.official && (
          <p className="concept">
            <span>{t("Proyek konsep", "Concept project")}</span>
            {t("Kantor, nama notaris, dan seluruh data berkas di situs ini adalah contoh.", "The office, the notary's name and all file data on this site are samples.")}
          </p>
        )}
        <Strip />
        <Services />
        <Docs />
        <Cost />
        <Track />
        <Verify />
        <Booking />
        <Office />
        <Lexicon />
      </main>
      <Footer />
      <Chat />
      <Toaster />
    </>
  );
}

export function Site() {
  return (
    <LangProvider>
      <Page />
    </LangProvider>
  );
}
