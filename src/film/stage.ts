import * as THREE from "three";
import { DEED, STAMP, signSlots } from "./ink";
import type { Fonts } from "./kit";
import { deedTexture, signTexture, stampTexture } from "./textures";
import { clamp01, inkAt, paperQuad, plates, quadToUnit, sceneAt, shots, viewAt } from "./timeline";
import type { PlateId } from "./timeline";

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Dua foto ditumpuk dan disapu bergantian. Tiap foto digeser sedikit menurut peta kedalamannya,
 * sehingga terasa berdimensi saat kamera mendekat. Di atas foto kertas, tinta akta dikalikan ke
 * warna foto, jadi bayangan dan serat kertas aslinya tetap terlihat.
 */
const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform sampler2D tA;
uniform sampler2D tB;
uniform sampler2D dA;
uniform sampler2D dB;
uniform vec4 uViewA;
uniform vec4 uViewB;
uniform vec3 uMoveA;
uniform vec3 uMoveB;
uniform vec3 uShadeA;
uniform vec3 uShadeB;
uniform vec3 uLightA;
uniform vec3 uLightB;
uniform vec3 uFlagA;
uniform vec3 uFlagB;
uniform float uMix;
uniform float uTime;
uniform float uDim;

uniform mat3 uPaper;
uniform sampler2D tDeed;
uniform sampler2D tSign;
uniform sampler2D tSeal;
uniform float uLine;
uniform vec4 uRows;
uniform vec4 uSignRect[4];
uniform vec4 uSig;
uniform vec4 uSealRect;
uniform float uSeal;
uniform float uPress;

const vec3 INK = vec3(0.13, 0.14, 0.2);
const vec3 PRINT = vec3(0.2, 0.19, 0.2);
const vec3 SIGN = vec3(0.07, 0.1, 0.3);
const vec3 SEAL = vec3(0.62, 0.1, 0.13);

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 inked(vec3 c, vec2 q) {
  vec3 h = uPaper * vec3(q.x, 1.0 - q.y, 1.0);
  vec2 puv = h.xy / h.z;
  if (puv.x < 0.0 || puv.x > 1.0 || puv.y < 0.0 || puv.y > 1.0) return c;
  // Tinta hanya menempel di kertas yang terang, tidak di pena dan botol tinta yang menindihnya.
  float paper = smoothstep(0.42, 0.62, luma(c));
  vec2 tuv = vec2(puv.x, 1.0 - puv.y);
  vec4 lay = texture2D(tDeed, tuv);
  float rowAt = floor((puv.y - uRows.x) / uRows.y);
  float rowNow = floor(uLine);
  float head = uRows.z + fract(uLine) * uRows.w;
  float typed = rowAt < rowNow ? 1.0 : (rowAt > rowNow ? 0.0 : 1.0 - smoothstep(-0.003, 0.003, puv.x - head));
  vec3 tone = c;
  tone = mix(tone, tone * PRINT, lay.g * paper * 0.94);
  tone = mix(tone, tone * INK, lay.r * typed * paper * 0.96);
  for (int i = 0; i < 4; i++) {
    vec2 suv = (puv - uSignRect[i].xy) / uSignRect[i].zw;
    float inside = step(0.0, suv.x) * step(suv.x, 1.0) * step(0.0, suv.y) * step(suv.y, 1.0);
    vec4 s = texture2D(tSign, vec2((float(i) + clamp(suv.x, 0.002, 0.998)) * 0.25, 1.0 - clamp(suv.y, 0.0, 1.0)));
    float order = s.g / max(s.r, 0.004);
    float limit = uSig[i] * 1.012;
    float on = s.r * (1.0 - smoothstep(limit - 0.006, limit, order)) * inside;
    tone = mix(tone, tone * SIGN, on * paper);
  }
  vec2 zuv = (puv - uSealRect.xy) / uSealRect.zw;
  // Bayangan cap yang turun mendekati kertas.
  float reach = length(zuv - 0.5);
  tone *= 1.0 - 0.5 * uPress * (1.0 - smoothstep(0.3, 0.5 + 0.5 * (1.0 - uPress), reach));
  float within = step(0.0, zuv.x) * step(zuv.x, 1.0) * step(0.0, zuv.y) * step(zuv.y, 1.0);
  float mark = texture2D(tSeal, vec2(clamp(zuv.x, 0.0, 1.0), 1.0 - clamp(zuv.y, 0.0, 1.0))).r * uSeal * within;
  tone = mix(tone, tone * SEAL + SEAL * 0.16, mark * paper * 0.9);
  return tone;
}

