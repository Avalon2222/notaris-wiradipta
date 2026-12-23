import type * as THREE from "three";
import { DEED, deedRows, signSlots, signature } from "./ink.ts";
import { dice, maskTexture } from "./kit.ts";
import type { Fonts } from "./kit.ts";

type Ctx = CanvasRenderingContext2D;

const spaced = (text: string, gap = "\u200a") => text.split("").join(gap);

/**
 * Isi akta sebagai topeng tinta. Kanal hijau berisi kop yang sudah tercetak, kanal merah berisi
 * ketikan yang nanti dimunculkan baris demi baris di atas kertas pada foto.
 */
export function deedTexture(fonts: Fonts, scale: number): THREE.CanvasTexture {
  return maskTexture(Math.round(DEED.w * scale), Math.round(DEED.h * scale), (ctx) => {
    ctx.scale(scale, scale);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, DEED.w, DEED.h);
    ctx.globalCompositeOperation = "lighter";
    // Kop: cetakan tetap.
    ctx.fillStyle = "#00ff00";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const middle = DEED.left + DEED.span / 2;
    ctx.font = `600 25px ${fonts.display}`;
    ctx.fillText(spaced("PEJABAT PEMBUAT AKTA TANAH (PPAT)"), middle, 112);
    ctx.font = `700 46px ${fonts.display}`;
    ctx.fillText("ANINDITA WIRADIPTA, S.H., M.Kn.", middle, 168);
    ctx.font = `500 22px ${fonts.display}`;
    ctx.fillText("Daerah kerja Kota Administrasi Jakarta Selatan", middle, 206);
    ctx.fillText("SK Kepala BPN RI Nomor 147/KEP-17.3/IV/2014 tanggal 21 April 2014", middle, 236);
    ctx.fillText("Jl. Senandika No. 27, Kebayoran Baru, Jakarta Selatan 12160  ·  Telp. 021-5550-0127", middle, 266);
    ctx.fillRect(DEED.left - 30, 288, DEED.span + 60, 4);
    ctx.fillRect(DEED.left - 30, 297, DEED.span + 60, 1.5);
    ctx.fillRect(DEED.left - 30, 318, 1.5, DEED.h - 400);
    // Ketikan.
    ctx.fillStyle = "#ff0000";
    ctx.strokeStyle = "#ff0000";
    ctx.lineWidth = 1.1;
    ctx.lineJoin = "round";
    ctx.textBaseline = "middle";
    const type = (text: string, x: number, y: number) => {
      ctx.fillText(text, x, y);
      ctx.strokeText(text, x, y);
    };
    deedRows.forEach((row, index) => {
      if (!row.text) return;
      const y = DEED.top + (index + 0.5) * DEED.pitch;
      ctx.font = `${row.bold ? 700 : 400} ${row.bold ? DEED.type + 5 : DEED.type}px ${fonts.mono}`;
      if (row.align === "center") {
        ctx.textAlign = "center";
        type(row.bold ? spaced(row.text, " ") : row.text, DEED.left + DEED.span / 2, y);
      } else if (row.align === "pair") {
        ctx.textAlign = "center";
        ctx.font = `400 ${DEED.type - 5}px ${fonts.mono}`;
        const [left, right] = row.text.split("|") as [string, string];
        type(left, signSlots[0]!.x + signSlots[0]!.w / 2, y);
        type(right, signSlots[1]!.x + signSlots[1]!.w / 2, y);
      } else {
        ctx.textAlign = "left";
        type(row.text, DEED.left, y);
      }
    });
  });
}

/**
 * Empat tanda tangan berjajar. Kanal merah menyimpan tebal tinta, kanal hijau menyimpan
 * urutan goresan (0 di awal, 1 di akhir), sehingga goresan bisa dimunculkan seperti sedang ditulis.
 */
export function signTexture(): THREE.CanvasTexture {
  const cell = { w: 640, h: 192 };
  return maskTexture(cell.w * 4, cell.h, (ctx) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, cell.w * 4, cell.h);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let slot = 0; slot < 4; slot += 1) {
      const { points, at, total } = signature(slot);
      for (let index = 1; index < points.length; index += 1) {
        const a = points[index - 1]!;
        const b = points[index]!;
        if (b.air) continue;
        const order = at[index]! / total;
        ctx.strokeStyle = `rgb(255, ${Math.round(order * 255)}, 0)`;
        ctx.lineWidth = 4.6 + Math.sin(index * 0.21 + slot) * 1.7;
        ctx.beginPath();
        ctx.moveTo(slot * cell.w + a.x * cell.w, a.y * cell.h);
        ctx.lineTo(slot * cell.w + b.x * cell.w, b.y * cell.h);
        ctx.stroke();
      }
    }
  });
}

function arcText(ctx: Ctx, text: string, cx: number, cy: number, radius: number, centre: number, spacing: number, flip = false): void {
  const letters = text.split("");
  const total = (letters.length - 1) * spacing;
  letters.forEach((letter, index) => {
    const angle = centre + (index * spacing - total / 2) * (flip ? -1 : 1);
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle + (flip ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(letter, 0, 0);
    ctx.restore();
  });
}

/** Teraan cap bundar. Tintanya dibuat tidak rata seperti cap karet sungguhan. */
export function stampTexture(fonts: Fonts, top: string, bottom: string, centre: string, seed = 3): THREE.CanvasTexture {
  return maskTexture(512, 512, (ctx) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#ff0000";
    ctx.fillStyle = "#ff0000";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(256, 256, 238, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 224, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 256, 146, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 34px ${fonts.display}`;
    arcText(ctx, top, 256, 256, 186, -Math.PI / 2, 0.118);
    ctx.font = `700 30px ${fonts.display}`;
    arcText(ctx, bottom, 256, 256, 187, Math.PI / 2, 0.118, true);
    for (const angle of [Math.PI * 0.985, Math.PI * 0.015]) {
      ctx.beginPath();
      ctx.arc(256 + Math.cos(angle) * 186, 256 + Math.sin(angle) * 186, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lambang tengah: monogram di dalam bingkai segi delapan.
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
      const x = 256 + Math.cos(angle) * 112;
      const y = 256 + Math.sin(angle) * 112;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.font = `600 112px ${fonts.display}`;
    ctx.fillText(centre, 256, 262);
    // Bagian yang kurang tinta.
    const random = dice(seed);
    ctx.fillStyle = "#000";
    for (let index = 0; index < 1500; index += 1) {
      ctx.globalAlpha = 0.25 + random() * 0.6;
      const size = 1 + random() * 3.2;
      ctx.fillRect(random() * 512, random() * 512, size, size);
    }
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.ellipse(380, 150, 120, 70, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}
