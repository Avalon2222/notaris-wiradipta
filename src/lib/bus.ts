import type { Answers } from "./checklist";
import type { CostInput, CostKind } from "./cost";

/** Pesan kecil antar bagian halaman, misalnya asisten meminta kalkulator memuat sebuah hitungan. */
type Events = {
  /** Membuka rincian sebuah layanan. */
  service: string;
  docs: { service: string; answers?: Answers };
  cost: CostInput;
  /** Membuka kalkulator pada jenis transaksi tertentu tanpa mengubah angkanya. */
  calc: CostKind;
  track: string;
  verify: string;
  /** Mengisi layanan pada formulir janji temu. */
  book: string;
  toast: string;
  chat: string;
};

const target = typeof window === "undefined" ? null : new EventTarget();

export function emit<K extends keyof Events>(name: K, detail: Events[K]): void {
  target?.dispatchEvent(new CustomEvent(name, { detail }));
}

export function on<K extends keyof Events>(name: K, handler: (detail: Events[K]) => void): () => void {
  if (!target) return () => {};
  const listener = (event: Event) => handler((event as CustomEvent<Events[K]>).detail);
  target.addEventListener(name, listener);
  return () => target.removeEventListener(name, listener);
}

/** Menggulung ke sebuah bagian halaman, dengan memperhitungkan kepala halaman yang menempel. */
export function goTo(hash: string): void {
  const node = document.querySelector(hash);
  if (!node) return;
  const top = node.getBoundingClientRect().top + window.scrollY - (hash === "#akta" ? 0 : 72);
  window.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/** Menyalin teks ke papan klip; mengembalikan false kalau peramban menolak. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