vec3 plate(sampler2D photo, sampler2D depth, vec4 view, vec3 move, vec3 shade, vec3 light, vec3 flag, vec2 uv) {
  vec2 q = view.xy + (uv - 0.5) * view.zw;
  if (flag.y > 0.5) {
    float d = texture2D(depth, clamp(q, 0.0, 1.0)).r - 0.5;
    q += d * move.xy;
    q = view.xy + (q - view.xy) * (1.0 - d * move.z);
  }
  // Di luar tepi foto kertas, alas mejanya diteruskan: mula-mula dicerminkan, lalu diisi dari bagian alas
  // yang kosong di sisi kanan foto, supaya kamera boleh sedikit keluar bingkai di layar ponsel.
  vec2 inside = clamp(q, 0.003, 0.997);
  float out_ = length(q - inside);
  vec3 c = texture2D(photo, inside).rgb;
  if (out_ > 0.0) {
    vec3 near = texture2D(photo, clamp(2.0 * inside - q, 0.003, 0.997)).rgb;
    vec2 far = vec2(0.67 + 0.3 * (1.0 - abs(1.0 - mod(q.x * 3.0, 2.0))), clamp(1.0 - abs(1.0 - mod(q.y, 2.0)), 0.01, 0.99));
    c = mix(near, texture2D(photo, far).rgb, smoothstep(0.004, 0.05, out_));
  }
  if (flag.x > 0.5) c = inked(c, q);
  float l = luma(c);
  c = mix(vec3(l), c, flag.z);
  c *= mix(shade, light, smoothstep(0.05, 0.75, l));
  return c;
}

