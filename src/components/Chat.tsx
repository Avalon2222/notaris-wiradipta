"use client";

import { useEffect, useRef, useState } from "react";
import { serviceById } from "@/data/services";
import { site } from "@/data/site";
import { emit, goTo, on } from "@/lib/bus";
import { answer } from "@/lib/chat/engine";
import type { Answer, Card, Turn } from "@/lib/chat/engine";
import { checklist, countDocs } from "@/lib/checklist";
import { estimate, kindName, payerName } from "@/lib/cost";
import { dateLabel, rupiah, rupiahShort, wibDay } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { track } from "@/lib/track";
import { kindName as issuedName, verify } from "@/lib/verify";
import { Emblem } from "./Brand";

type Message = { id: number; role: "user" | "bot"; text: string; cards?: Card[]; chips?: string[] };
const KEY = "wiradipta-chat:v1";

const verdict: Record<string, [string, string]> = {
  berlaku: ["Terdaftar dan berlaku", "Registered and valid"],
  berakhir: ["Terdaftar, masa berlaku habis", "Registered, no longer valid"],
  dicabut: ["Sudah dicabut", "Withdrawn"],
  kosong: ["Tidak terdaftar", "Not registered"],
  format: ["Kode tidak dikenali", "Code not recognised"],
};

