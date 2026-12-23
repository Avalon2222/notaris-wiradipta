"use client";

import { useEffect, useMemo, useState } from "react";
import { groups, services } from "@/data/services";
import { officeAddress, site } from "@/data/site";
import { bookableDays, bookingCalendar, bookingMessage, bookingProblem, modes, slotsFor, whatsappLink } from "@/lib/booking";
import type { Booking as BookingData, Mode } from "@/lib/booking";
import { emit, on } from "@/lib/bus";
import { dateLabel, weekday } from "@/lib/format";
import { useLang } from "@/lib/i18n";

const dayNames: [string, string][] = [
  ["Min", "Sun"],
  ["Sen", "Mon"],
  ["Sel", "Tue"],
  ["Rab", "Wed"],
  ["Kam", "Thu"],
  ["Jum", "Fri"],
  ["Sab", "Sat"],
];

/** Janji temu: pilih keperluan, tempat, hari, dan jam, lalu kirim lewat WhatsApp. */
export function Booking() {
  const { t, tx, lang } = useLang();
  const [days, setDays] = useState<string[]>([]);
  const [form, setForm] = useState<BookingData>({ service: "konsultasi", mode: "kantor", day: "", time: "", name: "", note: "" });
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<BookingData>) => setForm((current) => ({ ...current, ...patch }));

  useEffect(() => {
    const list = bookableDays();
    setDays(list);
    const firstOpen = list.find((day) => slotsFor(day).some((slot) => slot.free)) ?? list[0]!;
    setForm((current) => ({ ...current, day: firstOpen }));
    return on("book", (service) => setForm((current) => ({ ...current, service })));
  }, []);

  const slots = useMemo(() => (form.day ? slotsFor(form.day) : []), [form.day]);
  const problem = form.day ? bookingProblem(form) : "jam";
  const message = problem ? "" : bookingMessage(form, lang);

  const saveCalendar = () => {
    const file = new Blob([bookingCalendar(form, lang)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `janji-temu-${form.day}.ics`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    emit("toast", t("Berkas kalender diunduh", "Calendar file downloaded"));
  };

  return (
    <section id="janji" className="band">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Janji temu", "Appointment")}</p>
          <h2>{t("Pilih waktu, kami siapkan berkasnya.", "Pick a time and we prepare the file.")}</h2>
          <p className="head__lede">
            {t(
              "Konsultasi pertama membahas keperluan, dokumen, dan perkiraan biaya. Tanda tangan akta selalu dilakukan tatap muka.",
              "The first consultation covers your needs, the documents and a cost estimate. Deeds are always signed in person.",
            )}
          </p>
        </header>

        <div className="book">
          <form
            className="book__form"
            onSubmit={(event) => {
              event.preventDefault();
              setTried(true);
            }}
          >
            <label className="field">
              <span>{t("Keperluan", "Matter")}</span>
              <select value={form.service} onChange={(event) => set({ service: event.target.value })}>
                <option value="konsultasi">{t("Konsultasi umum", "General consultation")}</option>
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

            <fieldset className="pick">
              <legend>{t("Tempat", "Place")}</legend>
              <div className="pick__row">
                {modes.map((mode) => (
                  <label key={mode.id}>
                    <input type="radio" name="tempat" checked={form.mode === mode.id} onChange={() => set({ mode: mode.id as Mode })} />
                    <span>{tx(mode.name)}</span>
                  </label>
                ))}
              </div>
              <p className="pick__note">{tx(modes.find((mode) => mode.id === form.mode)!.note)}</p>
            </fieldset>

            <fieldset className="pick">
              <legend>{t("Hari", "Day")}</legend>
              <div className="days">
                {days.map((day) => {
                  const open = slotsFor(day).filter((slot) => slot.free).length;
                  return (
                    <label key={day} data-full={open === 0 || undefined}>
                      <input type="radio" name="hari" checked={form.day === day} onChange={() => set({ day, time: "" })} />
                      <span>
                        <small>{t(...dayNames[weekday(day)]!)}</small>
                        <b>{Number(day.slice(8))}</b>
                        <i>{open === 0 ? t("penuh", "full") : t(`${open} jam`, `${open} slots`)}</i>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="pick">
              <legend>
                {t("Jam (WIB)", "Time (WIB)")}
                {form.day && <small> · {dateLabel(form.day, lang, "long")}</small>}
              </legend>
              <div className="slots">
                {slots.map((slot) => (
                  <label key={slot.time} data-off={!slot.free || undefined}>
                    <input type="radio" name="jam" disabled={!slot.free} checked={form.time === slot.time} onChange={() => set({ time: slot.time })} />
                    <span>{slot.time}</span>
                  </label>
                ))}
              </div>
              {tried && problem === "jam" && <p className="field__error">{t("Pilih jam yang masih tersedia.", "Pick a time that is still available.")}</p>}
            </fieldset>

            <label className="field">
              <span>{t("Nama", "Name")}</span>
              <input value={form.name} onChange={(event) => set({ name: event.target.value })} maxLength={60} autoComplete="name" placeholder={t("Nama lengkap", "Full name")} />
              {tried && problem === "nama" && <small className="field__error">{t("Nama perlu diisi.", "Please enter your name.")}</small>}
            </label>
            <label className="field">
              <span>
                {t("Catatan", "Note")}
                <i>{t("opsional", "optional")}</i>
              </span>
              <textarea value={form.note} onChange={(event) => set({ note: event.target.value })} maxLength={240} rows={2} placeholder={t("Misalnya: sertipikat masih atas nama orang tua", "For example: the certificate is still in my parents' name")} />
            </label>
          </form>

          <aside className="slip">
            <p className="slip__kicker">{t("Ringkasan janji temu", "Appointment summary")}</p>
            <dl>
              <div>
                <dt>{t("Keperluan", "Matter")}</dt>
                <dd>{form.service === "konsultasi" ? t("Konsultasi umum", "General consultation") : tx(services.find((item) => item.id === form.service)!.name)}</dd>
              </div>
              <div>
                <dt>{t("Waktu", "When")}</dt>
                <dd>{form.day && form.time ? `${dateLabel(form.day, lang, "long")}, ${form.time} WIB` : t("Belum dipilih", "Not chosen yet")}</dd>
              </div>
              <div>
                <dt>{t("Tempat", "Where")}</dt>
                <dd>{form.mode === "kantor" ? officeAddress : tx(modes.find((mode) => mode.id === form.mode)!.name)}</dd>
              </div>
            </dl>
            {problem ? (
              <button type="button" className="btn btn--seal" onClick={() => setTried(true)}>
                {t("Kirim lewat WhatsApp", "Send via WhatsApp")}
              </button>
            ) : (
              <a className="btn btn--seal" href={whatsappLink(message)} target="_blank" rel="noopener noreferrer">
                {t("Kirim lewat WhatsApp", "Send via WhatsApp")}
              </a>
            )}
            <button type="button" className="btn btn--line" disabled={Boolean(problem)} onClick={saveCalendar}>
              {t("Simpan ke kalender", "Add to calendar")}
            </button>
            <p className="slip__note">
              {site.official
                ? t("Kantor akan mengonfirmasi lewat WhatsApp.", "The office will confirm by WhatsApp.")
                : t("Ini proyek konsep: pesan dibuat di WhatsApp Anda tanpa nomor tujuan, dan ketersediaan jam hanyalah simulasi.", "This is a concept project: the message opens in your WhatsApp with no recipient, and slot availability is simulated.")}
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
