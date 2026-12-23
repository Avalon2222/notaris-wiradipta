"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { Stage } from "./stage";
import { beat, between, chapterAt, clamp01, sceneAt, shots } from "./timeline";

export type FilmMode = "wait" | "live" | "flat";

function fade(p: number, band: number[]): number {
  const [a, b, c, d] = band as [number, number, number, number];
  if (p <= a || p >= d) return a < 0 && p <= c ? 1 : 0;
  if (p < b) return (p - a) / (b - a);
  if (p > c) return 1 - (p - c) / (d - c);
  return 1;
}

/**
 * Menghubungkan posisi scroll dengan adegan foto. Posisi dihaluskan berdasarkan waktu,
 * jadi gerak kamera terasa sama di layar 60 Hz maupun 120 Hz.
 */
export function useFilm(root: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>) {
  const [mode, setMode] = useState<FilmMode>("wait");
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const host = root.current;
    const view = canvas.current;
    if (!host || !view) return;
    let visible = true;
    let last = performance.now();
    const watcher = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      // Dipakai gaya halaman: selama adegan terlihat, kepala halaman dan tombol obrolan menyesuaikan diri.
      document.documentElement.dataset.film = visible ? "on" : "off";
      last = performance.now();
    });
    watcher.observe(host);
    const release = () => {
      watcher.disconnect();
      delete document.documentElement.dataset.film;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMode("flat");
      return release;
    }

    let alive = true;
    let stage: Stage | null = null;
    let frame = 0;
    let target = 0;
    let current = -1;
    let shownChapter = -1;
    let clock = 0;
    let slow = 0;
    let samples = 0;
    let steps = 0;
    const small = window.matchMedia("(max-width: 820px)").matches;
    const cores = navigator.hardwareConcurrency || 4;
    const lite = small || cores <= 4;
    let ratio = Math.min(window.devicePixelRatio || 1, lite ? 1.75 : 2);
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const bands = Array.from(host.querySelectorAll<HTMLElement>("[data-band]")).map((node) => ({ node, band: node.dataset.band!.split(",").map(Number), shown: -1 }));
    const card = { strike: -1, name: -1, valid: -1 };

    const measure = () => {
      const box = host.getBoundingClientRect();
      const room = box.height - window.innerHeight;
      target = room > 0 ? clamp01(-box.top / room) : 0;
    };

    const paint = (p: number) => {
      host.style.setProperty("--p", p.toFixed(4));
      for (const item of bands) {
        const value = fade(p, item.band);
        const rounded = Math.round(value * 100) / 100;
        if (rounded === item.shown) continue;
        item.shown = rounded;
        item.node.style.opacity = String(rounded);
        item.node.style.visibility = rounded > 0 ? "visible" : "hidden";
        item.node.style.setProperty("--in", String(rounded));
        if (rounded > 0.6) item.node.removeAttribute("inert");
        else item.node.setAttribute("inert", "");
      }
      // Kartu sertipikat: nama lama dicoret, nama baru dicatat, lalu disahkan.
      for (const key of ["strike", "name", "valid"] as const) {
        const value = Math.round(between(p, beat[key]) * 200) / 200;
        if (value === card[key]) continue;
        card[key] = value;
        host.style.setProperty(`--${key}`, String(value));
      }
      const index = chapterAt(p);
      if (index !== shownChapter) {
        shownChapter = index;
        setChapter(index);
      }
    };

    const draw = () => {
      if (!stage) return;
      if (stage.set(Math.max(0, current), clock, pointer)) stage.render();
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible || !stage) return;
      clock += delta;
      measure();
      const before = current;
      if (current < 0) current = target;
      else {
        current += (target - current) * (1 - Math.exp(-delta * 7));
        if (Math.abs(target - current) < 0.00004) current = target;
      }
      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-delta * 4));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-delta * 4));
      if (current !== before) paint(current);
      draw();

      // Kalau sebagian besar bingkai lambat, ketajaman diturunkan sedikit. Satu-dua bingkai tersendat
      // (misalnya saat foto baru dimuat) tidak dihitung.
      samples += 1;
      if (delta > 0.034) slow += 1;
      if (samples >= 50) {
        if (slow > 30 && steps < 4 && ratio > 1) {
          steps += 1;
          ratio = Math.max(1, ratio - 0.25);
          stage.setRatio(ratio);
          draw();
        }
        samples = 0;
        slow = 0;
      }
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const sizer = new ResizeObserver(() => {
      // Mengubah ukuran kanvas mengosongkan isinya, jadi langsung digambar ulang.
      stage?.resize();
      draw();
    });
    sizer.observe(view);
    window.addEventListener("pointermove", onPointer, { passive: true });

    (async () => {
      try {
        const style = getComputedStyle(document.documentElement);
        const first = (name: string) => style.getPropertyValue(name).split(",")[0]!.trim();
        const fonts = { display: first("--font-display"), body: first("--font-body"), mono: first("--font-mono") };
        const [module] = await Promise.all([
          import("./stage"),
          Promise.allSettled([
            document.fonts.load(`700 40px ${fonts.display}`),
            document.fonts.load(`500 40px ${fonts.display}`),
            document.fonts.load(`400 20px ${fonts.mono}`),
            document.fonts.load(`700 20px ${fonts.mono}`),
          ]),
        ]);
        if (!alive) return;
        stage = new module.Stage(view, fonts, lite);
        stage.setRatio(ratio);
        measure();
        current = target;
        const at = sceneAt(current);
        await Promise.all([stage.load(shots[at.base]!.plate), stage.load(shots[at.next]!.plate)]);
        if (!alive) return;
        paint(current);
        draw();
        setMode("live");
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } catch {
        // Tanpa WebGL, cerita tetap bisa dibaca lewat foto diam.
        if (alive) setMode("flat");
      }
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      release();
      sizer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      stage?.dispose();
    };
  }, [root, canvas]);

  /** Menggulung halaman ke posisi p di dalam adegan. */
  const seek = (p: number) => {
    const host = root.current;
    if (!host) return;
    const top = host.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + p * (host.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  return { mode, chapter, seek };
}