/** Asisten kantor: menjawab soal layanan, dokumen, biaya, status berkas, dan keaslian dokumen. */
export function Chat() {
  const { t, tx, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const counter = useRef(1);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]") as Message[];
      if (Array.isArray(saved) && saved.length) {
        setMessages(saved.slice(-30));
        counter.current = Math.max(...saved.map((item) => item.id)) + 1;
      }
    } catch {
      // Riwayat yang rusak diabaikan.
    }
    return on("chat", (text) => {
      setOpen(true);
      if (text) void sendRef.current(text);
    });
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Tanpa penyimpanan, obrolan tetap berjalan.
    }
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus({ preventScroll: true });
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, 600);
    if (!text || busy) return;
    const mine: Message = { id: counter.current++, role: "user", text };
    const history = [...messages, mine];
    setMessages(history);
    setDraft("");
    setBusy(true);
    const turns: Turn[] = history.slice(-8).map((item) => ({ role: item.role, text: item.text }));
    let result: Answer;
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turns, lang }), signal: AbortSignal.timeout(24_000) });
      if (!response.ok) throw new Error(String(response.status));
      result = (await response.json()) as Answer;
      if (typeof result.text !== "string") throw new Error("bentuk");
    } catch {
      // Kalau server tidak terjangkau, mesin jawab yang sama dijalankan di peramban.
      result = answer(turns, lang, wibDay());
    }
    setMessages((current) => [...current, { id: counter.current++, role: "bot", text: result.text, cards: result.cards, chips: result.chips }]);
    setBusy(false);
  };
  const sendRef = useRef(send);
  sendRef.current = send;

  const starters = [
    t("Dokumen apa untuk jual beli rumah?", "Which documents for a house sale?"),
    t("Biaya jual beli rumah 2,45 miliar di Jakarta", "Costs for a 2.45 billion house sale in Jakarta"),
    t("Cek berkas NW-2612-0147", "Check file NW-2612-0147"),
    t("Apa beda legalisasi dan waarmerking?", "Legalisation vs waarmerking?"),
  ];
  const lastId = messages.at(-1)?.id;
  // Setelah kartu dipakai, jendela obrolan ditutup supaya bagian yang dituju terlihat.
  const tidy = () => setOpen(false);

  const renderCard = (card: Card, index: number) => {
    const today = wibDay();
    if (card.kind === "cost") {
      const result = estimate(card.input);
      const value = card.input.kind === "kredit" ? card.input.loan : card.input.kind === "pt" ? card.input.capital : card.input.price;
      return (
        <div key={index} className="bub__box">
          <small>
            {tx(kindName[card.input.kind])} · {rupiahShort(value, lang)}
          </small>
          {result.byPayer.map((item) => (
            <p key={item.payer} className="bub__row">
              <span>{tx(payerName[item.payer])}</span>
              <b>{rupiah(item.total, lang)}</b>
            </p>
          ))}
          <small>{t("Pajak dan biaya negara, belum termasuk uang jasa.", "Taxes and state fees, service fee not included.")}</small>
          <button
            type="button"
            className="btn btn--seal"
            onClick={() => {
              emit("cost", card.input);
              goTo("#biaya");
              tidy();
            }}
          >
            {t("Lihat rinciannya", "See the breakdown")}
          </button>
        </div>
      );
    }
    if (card.kind === "docs") {
      const service = serviceById(card.service);
      if (!service) return null;
      const groups = checklist(service, card.answers);
      return (
        <div key={index} className="bub__box">
          <small>{t("Daftar dokumen", "Document checklist")}</small>
          <b>{tx(service.name)}</b>
          <small>
            {countDocs(groups)} {t("dokumen", "documents")} · {groups.length} {t("kelompok", "groups")}
          </small>
          <button
            type="button"
            className="btn btn--seal"
            onClick={() => {
              emit("docs", { service: service.id, answers: card.answers });
              goTo("#dokumen");
              tidy();
            }}
          >
            {t("Buka daftarnya", "Open the checklist")}
          </button>
        </div>
      );
    }
    if (card.kind === "service") {
      return (
        <ul key={index} className="bub__cards">
          {card.ids.map((id) => {
            const service = serviceById(id);
            if (!service) return null;
            return (
              <li key={id}>
                <span>
                  <b>{tx(service.name)}</b>
                  <small>{tx(service.short)}</small>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    emit("service", id);
                    tidy();
                  }}
                >
                  {t("Rincian", "Details")}
                </button>
              </li>
            );
          })}
        </ul>
      );
    }
    if (card.kind === "file") {
      const found = track(card.code, today);
      if (!found) return null;
      return (
        <div key={index} className="bub__box">
          <small className="mono">{found.sample.code}</small>
          <b>{tx(found.stages[found.current]!.name)}</b>
          <small>
            {found.done ? t("Selesai", "Completed") : t(`Tahap ${found.current + 1} dari ${found.stages.length} · perkiraan selesai ${dateLabel(found.finish, lang)}`, `Stage ${found.current + 1} of ${found.stages.length} · expected by ${dateLabel(found.finish, lang)}`)}
          </small>
          <button
            type="button"
            className="btn btn--seal"
            onClick={() => {
              emit("track", found.sample.code);
              goTo("#lacak");
              tidy();
            }}
          >
            {t("Lihat semua tahapnya", "See every stage")}
          </button>
        </div>
      );
    }
    if (card.kind === "verify") {
      const result = verify(card.code, today);
      return (
        <div key={index} className="bub__box" data-status={result.status}>
          <small className="mono">{card.code}</small>
          <b>{t(...verdict[result.status]!)}</b>
          {"item" in result && (
            <small>
              {tx(issuedName[result.item.kind])} · {result.item.number}
            </small>
          )}
          <button
            type="button"
            className="btn btn--seal"
            onClick={() => {
              emit("verify", card.code);
              goTo("#verifikasi");
              tidy();
            }}
          >
            {t("Buka hasil pemeriksaan", "Open the result")}
          </button>
        </div>
      );
    }
    return card.href.startsWith("#") ? (
      <button
        key={index}
        type="button"
        className="bub__link"
        onClick={() => {
          if (card.book) emit("book", card.book);
          goTo(card.href);
          tidy();
        }}
      >
        {card.label} →
      </button>
    ) : (
      <a key={index} className="bub__link" href={card.href} target="_blank" rel="noopener noreferrer">
        {card.label} ↗
      </a>
    );
  };

  return (
    <>
      <button type="button" className="chat__fab" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="obrolan">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="M3 4.5h14v9.2H9.2L5.4 17v-3.3H3Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
        <span>{open ? t("Tutup", "Close") : t(`Tanya ${site.assistant}`, `Ask ${site.assistant}`)}</span>
      </button>
      <section id="obrolan" className="chat" data-open={open || undefined} aria-label={t(`Obrolan dengan ${site.assistant}`, `Chat with ${site.assistant}`)} inert={!open}>
        <header className="chat__head">
          <span className="chat__face">
            <Emblem size={34} tone="#f3efe6" accent="var(--brass-light)" />
          </span>
          <div>
            <b>{site.assistant}</b>
            <small>{t("Asisten kantor · menjawab otomatis", "Office assistant · automated replies")}</small>
          </div>
          {messages.length > 0 && (
            <button type="button" className="chat__clear" onClick={() => setMessages([])}>
              {t("Mulai ulang", "Restart")}
            </button>
          )}
          <button type="button" className="chat__x" onClick={() => setOpen(false)} aria-label={t("Tutup obrolan", "Close chat")}>
            ×
          </button>
        </header>
        <div className="chat__list" ref={list} aria-live="polite">
          <div className="bub bub--bot">
            <p>
              {t(
                `Halo, saya ${site.assistant}, asisten kantor. Saya bisa membantu soal dokumen yang perlu disiapkan, perkiraan pajak dan biaya, posisi berkas, dan keaslian dokumen. Untuk pendapat hukum atas kasus Anda, mohon berkonsultasi langsung dengan notaris.`,
                `Hello, I am ${site.assistant}, the office assistant. I can help with which documents to prepare, tax and cost estimates, where a file stands, and document authenticity. For a legal opinion on your case, please consult the notary directly.`,
              )}
            </p>
          </div>
          {messages.length === 0 && (
            <div className="chat__chips">
              {starters.map((text) => (
                <button key={text} type="button" className="chip" onClick={() => send(text)}>
                  {text}
                </button>
              ))}
            </div>
          )}
          {messages.map((message) => (
            <div key={message.id} className={`bub bub--${message.role}`}>
              <p>{message.text}</p>
              {message.cards?.map(renderCard)}
              {message.role === "bot" && message.id === lastId && !busy && message.chips && message.chips.length > 0 && (
                <div className="chat__chips">
                  {message.chips.map((text) => (
                    <button key={text} type="button" className="chip" onClick={() => send(text)}>
                      {text}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {busy && (
            <div className="bub bub--bot bub--wait" aria-label={t("Sedang mengetik", "Typing")}>
              <i />
              <i />
              <i />
            </div>
          )}
        </div>
        <form
          className="chat__form"
          onSubmit={(event) => {
            event.preventDefault();
            void send(draft);
          }}
        >
          <input ref={input} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={t("Tulis pertanyaan…", "Type a question…")} maxLength={600} aria-label={t("Pesan", "Message")} enterKeyHint="send" />
          <button type="submit" className="btn btn--seal" disabled={!draft.trim() || busy}>
            {t("Kirim", "Send")}
          </button>
        </form>
      </section>
    </>
  );
}
