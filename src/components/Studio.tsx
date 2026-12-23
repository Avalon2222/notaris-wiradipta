"use client";

import { useEffect, useRef } from "react";

/** Alat bantu untuk melihat adegan pada posisi scroll tertentu. Hanya tersedia saat pengembangan. */
export function Studio() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    let stage: import("@/film/stage").Stage | null = null;
    (async () => {
      const style = getComputedStyle(document.documentElement);
      const first = (name: string) => style.getPropertyValue(name).split(",")[0]!.trim();
      const fonts = { display: first("--font-display"), body: first("--font-body"), mono: first("--font-mono") };
      await Promise.allSettled([
        document.fonts.load(`700 40px ${fonts.display}`),
        document.fonts.load(`500 40px ${fonts.display}`),
        document.fonts.load(`600 20px ${fonts.display}`),
        document.fonts.load(`400 20px ${fonts.mono}`),
        document.fonts.load(`700 20px ${fonts.mono}`),
      ]);
      const [{ Stage }, { plates }] = await Promise.all([import("@/film/stage"), import("@/film/timeline")]);
      if (!alive || !canvas.current) return;
      const lite = new URLSearchParams(window.location.search).has("lite");
      stage = new Stage(canvas.current, fonts, lite);
      await Promise.all((Object.keys(plates) as (keyof typeof plates)[]).map((id) => stage!.load(id)));
      const api = {
        seek(p: number, time = 3, x = 0, y = 0) {
          stage!.resize();
          const ready = stage!.set(p, time, { x, y });
          stage!.render();
          return ready;
        },
      };
      (window as unknown as { film: typeof api }).film = api;
      api.seek(0);
      document.body.dataset.ready = "1";
    })();
    return () => {
      alive = false;
      stage?.dispose();
    };
  }, []);
  return <canvas ref={canvas} style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", display: "block" }} />;
}
