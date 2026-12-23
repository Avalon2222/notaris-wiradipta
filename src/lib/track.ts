import { flows, samples } from "../data/files.ts";
import type { FileSample, Stage } from "../data/files.ts";
import { addWorkdays } from "./format.ts";

export type StageState = "selesai" | "berjalan" | "menunggu";
export type TrackedStage = Stage & { state: StageState; start: string; end: string };
export type Tracked = {
  sample: FileSample;
  stages: TrackedStage[];
  /** Indeks tahap yang sedang berjalan; sama dengan tahap terakhir kalau sudah selesai. */
  current: number;
  done: boolean;
  received: string;
  /** Perkiraan selesai, atau tanggal selesai kalau sudah selesai. */
  finish: string;
  /** 0 sampai 1. */
  progress: number;
};

export const CODE = /\bNW[-\s]?(\d{4})[-\s]?(\d{4})\b/i;

/** Merapikan kode yang diketik bebas menjadi bentuk NW-2612-0147. */
export function normalizeCode(text: string): string | null {
  const match = text.toUpperCase().match(CODE);
  return match ? `NW-${match[1]}-${match[2]}` : null;
}

/** Menghitung posisi berkas hari ini dari umur berkas dan lama tiap tahap. */
export function track(code: string, today: string): Tracked | null {
  const clean = normalizeCode(code);
  const sample = samples.find((item) => item.code === clean);
  if (!sample) return null;
  const flow = flows[sample.flow]!;
  const received = addWorkdays(today, -sample.age);
  let cursor = received;
  let spent = 0;
  let current = flow.length - 1;
  let found = false;
  const stages: TrackedStage[] = flow.map((stage, index) => {
    const start = cursor;
    const end = addWorkdays(start, stage.days);
    const last = index === flow.length - 1;
    let state: StageState;
    if (found) state = "menunggu";
    else if (!last && spent + stage.days <= sample.age) state = "selesai";
    else if (last && spent <= sample.age) state = "selesai";
    else {
      state = "berjalan";
      current = index;
      found = true;
    }
    spent += stage.days;
    cursor = end;
    return { ...stage, state, start, end };
  });
  const total = flow.reduce((sum, stage) => sum + stage.days, 0);
  const done = !found;
  return {
    sample,
    stages,
    current,
    done,
    received,
    finish: addWorkdays(received, total),
    progress: done ? 1 : Math.min(0.97, sample.age / total),
  };
}

export const sampleCodes = (): string[] => samples.map((sample) => sample.code);
