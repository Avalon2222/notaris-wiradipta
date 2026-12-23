import assert from "node:assert/strict";
import { test } from "node:test";
import { DEED, STAMP, deedRows, signSlots } from "../src/film/ink.ts";
import { applyMatrix, beat, chapterAt, chapters, inkAt, paperQuad, plates, quadToUnit, sceneAt, shots, viewAt } from "../src/film/timeline.ts";

const near = (a: number, b: number, slack = 1e-6) => Math.abs(a - b) <= slack;

test("babak menyambung dari 0 sampai 1", () => {
  assert.equal(chapters[0]!.from, 0);
  assert.equal(chapters.at(-1)!.to, 1);
  for (let index = 1; index < chapters.length; index += 1) assert.equal(chapters[index]!.from, chapters[index - 1]!.to);
  assert.equal(chapterAt(0), 0);
  assert.equal(chapterAt(0.5), 2);
  assert.equal(chapterAt(1), chapters.length - 1);
});

test("tiap foto masuk sebelum foto sebelumnya selesai", () => {
  assert.equal(shots[0]!.from, 0);
  assert.equal(shots.at(-1)!.to, 1);
  for (let index = 1; index < shots.length; index += 1) {
    const before = shots[index - 1]!;
    const now = shots[index]!;
    assert.ok(now.from > before.from && now.from < before.to && now.to > before.to, `${index}`);
    assert.notEqual(now.plate, before.plate);
  }
  for (const shot of shots) {
    assert.ok(plates[shot.plate], shot.plate);
    assert.equal(shot.keys[0]!.p, shot.from);
    assert.equal(shot.keys.at(-1)!.p, shot.to);
    for (let index = 1; index < shot.keys.length; index += 1) assert.ok(shot.keys[index]!.p > shot.keys[index - 1]!.p);
  }
});

test("sapuan antar foto maju dari 0 ke 1", () => {
  assert.deepEqual(sceneAt(0), { base: 0, next: 1, mix: 0 });
  const start = sceneAt(shots[1]!.from + 0.0001);
  const end = sceneAt(shots[0]!.to - 0.0001);
  assert.equal(start.base, 0);
  assert.equal(start.next, 1);
  assert.ok(start.mix < 0.01 && end.mix > 0.99);
  assert.equal(sceneAt(shots[0]!.to + 0.001).base, 1);
  assert.equal(sceneAt(1).base, shots.length - 1);
  let last = -1;
  for (let p = 0; p <= 1; p += 0.002) {
    const at = sceneAt(p);
    assert.ok(at.base >= last && at.mix >= 0 && at.mix <= 1);
    last = at.base;
  }
});

test("sudut pandang mengikuti kunci, dengan susunan tegak untuk ponsel", () => {
  const shot = shots[2]!;
  const first = shot.keys[0]!;
  const wide = viewAt(shot, first.p, 0);
  assert.ok(near(wide.zoom, first.zoom) && near(wide.x, first.x) && near(wide.y, first.y));
  const tall = viewAt(shot, first.p, 1);
  assert.ok(near(tall.zoom, first.tall!.zoom) && near(tall.x, first.tall!.x));
  const half = viewAt(shot, first.p, 0.5);
  assert.ok(half.zoom < wide.zoom && half.zoom > tall.zoom);
  for (const item of shots) for (let p = item.from; p <= item.to; p += 0.01) assert.ok(viewAt(item, p, 0).zoom > 0.5 && viewAt(item, p, 1).zoom > 0.5);
});

test("sudut kertas pada foto dipetakan tepat ke lembar akta", () => {
  const matrix = quadToUnit(paperQuad);
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
  paperQuad.forEach(([x, y], index) => {
    const [u, v] = applyMatrix(matrix, x, y);
    assert.ok(near(u, corners[index]![0]!, 1e-9) && near(v, corners[index]![1]!, 1e-9), `${index}`);
  });
  const [u, v] = applyMatrix(matrix, (paperQuad[0]![0] + paperQuad[2]![0]) / 2, (paperQuad[0]![1] + paperQuad[2]![1]) / 2);
  assert.ok(near(u, 0.5, 0.01) && near(v, 0.5, 0.01));
});

test("akta diketik dulu, lalu ditandatangani berurutan, baru dicap", () => {
  assert.equal(inkAt(0, DEED.rows).line, 0);
  assert.equal(inkAt(beat.type[1], DEED.rows).line, DEED.rows);
  assert.deepEqual(inkAt(beat.type[1], DEED.rows).sign, [0, 0, 0, 0]);
  for (let index = 1; index < beat.sign.length; index += 1) assert.ok(beat.sign[index]![0] >= beat.sign[index - 1]![1]);
  assert.ok(beat.type[1] < beat.sign[0]![0] && beat.sign.at(-1)![1] < beat.sealDown[0] && beat.sealDown[1] <= beat.seal[0]);
  const signed = inkAt(beat.sealDown[0], DEED.rows);
  assert.deepEqual(signed.sign, [1, 1, 1, 1]);
  assert.equal(signed.seal, 0);
  assert.equal(inkAt(0.72, DEED.rows).seal, 1);
  assert.equal(inkAt(0.72, DEED.rows).press, 0);
  let line = 0;
  for (let p = 0; p <= 1; p += 0.004) {
    const ink = inkAt(p, DEED.rows);
    assert.ok(ink.line >= line && ink.press >= 0 && ink.press <= 1 && Math.abs(ink.thud) <= 1);
    line = ink.line;
  }
});

test("kejadian jatuh di babak yang benar", () => {
  const within = (p: number, id: string) => chapters[chapterAt(p)]!.id === id;
  assert.ok(beat.checks.every((p) => within(p, "periksa")));
  assert.ok(within(beat.type[0], "susun") && within(beat.type[1], "susun"));
  assert.ok(beat.sign.every(([a, b]) => within(a, "tanda") && within(b, "tanda")));
  assert.ok(within(beat.seal[0], "cap") && within(beat.shelf[0], "arsip"));
  assert.ok(within(beat.strike[0], "serah") && beat.strike[1] <= beat.name[0] && beat.name[1] <= beat.valid[0]);
});

test("isi akta muat di lembar kertas", () => {
  assert.equal(deedRows.length, DEED.rows);
  assert.ok(DEED.top + DEED.rows * DEED.pitch <= DEED.h);
  for (const slot of signSlots) assert.ok(slot.x >= DEED.left && slot.x + slot.w <= DEED.left + DEED.span && slot.y + slot.h < DEED.h);
  assert.ok(STAMP.x + STAMP.r < DEED.w && STAMP.y + STAMP.r < DEED.h);
});