float grain(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec3 a = plate(tA, dA, uViewA, uMoveA, uShadeA, uLightA, uFlagA, vUv);
  vec3 color = a;
  if (uMix > 0.0) {
    vec3 b = plate(tB, dB, uViewB, uMoveB, uShadeB, uLightB, uFlagB, vUv);
    float edge = vUv.x * 0.8 + (1.0 - vUv.y) * 0.2;
    float w = 1.0 - smoothstep(uMix * 1.3 - 0.3, uMix * 1.3, edge);
    color = mix(a, b, w);
    color += vec3(0.86, 0.69, 0.4) * w * (1.0 - w) * 0.2;
  }
  vec2 centre = vUv - 0.5;
  color *= 1.0 - 0.42 * smoothstep(0.32, 0.95, length(centre * vec2(1.05, 1.25)));
  color *= 1.0 - uDim;
  color += (grain(vUv * 911.0 + fract(uTime) * 37.0) - 0.5) * 0.028;
  gl_FragColor = vec4(color, 1.0);
}
`;

type Loaded = { photo: THREE.Texture; depth: THREE.Texture | null };

/** Panggung adegan scroll: foto asli, peta kedalaman, dan tinta akta, digambar di satu kanvas. */
export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: THREE.ShaderMaterial;
  private loader = new THREE.ImageBitmapLoader();
  private loaded = new Map<PlateId, Loaded>();
  private pending = new Map<PlateId, Promise<void>>();
  private blank: THREE.DataTexture;
  private masks: THREE.Texture[];
  private aspect = 1.6;
  private tall = 0;
  private dead = false;

  constructor(
    private canvas: HTMLCanvasElement,
    fonts: Fonts,
    private lite = false,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.loader.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
    this.blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    this.blank.needsUpdate = true;
    const deed = deedTexture(fonts, lite ? 0.75 : 1);
    const sign = signTexture();
    const seal = stampTexture(fonts, "PEJABAT PEMBUAT AKTA TANAH", "JAKARTA SELATAN", "AW");
    this.masks = [deed, sign, seal];
    const rect = (x: number, y: number, w: number, h: number) => new THREE.Vector4(x / DEED.w, y / DEED.h, w / DEED.w, h / DEED.h);
    const matrix = quadToUnit(paperQuad);
    const paper = new THREE.Matrix3();
    paper.set(matrix[0]!, matrix[1]!, matrix[2]!, matrix[3]!, matrix[4]!, matrix[5]!, matrix[6]!, matrix[7]!, matrix[8]!);
    const three = () => ({ value: new THREE.Vector3() });
    this.material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tA: { value: this.blank },
        tB: { value: this.blank },
        dA: { value: this.blank },
        dB: { value: this.blank },
        uViewA: { value: new THREE.Vector4(0.5, 0.5, 1, 1) },
        uViewB: { value: new THREE.Vector4(0.5, 0.5, 1, 1) },
        uMoveA: three(),
        uMoveB: three(),
        uShadeA: three(),
        uShadeB: three(),
        uLightA: three(),
        uLightB: three(),
        uFlagA: three(),
        uFlagB: three(),
        uMix: { value: 0 },
        uTime: { value: 0 },
        uDim: { value: 0 },
        uPaper: { value: paper },
        tDeed: { value: deed },
        tSign: { value: sign },
        tSeal: { value: seal },
        uLine: { value: 0 },
        uRows: { value: new THREE.Vector4(DEED.top / DEED.h, DEED.pitch / DEED.h, (DEED.left - 14) / DEED.w, (DEED.span + 28) / DEED.w) },
        uSignRect: { value: signSlots.map((slot) => rect(slot.x, slot.y, slot.w, slot.h)) },
        uSig: { value: new THREE.Vector4() },
        uSealRect: { value: rect(STAMP.x - STAMP.r, STAMP.y - STAMP.r, STAMP.r * 2, STAMP.r * 2) },
        uSeal: { value: 0 },
        uPress: { value: 0 },
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
    this.resize();
  }

  /** Memuat satu foto beserta peta kedalamannya. Aman dipanggil berkali-kali. */
  load(id: PlateId): Promise<void> {
    const known = this.pending.get(id);
    if (known) return known;
    const suffix = this.lite ? "-sm" : "";
    // Foto dibuka di luar alur utama dan diunggah ke kartu grafis saat itu juga, supaya scroll tidak tersendat.
    const fetchTexture = async (url: string, mipmaps: boolean) => {
      const bitmap = await this.loader.loadAsync(url);
      const texture = new THREE.Texture(bitmap as unknown as HTMLImageElement);
      texture.flipY = false;
      texture.colorSpace = THREE.NoColorSpace;
      texture.generateMipmaps = mipmaps;
      texture.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      texture.needsUpdate = true;
      return texture;
    };
    const job = Promise.all([fetchTexture(`/film/${id}${suffix}.webp`, true), plates[id].depth ? fetchTexture(`/film/${id}-depth.png`, false) : Promise.resolve(null)]).then(([photo, depth]) => {
      if (this.dead) {
        photo.dispose();
        depth?.dispose();
        return;
      }
      photo.anisotropy = 4;
      this.renderer.initTexture(photo);
      if (depth) this.renderer.initTexture(depth);
      this.loaded.set(id, { photo, depth });
    });
    this.pending.set(id, job);
    return job;
  }

  resize(): void {
    const width = this.canvas.clientWidth || 1;
    const height = this.canvas.clientHeight || 1;
    this.renderer.setSize(width, height, false);
    this.aspect = width / height;
    // 0 untuk layar lebar, 1 untuk layar tegak; di antaranya susunan dicampur.
    this.tall = clamp01((1.3 - this.aspect) / 0.6);
  }

  setRatio(ratio: number): void {
    this.renderer.setPixelRatio(ratio);
    this.resize();
  }

  private place(slot: "A" | "B", shotIndex: number, p: number, time: number, pointer: { x: number; y: number }, thud: number): boolean {
    const shot = shots[shotIndex]!;
    const item = this.loaded.get(shot.plate);
    if (!item) {
      void this.load(shot.plate);
      return false;
    }
    const meta = plates[shot.plate];
    const view = viewAt(shot, p, this.tall);
    const u = this.material.uniforms;
    // "Penuh layar": sisi foto yang lebih pendek terhadap layar mengisi layar pada perbesaran 1.
    let sx = 1;
    let sy = 1;
    if (this.aspect > meta.aspect) sy = meta.aspect / this.aspect;
    else sx = this.aspect / meta.aspect;
    const zoom = view.zoom * (1 + thud * 0.012);
    sx /= zoom;
    sy /= zoom;
    // Foto kertas berlatar polos, jadi kamera boleh sedikit melewati tepinya; foto lain ditahan di dalam bingkai.
    const slack = meta.depth ? 0 : 0.36;
    const hold = (centre: number, span: number) => (span >= 1 + slack * 2 ? 0.5 : Math.min(1 - span / 2 + slack, Math.max(span / 2 - slack, centre)));
    const drift = meta.depth ? 1 : 0;
    const cx = hold(view.x + Math.sin(time * 0.11) * 0.004 * drift, sx);
    const cy = hold(view.y + thud * 0.004, sy);
    (u[`uView${slot}`]!.value as THREE.Vector4).set(cx, 1 - cy, sx, sy);
    (u[`uMove${slot}`]!.value as THREE.Vector3).set((-pointer.x * 0.016 + Math.sin(time * 0.23) * 0.004) * sx, (pointer.y * 0.012 + Math.cos(time * 0.19) * 0.003) * sy, view.push);
    (u[`uShade${slot}`]!.value as THREE.Vector3).set(...meta.shade);
    (u[`uLight${slot}`]!.value as THREE.Vector3).set(...meta.light);
    (u[`uFlag${slot}`]!.value as THREE.Vector3).set(shot.plate === "kertas" ? 1 : 0, meta.depth && item.depth ? 1 : 0, meta.sat);
    u[`t${slot}`]!.value = item.photo;
    u[`d${slot}`]!.value = item.depth ?? this.blank;
    return true;
  }

  /** Menyusun gambar untuk posisi scroll p. Mengembalikan false kalau foto yang diperlukan belum termuat. */
  set(p: number, time: number, pointer: { x: number; y: number }): boolean {
    const at = sceneAt(p);
    const ink = inkAt(p, DEED.rows);
    const u = this.material.uniforms;
    const ready = this.place("A", at.base, p, time, pointer, ink.thud);
    const incoming = at.next !== at.base && this.place("B", at.next, p, time, pointer, ink.thud);
    u.uMix!.value = incoming ? at.mix : 0;
    u.uTime!.value = time;
    u.uLine!.value = ink.line;
    (u.uSig!.value as THREE.Vector4).set(...ink.sign);
    u.uSeal!.value = ink.seal;
    u.uPress!.value = ink.press;
    // Foto berikutnya dimuat lebih dulu supaya sapuan tidak menunggu.
    const ahead = shots[Math.min(shots.length - 1, at.next + 1)]!;
    if (p > ahead.from - 0.14) void this.load(ahead.plate);
    return ready;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.dead = true;
    for (const item of this.loaded.values()) {
      item.photo.dispose();
      item.depth?.dispose();
    }
    for (const mask of this.masks) mask.dispose();
    this.blank.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
