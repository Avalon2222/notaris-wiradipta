import assert from "node:assert/strict";
import { test } from "node:test";
import { bphtb, companyFee, estimate, exemption, fromQuery, mortgageFee, notaryCap, ppatCap, toQuery, transferFee } from "../src/lib/cost.ts";
import type { CostInput, Payer } from "../src/lib/cost.ts";

const paid = (input: CostInput, payer: Payer) => estimate(input).byPayer.find((item) => item.payer === payer)?.total;
const line = (input: CostInput, id: string) => estimate(input).lines.find((item) => item.id === id);

test("BPHTB 5% dari nilai setelah dikurangi nilai tidak kena pajak", () => {
  assert.equal(bphtb(2_450_000_000, 250_000_000), 110_000_000);
  assert.equal(bphtb(200_000_000, 250_000_000), 0);
});

test("jual beli Rp2,45 miliar di Jakarta, seperti akta pada adegan pembuka", () => {
  const input: CostInput = { kind: "jualbeli", price: 2_450_000_000, region: "dkj", first: true };
  assert.equal(paid(input, "pembeli"), 110_050_000);
  assert.equal(paid(input, "penjual"), 61_250_000);
  assert.equal(estimate(input).feeCap, 12_250_000);
  // Uang jasa tidak ikut dijumlahkan.
  assert.equal(estimate(input).total, 171_300_000);
});

test("PNBP balik nama dihitung kalau luas dan nilai tanah diisi", () => {
  assert.equal(transferFee(180, 9_500_000), 1_760_000);
  const bare: CostInput = { kind: "jualbeli", price: 2_450_000_000, region: "dkj" };
  assert.equal(line(bare, "baliknama")?.amount, null);
  assert.equal(paid({ ...bare, landArea: 180, landValue: 9_500_000 }, "pembeli"), 111_810_000);
});

test("pengurang BPHTB hanya untuk perolehan pertama, dan mengikuti daerah", () => {
  assert.equal(line({ kind: "jualbeli", price: 2_450_000_000, region: "dkj", first: false }, "bphtb")?.amount, 122_500_000);
  assert.equal(line({ kind: "jualbeli", price: 2_450_000_000, region: "nasional" }, "bphtb")?.amount, 118_500_000);
  assert.equal(exemption({ region: "lain", npoptkp: 100_000_000 }), 100_000_000);
  // Angka daerah tidak boleh lebih rendah dari batas nasional.
  assert.equal(exemption({ region: "lain", npoptkp: 50_000_000 }), 80_000_000);
});

test("NJOP dipakai untuk BPHTB bila lebih tinggi dari harga, PPh tetap dari harga", () => {
  const input: CostInput = { kind: "jualbeli", price: 1_000_000_000, njop: 1_200_000_000, region: "dkj" };
  assert.equal(line(input, "bphtb")?.amount, 47_500_000);
  assert.equal(line(input, "pph")?.amount, 25_000_000);
});

test("KPR menambah biaya pendaftaran hak tanggungan", () => {
  const input: CostInput = { kind: "jualbeli", price: 2_000_000_000, region: "dkj", loan: 1_500_000_000 };
  assert.equal(line(input, "ht")?.amount, 2_500_000);
  assert.equal(line({ ...input, loan: undefined }, "ht"), undefined);
});

test("hibah orang tua ke anak bebas PPh, waris memakai pengurang yang lebih besar", () => {
  assert.equal(line({ kind: "hibah", price: 800_000_000, region: "dkj", family: true }, "pph")?.amount, 0);
  assert.equal(line({ kind: "hibah", price: 800_000_000, region: "dkj", family: false }, "pph")?.amount, 20_000_000);
  assert.equal(line({ kind: "waris", price: 1_800_000_000, region: "dkj" }, "bphtb")?.amount, 40_000_000);
  assert.equal(line({ kind: "waris", price: 1_800_000_000, region: "nasional" }, "bphtb")?.amount, 75_000_000);
  assert.equal(line({ kind: "waris", price: 1_800_000_000, region: "dkj" }, "pph")?.amount, 0);
});

test("batas atas uang jasa PPAT bertingkat menurun", () => {
  assert.deepEqual(ppatCap(500_000_000), { rate: 0.01, amount: 5_000_000 });
  assert.equal(ppatCap(500_000_001).rate, 0.0075);
  assert.equal(ppatCap(1_000_000_000).amount, 7_500_000);
  assert.equal(ppatCap(2_500_000_000).amount, 12_500_000);
  assert.equal(ppatCap(3_000_000_000).amount, 7_500_000);
  assert.equal(notaryCap(100_000_000).rate, 0.025);
  assert.equal(notaryCap(1_000_000_000).rate, 0.015);
  assert.equal(notaryCap(2_000_000_000).rate, 0.01);
});

test("tarif hak tanggungan dan pengesahan PT mengikuti tingkatannya", () => {
  assert.deepEqual([250_000_000, 250_000_001, 1_000_000_000, 1_500_000_000, 10_000_000_001, 2_000_000_000_000].map(mortgageFee), [50_000, 200_000, 200_000, 2_500_000, 25_000_000, 50_000_000]);
  assert.deepEqual([25_000_000, 50_000_000, 1_000_000_000, 5_000_000_000, 6_000_000_000].map(companyFee), [300_000, 600_000, 600_000, 1_500_000, 5_000_000]);
  assert.equal(paid({ kind: "kredit", loan: 1_500_000_000 }, "debitur"), 2_550_000);
  assert.equal(paid({ kind: "pt", capital: 500_000_000 }, "pendiri"), 600_000);
});

test("uang jasa yang belum disepakati tidak diberi angka", () => {
  for (const input of [{ kind: "waris", price: 1e9, region: "dkj" }, { kind: "kredit", loan: 1e9 }, { kind: "pt", capital: 1e8 }] as CostInput[]) {
    const fee = line(input, "jasa");
    assert.equal(fee?.amount, null);
    assert.equal(estimate(input).feeCap, null);
  }
});

test("tautan berbagi mengembalikan hitungan yang sama", () => {
  const inputs: CostInput[] = [
    { kind: "jualbeli", price: 2_450_000_000, njop: 2_600_000_000, region: "dkj", first: false, landArea: 180, landValue: 9_500_000, loan: 1_800_000_000 },
    { kind: "hibah", price: 800_000_000, region: "lain", npoptkp: 120_000_000, first: true, family: true },
    { kind: "waris", price: 1_800_000_000, region: "nasional", landArea: 300, landValue: 4_000_000 },
    { kind: "kredit", loan: 750_000_000 },
    { kind: "pt", capital: 50_000_000 },
  ];
  for (const input of inputs) {
    const back = fromQuery(new URLSearchParams(toQuery(input)));
    assert.ok(back, input.kind);
    assert.deepEqual(estimate(back), estimate(input));
  }
  assert.equal(fromQuery(new URLSearchParams("hitung=jualbeli")), null);
  assert.equal(fromQuery(new URLSearchParams("hitung=lain&nilai=5")), null);
});
