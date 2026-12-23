"use client";

import { useEffect, useMemo, useState } from "react";
import { copyText, emit, goTo, on } from "@/lib/bus";
import { estimate, fromQuery, kindName, payerName, regions, toQuery } from "@/lib/cost";
import type { CostInput, CostKind, LineKind, RegionId } from "@/lib/cost";
import { num, rupiah, rupiahShort } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

const kinds: CostKind[] = ["jualbeli", "hibah", "waris", "kredit", "pt"];
const serviceFor: Record<CostKind, string> = { jualbeli: "ajb", hibah: "hibah", waris: "waris", kredit: "apht", pt: "pt" };
const valueLabel: Record<CostKind, [string, string]> = {
  jualbeli: ["Harga jual beli", "Sale price"],
  hibah: ["Nilai pasar tanah & bangunan", "Market value of the property"],
  waris: ["Nilai pasar tanah & bangunan", "Market value of the property"],
  kredit: ["Nilai hak tanggungan", "Mortgage value"],
  pt: ["Modal dasar", "Authorised capital"],
};
const lineKind: Record<LineKind, [string, string]> = { pajak: ["Pajak", "Tax"], pnbp: ["PNBP", "State fee"], jasa: ["Jasa", "Service fee"] };
const presets = [500_000_000, 1_000_000_000, 2_450_000_000, 5_000_000_000];

type Form = {
  kind: CostKind;
  value: Record<CostKind, number>;
  region: RegionId;
  npoptkp: number;
  first: boolean;
  family: boolean;
  njop: number;
  landArea: number;
  landValue: number;
  loan: number;
};

const start: Form = {
  kind: "jualbeli",
  value: { jualbeli: 2_450_000_000, hibah: 1_200_000_000, waris: 1_800_000_000, kredit: 1_500_000_000, pt: 500_000_000 },
  region: "dkj",
  npoptkp: 0,
  first: true,
  family: false,
  njop: 0,
  landArea: 180,
  landValue: 9_500_000,
  loan: 0,
};

const some = (value: number) => (value > 0 ? value : undefined);

function toInput(form: Form): CostInput {
  const price = form.value[form.kind];
  const land = { landArea: some(form.landArea), landValue: some(form.landValue) };
  const place = { region: form.region, npoptkp: some(form.npoptkp) };
  if (form.kind === "jualbeli") return { kind: "jualbeli", price, njop: some(form.njop), ...place, first: form.first, ...land, loan: some(form.loan) };
  if (form.kind === "hibah") return { kind: "hibah", price, ...place, first: form.first, family: form.family, ...land };
  if (form.kind === "waris") return { kind: "waris", price, ...place, ...land };
  if (form.kind === "kredit") return { kind: "kredit", loan: price };
  return { kind: "pt", capital: price };
}

function fromInput(input: CostInput, base: Form): Form {
  const next: Form = { ...base, kind: input.kind, value: { ...base.value } };
  if (input.kind === "kredit") next.value.kredit = input.loan;
  else if (input.kind === "pt") next.value.pt = input.capital;
  else {
    next.value[input.kind] = input.price;
    next.region = input.region;
    next.npoptkp = input.npoptkp ?? 0;
    // Luas dan nilai tanah hanya dipakai kalau memang disebut; kalau tidak, baris PNBP menunggu isian.
    next.landArea = input.landArea ?? 0;
    next.landValue = input.landValue ?? 0;
    if (input.kind !== "waris") next.first = input.first !== false;
    if (input.kind === "hibah") next.family = Boolean(input.family);
    if (input.kind === "jualbeli") {
      next.njop = input.njop ?? 0;
      next.loan = input.loan ?? 0;
    }
  }
  return next;
}

function Money({ label, value, onChange, lang, hint, optional }: { label: string; value: number; onChange(value: number): void; lang: Lang; hint?: string; optional?: boolean }) {
  return (
    <label className="field field--money">
      <span>
        {label}
        {optional && <i>{lang === "en" ? "optional" : "opsional"}</i>}
      </span>
      <span className="money">
        <b aria-hidden="true">Rp</b>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value ? num(value, lang) : ""}
          placeholder="0"
          onChange={(event) => onChange(Number(event.target.value.replace(/\D/g, "").slice(0, 15)))}
        />
      </span>
      <small>{value >= 1_000_000 ? rupiahShort(value, lang) : (hint ?? "\u00a0")}</small>
    </label>
  );
}

