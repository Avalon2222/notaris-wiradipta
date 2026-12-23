"""Mengolah foto sumber menjadi bahan adegan scroll: foto ukuran layar, peta kedalaman, dan sudut kertas akta.

Pemakaian: python3 tools/build_assets.py <folder foto sumber> <berkas model kedalaman .onnx>
Hasilnya ditulis ke public/film. Foto sumber tidak ikut disimpan di repositori; daftarnya ada di README.
"""
import json
import os
import sys

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image

SRC, MODEL = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "film")
os.makedirs(OUT, exist_ok=True)

session = ort.InferenceSession(MODEL, providers=["CPUExecutionProvider"])

# Nama berkas, apakah perlu peta kedalaman, dan seberapa halus peta itu.
PLATES = [
    ("lampu", True, 5.0),
    ("berkas", True, 5.0),
    ("kertas", False, 0.0),
    ("pena", True, 6.0),
    ("arsip", True, 4.0),
    ("kunci", True, 5.0),
]


def depth_of(rgb: np.ndarray, long_side: int = 770) -> np.ndarray:
    """Kedalaman relatif, 1 = paling dekat dengan kamera."""
    h, w = rgb.shape[:2]
    scale = long_side / max(h, w)
    tw, th = max(14, int(w * scale) // 14 * 14), max(14, int(h * scale) // 14 * 14)
    x = cv2.resize(rgb, (tw, th), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    x = (x - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)
    out = session.run(None, {"pixel_values": x.transpose(2, 0, 1)[None]})[0][0]
    lo, hi = np.percentile(out, 0.5), np.percentile(out, 99.5)
    return np.clip((out - lo) / (hi - lo + 1e-6), 0, 1)


def save_webp(rgb: np.ndarray, name: str, long_side: int, quality: int) -> None:
    image = Image.fromarray(rgb)
    scale = long_side / max(image.size)
    if scale < 1:
        image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    path = os.path.join(OUT, name)
    image.save(path, "WEBP", quality=quality, method=6)
    print(name, image.size, os.path.getsize(path) // 1024, "KB")


def paper_corners(rgb: np.ndarray) -> list[list[float]]:
    """Empat sudut lembar kertas putih pada foto, searah jarum jam dari kiri atas, dalam satuan 0..1."""
    gray = cv2.GaussianBlur(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY), (0, 0), 3)
    # Kertas jauh lebih terang daripada alas meja yang abu-abu.
    _, mask = cv2.threshold(gray, 185, 255, cv2.THRESH_BINARY)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    sheet = cv2.convexHull(max(contours, key=cv2.contourArea))
    points = cv2.approxPolyDP(sheet, 0.004 * cv2.arcLength(sheet, True), True).reshape(-1, 2).astype(np.float64)
    # Sudut kiri atas tertutup botol tinta, jadi hanya tiga sudut lain yang dibaca dari foto;
    # sudut keempat melengkapi jajaran genjangnya.
    top_right = points[np.argmax(points[:, 0] - points[:, 1])]
    bottom_right = points[np.argmax(points[:, 0] + points[:, 1])]
    bottom_left = points[np.argmin(points[:, 0] - points[:, 1])]
    top_left = top_right + bottom_left - bottom_right
    h, w = gray.shape
    return [[round(float(x) / w, 4), round(float(y) / h, 4)] for x, y in (top_left, top_right, bottom_right, bottom_left)]


meta: dict[str, object] = {}
for name, wants_depth, soft in PLATES:
    rgb = np.asarray(Image.open(os.path.join(SRC, f"{name}.jpg")).convert("RGB"))
    h, w = rgb.shape[:2]
    save_webp(rgb, f"{name}.webp", 2400, 80)
    save_webp(rgb, f"{name}-sm.webp", 1400, 76)
    entry: dict[str, object] = {"aspect": round(w / h, 4)}
    if wants_depth:
        depth = depth_of(rgb)
        small = cv2.resize(depth, (512, round(512 * h / w)), interpolation=cv2.INTER_AREA)
        # Kedalaman dihaluskan supaya garis lurus pada foto tidak ikut melengkung saat kamera maju.
        small = cv2.GaussianBlur(small, (0, 0), soft)
        path = os.path.join(OUT, f"{name}-depth.png")
        Image.fromarray((small * 255).astype(np.uint8), "L").save(path, "PNG", optimize=False)
        print(f"{name}-depth.png", small.shape[::-1], os.path.getsize(path) // 1024, "KB")
    if name == "kertas":
        entry["paper"] = paper_corners(rgb)
    meta[name] = entry

print(json.dumps(meta, indent=2))