/** Simulasi pajak dan biaya resmi, dengan rumus dan dasar hukum di tiap baris. */
export function Cost() {
  const { t, tx, lang } = useLang();
  const [form, setForm] = useState<Form>(start);
  const set = (patch: Partial<Form>) => setForm((current) => ({ ...current, ...patch }));

  useEffect(() => {
    const shared = fromQuery(new URLSearchParams(window.location.search));
    if (shared) setForm((current) => fromInput(shared, current));
    const offCost = on("cost", (input) => setForm((current) => fromInput(input, current)));
    const offCalc = on("calc", (kind) => setForm((current) => ({ ...current, kind })));
    return () => {
      offCost();
      offCalc();
    };
  }, []);

  const input = useMemo(() => toInput(form), [form]);
  const result = useMemo(() => estimate(input), [input]);
  const land = form.kind === "jualbeli" || form.kind === "hibah" || form.kind === "waris";
  const value = form.value[form.kind];

  const share = async () => {
    const url = new URL(window.location.href);
    url.search = toQuery(input);
    if (lang === "en") url.searchParams.set("lang", "en");
    url.hash = "biaya";
    emit("toast", (await copyText(url.toString())) ? t("Tautan hitungan disalin", "Estimate link copied") : t("Tautan tidak bisa disalin di peramban ini", "This browser blocked copying"));
  };

  return (
    <section id="biaya" className="band">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Simulasi biaya & pajak", "Cost & tax estimate")}</p>
          <h2>{t("Tahu angkanya sebelum datang.", "Know the numbers before you come.")}</h2>
          <p className="head__lede">
            {t(
              "Pajak dan biaya negara dihitung dengan rumus resminya, lengkap dengan siapa yang membayar. Uang jasa ditampilkan sebagai batas atas menurut peraturan.",
              "Taxes and state fees are calculated with their official formulas, showing who pays what. The service fee is shown as the legal ceiling.",
            )}
          </p>
        </header>

        <div className="cost">
          <form className="cost__form" onSubmit={(event) => event.preventDefault()}>
            <div className="tabs tabs--tight" role="group" aria-label={t("Jenis transaksi", "Transaction type")}>
              {kinds.map((kind) => (
                <button key={kind} type="button" aria-pressed={form.kind === kind} onClick={() => set({ kind })}>
                  {tx(kindName[kind])}
                </button>
              ))}
            </div>

            <Money label={t(...valueLabel[form.kind])} value={value} lang={lang} onChange={(next) => set({ value: { ...form.value, [form.kind]: next } })} />
            <div className="cost__presets">
              {presets.map((amount) => (
                <button key={amount} type="button" className="chip" aria-pressed={value === amount} onClick={() => set({ value: { ...form.value, [form.kind]: amount } })}>
                  {rupiahShort(amount, lang)}
                </button>
              ))}
            </div>

            {land && (
              <>
                <fieldset className="pick">
                  <legend>{t("Lokasi tanah", "Location of the land")}</legend>
                  <div className="pick__row">
                    {(["dkj", "nasional", "lain"] as const).map((region) => (
                      <label key={region}>
                        <input type="radio" name="wilayah" checked={form.region === region} onChange={() => set({ region })} />
                        <span>{region === "lain" ? t("Isi sendiri", "Enter my own") : region === "dkj" ? "Jakarta" : t("Luar Jakarta", "Outside Jakarta")}</span>
                      </label>
                    ))}
                  </div>
                  <p className="pick__note">
                    {form.region === "lain"
                      ? t("Tiap daerah menetapkan sendiri nilai yang tidak kena BPHTB. Isi angka dari peraturan daerah setempat.", "Each region sets its own BPHTB tax-free value. Enter the figure from the local regulation.")
                      : form.region === "dkj"
                        ? t(`Nilai tidak kena BPHTB di Jakarta: ${rupiahShort(regions.dkj.npoptkp, lang)}, waris ${rupiahShort(regions.dkj.inherit, lang)}.`, `BPHTB tax-free value in Jakarta: ${rupiahShort(regions.dkj.npoptkp, lang)}, inheritance ${rupiahShort(regions.dkj.inherit, lang)}.`)
                        : t(`Memakai batas paling rendah nasional: ${rupiahShort(regions.nasional.npoptkp, lang)}, waris ${rupiahShort(regions.nasional.inherit, lang)}. Banyak daerah menetapkan lebih tinggi.`, `Uses the national minimum: ${rupiahShort(regions.nasional.npoptkp, lang)}, inheritance ${rupiahShort(regions.nasional.inherit, lang)}. Many regions set it higher.`)}
                  </p>
                </fieldset>
                {form.region === "lain" && <Money label={t("Nilai tidak kena BPHTB di daerah Anda", "BPHTB tax-free value in your region")} value={form.npoptkp} lang={lang} onChange={(npoptkp) => set({ npoptkp })} />}

                {form.kind !== "waris" && (
                  <label className="switch">
                    <input type="checkbox" checked={form.first} onChange={(event) => set({ first: event.target.checked })} />
                    <span className="switch__dot" aria-hidden="true" />
                    <span>
                      {t("Perolehan pertama tahun ini di daerah tersebut", "First acquisition in that region this year")}
                      <small>{t("Pengurang BPHTB hanya berlaku sekali per orang per tahun.", "The BPHTB deduction applies once per person per year.")}</small>
                    </span>
                  </label>
                )}
                {form.kind === "hibah" && (
                  <label className="switch">
                    <input type="checkbox" checked={form.family} onChange={(event) => set({ family: event.target.checked })} />
                    <span className="switch__dot" aria-hidden="true" />
                    <span>
                      {t("Hibah antara orang tua dan anak kandung", "A gift between parent and child")}
                      <small>{t("PPh dikecualikan dengan surat keterangan bebas.", "Income tax is exempt with an exemption letter.")}</small>
                    </span>
                  </label>
                )}

                <details className="more" open>
                  <summary>{t("Rincian tanah untuk biaya balik nama", "Land details for the transfer fee")}</summary>
                  <div className="more__grid">
                    <label className="field">
                      <span>{t("Luas tanah (m²)", "Land area (m²)")}</span>
                      <input type="number" inputMode="numeric" min={0} max={1_000_000} value={form.landArea || ""} placeholder="0" onChange={(event) => set({ landArea: Math.max(0, Math.min(1_000_000, Number(event.target.value) || 0)) })} />
                    </label>
                    <Money label={t("Nilai tanah per m²", "Land value per m²")} value={form.landValue} lang={lang} hint={t("Dari zona nilai tanah", "From the land value zone")} onChange={(landValue) => set({ landValue })} />
                    {form.kind === "jualbeli" && (
                      <>
                        <Money label="NJOP" optional value={form.njop} lang={lang} hint={t("Dipakai bila lebih tinggi dari harga", "Used when higher than the price")} onChange={(njop) => set({ njop })} />
                        <Money label={t("Nilai KPR", "Mortgage amount")} optional value={form.loan} lang={lang} hint={t("Menambah biaya hak tanggungan", "Adds the mortgage registration fee")} onChange={(loan) => set({ loan })} />
                      </>
                    )}
                  </div>
                </details>
              </>
            )}
          </form>

          <div className="bill" aria-live="polite">
            <header className="bill__head">
              <p>{t("Perkiraan", "Estimate")}</p>
              <h3>
                {tx(kindName[form.kind])} · {rupiahShort(value, lang)}
              </h3>
            </header>

            <div className="bill__sums">
              {result.byPayer.map((item) => (
                <div key={item.payer}>
                  <span>{tx(payerName[item.payer])}</span>
                  <b>{rupiah(item.total, lang)}</b>
                  <small>{t("pajak dan biaya negara", "taxes and state fees")}</small>
                </div>
              ))}
            </div>

            <ul className="bill__lines">
              {result.lines.map((line) => (
                <li key={`${line.payer}-${line.id}`} data-kind={line.kind}>
                  <div className="bill__what">
                    <b>{tx(line.label)}</b>
                    <span>{tx(line.how)}</span>
                    <small>
                      <i data-kind={line.kind}>{t(...lineKind[line.kind])}</i>
                      {tx(payerName[line.payer])} · {line.basis}
                    </small>
                  </div>
                  <p className="bill__amount">
                    {line.amount === null ? (
                      <span>{line.kind === "jasa" ? t("disepakati", "to be agreed") : t("isi rincian", "add details")}</span>
                    ) : (
                      <>
                        {line.cap && <span>{t("paling banyak", "at most")}</span>}
                        <b>{rupiah(line.amount, lang)}</b>
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ul>

            <p className="bill__note">
              {t(
                "Angka di atas perkiraan dan bukan tagihan. Besaran pasti ditetapkan setelah dokumen diperiksa dan pajak divalidasi. Uang jasa tidak dijumlahkan karena disepakati saat konsultasi.",
                "These figures are estimates, not an invoice. Final amounts are set once documents are reviewed and taxes validated. The service fee is not added up because it is agreed at consultation.",
              )}
            </p>
            <footer className="bill__acts">
              <button
                type="button"
                className="btn btn--seal"
                onClick={() => {
                  emit("docs", { service: serviceFor[form.kind] });
                  goTo("#dokumen");
                }}
              >
                {t("Dokumen untuk transaksi ini", "Documents for this")}
              </button>
              <button type="button" className="btn btn--line" onClick={share}>
                {t("Salin tautan hitungan", "Copy estimate link")}
              </button>
            </footer>
          </div>
        </div>
      </div>
    </section>
  );
}
