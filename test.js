'use strict';
// Checks the parts data, compatibility rules and translations: node --test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const DATA = require('./public/data.js');
const ENGINE = require('./public/engine.js');
const DETECT = require('./public/detect.js');
const REPORT = require('./public/report.js');
const ROUTER = require('./public/router.js');
const PRICES = require('./public/prices.js');

const read = (name) => fs.readFileSync(path.join(__dirname, 'public', name), 'utf8');
const { STRINGS } = new Function(`${read('i18n.js')}; return { STRINGS };`)();

const base = DATA.presets.find((p) => p.id === 'mid').build;
const keys = (changes) => ENGINE.check(ENGINE.resolve({ ...base, ...changes }, DATA))
  .filter((i) => i.level === 'error').map((i) => i.key);

test('part ids are unique', () => {
  for (const list of Object.values(DATA.parts)) assert.strictEqual(new Set(list.map((p) => p.id)).size, list.length);
});

test('sample builds are complete and have no problems or warnings', () => {
  for (const preset of DATA.presets) {
    const parts = ENGINE.resolve(preset.build, DATA);
    assert.deepStrictEqual(ENGINE.missing(parts), [], preset.id);
    assert.strictEqual(ENGINE.status(parts), 'ok', `${preset.id}: ${JSON.stringify(ENGINE.check(parts))}`);
  }
});

test('incompatible combinations are reported', () => {
  assert.ok(keys({ cpu: 'i5-14600k' }).includes('socket'));
  assert.ok(keys({ ram: 'd4-16' }).includes('ramBoard'));
  assert.ok(keys({ board: 'a620m', ram: 'd5-96' }).includes('ramSlots'));
  assert.ok(keys({ cooler: 'stock', cpu: 'r7-7800x3d' }).includes('noStock'));
  assert.ok(keys({ case: 'itx' }).includes('boardSize'));
  assert.ok(keys({ case: 'itx' }).includes('psuForm'));
  assert.ok(keys({ case: 'itx' }).includes('coolerHeight'));
  assert.ok(keys({ case: 'matx', gpu: 'rtx5080' }).includes('gpuLength'));
  assert.ok(keys({ case: 'budget', cooler: 'aio360' }).includes('radiator'));
  assert.ok(keys({ gpu: 'rtx5090', psu: 'b450' }).includes('psuWeak'));
  assert.ok(keys({ gpu: 'rx9070xt', psu: 'b450' }).includes('psuCables'));
  assert.ok(keys({ board: 'a620m', storage: ['nvme1', 'nvme2'] }).includes('m2Slots'));
});

test('a native 12V-2x6 supply feeds a 16-pin card', () => {
  assert.ok(!keys({ gpu: 'rtx5080', psu: 'sfx850' }).includes('psuCables'));
});

test('a CPU without graphics asks for a graphics card', () => {
  const parts = ENGINE.resolve({ ...base, cpu: 'r5-7500f', gpu: null }, DATA);
  assert.ok(ENGINE.missing(parts).includes('gpu'));
  assert.strictEqual(ENGINE.performance(parts), null);
});

test('faster parts give a higher tier and more FPS', () => {
  const [low, mid, high] = DATA.presets.map((p) => ENGINE.performance(ENGINE.resolve(p.build, DATA)));
  assert.deepStrictEqual([low.tier, mid.tier, high.tier], ['low', 'high', 'extreme']);
  assert.ok(low.effective < mid.effective && mid.effective < high.effective);
});

test('every part works in at least one build', () => {
  const errors = (changes) => ENGINE.check(ENGINE.resolve(changes, DATA)).filter((i) => i.level === 'error');
  for (const cpu of DATA.parts.cpu) {
    assert.ok(DATA.parts.board.some((b) => b.socket === cpu.socket && !errors({ cpu: cpu.id, board: b.id }).length), cpu.name);
    assert.strictEqual(ENGINE.resolve({ cpu: cpu.id }, DATA).cpu.name, cpu.name);
  }
  for (const gpu of DATA.parts.gpu) assert.deepStrictEqual(errors({ gpu: gpu.id, case: 'full', psu: 'p1600' }), [], gpu.name);
});

test('chipset support limits are reported', () => {
  const found = (cpu, board) => ENGINE.check(ENGINE.resolve({ cpu, board }, DATA)).map((i) => i.key);
  assert.ok(found('i5-11400f', 'b460m').includes('unsupported'));
  assert.ok(found('r5-2600', 'b550m').includes('unsupported'));
  assert.ok(found('r5-5600', 'b450m').includes('bios'));
  assert.ok(found('r5-5600', 'a320m').includes('checkSupport'));
  assert.ok(found('u5-250kf-plus', 'b860m').includes('noOverclock'));
  assert.ok(!found('r5-5600', 'b550m').includes('bios'));
});

test('a detection report is matched to the parts list', () => {
  const rows = DETECT.match({
    misuri: 1,
    board: 'Micro-Star International Co., Ltd. B550M PRO-VDH WIFI (MS-7C95)',
    cpu: 'AMD Ryzen 7 5700G with Radeon Graphics',
    gpus: [{ name: 'AMD Radeon(TM) Graphics', vram: 2 }],
    ram: [{ gb: 8, speed: 2133, type: 26 }, { gb: 8, speed: 2133, type: 26 }],
    disks: [{ media: 'SSD', gb: 2000, bus: 'NVMe' }],
  }, DATA);
  assert.deepStrictEqual(rows.map((r) => r.part?.id), ['r7-5700g', 'b550m', 'd4-16', 'nvme2']);
});

test('every listed CPU and graphics card can be detected by name', () => {
  for (const cpu of DATA.parts.cpu) {
    assert.strictEqual(DETECT.match({ cpu: cpu.name }, DATA)[0].part?.id, cpu.id, cpu.name);
  }
  // Windows reports the chip, not the board partner model.
  for (const gpu of DATA.parts.gpu.filter((p) => !p.variant)) {
    const [row] = DETECT.match({ gpus: { name: gpu.name, vram: gpu.vram } }, DATA);
    assert.strictEqual(row?.part?.id, gpu.id, gpu.name);
  }
});

test('the card maker code finds that maker\'s card', () => {
  const one = (gpu) => DETECT.match({ gpus: [gpu] }, DATA)[0]?.part?.id;
  // XFX makes the QICK 319; other makers, or several cards of one maker, give the plain chip.
  assert.strictEqual(one({ name: 'AMD Radeon RX 6700 XT', vram: 12, maker: '1682' }), 'rx6700xt-qick319');
  assert.strictEqual(one({ name: 'AMD Radeon RX 6700 XT', vram: 12, maker: '148C' }), 'rx6700xt');
  assert.strictEqual(one({ name: 'NVIDIA GeForce RTX 5070', vram: 12, maker: '10de' }), 'rtx5070-fe');
  assert.strictEqual(one({ name: 'NVIDIA GeForce RTX 5070', vram: 12, maker: '1462' }), 'rtx5070');
});

test('every particular card has a chip, a fan count and a size', () => {
  for (const p of DATA.parts.gpu) {
    assert.ok([1, 2, 3].includes(p.fans) && p.slots >= 2 && p.length > 150, p.name);
    if (p.variant) assert.ok(DATA.parts.gpu.some((chip) => chip.id === p.base && !chip.variant) && p.maker && p.line, p.name);
  }
  assert.strictEqual(DATA.parts.gpu.find((p) => p.id === 'rx6700xt-qick319').fans, 3);
});

test('Windows style names are understood', () => {
  const one = (report) => DETECT.match(report, DATA)[0]?.part?.id;
  assert.strictEqual(one({ cpu: '12th Gen Intel(R) Core(TM) i5-12400F' }), 'i5-12400f');
  assert.strictEqual(one({ cpu: 'Intel(R) Core(TM) Ultra 7 265K' }), 'u7-265k');
  assert.strictEqual(one({ gpus: [{ name: 'Intel(R) Arc(TM) B580 Graphics', vram: 12 }] }), 'b580');
  assert.strictEqual(one({ gpus: [{ name: 'NVIDIA GeForce RTX 4060 Laptop GPU', vram: 8 }] }), undefined);
  assert.strictEqual(one({ board: 'ASUSTeK COMPUTER INC. PRIME B760M-A D4' }), 'b760m');
  assert.strictEqual(one({ board: 'Gigabyte Technology Co., Ltd. B650I AORUS ULTRA' }), 'b650i');
  assert.strictEqual(DETECT.parse('hello'), null);
});

test('cables go around parts instead of through them', () => {
  const bounds = { min: [0, 0, 0], max: [200, 200, 80] };
  // A wall across the middle with a gap at the top.
  const obstacles = [{ min: [90, 50, 0], max: [110, 200, 80] }, { min: [30, 90, 0], max: [60, 130, 50] }];
  const path = ROUTER.route({ from: [10, 150, 20], to: [190, 150, 20], obstacles, bounds, margin: 5, hug: 0.5 });
  assert.ok(path && path.length > 2);
  for (let i = 1; i < path.length; i++) assert.ok(ROUTER.clear(path[i - 1], path[i], obstacles, 3), `segment ${i}`);
  assert.ok(Math.min(...path.map((p) => p[1])) < 50, 'it uses the gap');
  const sealed = [{ min: [90, -10, -10], max: [110, 210, 90] }];
  assert.strictEqual(ROUTER.route({ from: [10, 100, 20], to: [190, 100, 20], obstacles: sealed, bounds }), null);
});

test('typed prices are cleaned and added up', () => {
  assert.deepStrictEqual(PRICES.entry({ min: '14000', max: '12000', link: 'shopee.ph/item?a=1' }), { min: 12000, max: 14000, link: 'https://shopee.ph/item?a=1' });
  assert.deepStrictEqual(PRICES.entry({ min: '', max: '500' }), { min: 500, max: null, link: '' });
  assert.deepStrictEqual(PRICES.entry({ min: '-3', max: 'abc' }), { min: null, max: null, link: '' });
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'file:///c:/x', 'https://user@evil.com', 'not a link', 'localhost']) {
    assert.strictEqual(PRICES.link(bad), '', bad);
  }
  const total = PRICES.estimate(['a', 'b', 'b', 'c'], { a: { min: 100.1 }, b: { min: 50, max: 70 } });
  assert.deepStrictEqual(total, { low: 200.1, high: 240.1, priced: 3, total: 4 });
});

test('every script and style address carries the current version', () => {
  const { stamped, PAGE } = require('./stamp.js');
  const html = fs.readFileSync(PAGE, 'utf8');
  assert.strictEqual(html, stamped(html), 'run: node stamp.js');
  assert.ok((html.match(/[?]v=[0-9a-f]{8}"/g) || []).length >= 8);
});

test('the PDF file is well formed', () => {
  const page = { jpeg: Uint8Array.of(0xff, 0xd8, 0xff, 0xd9), width: 1, height: 1, links: [{ x: 1, y: 2, w: 3, h: 4, url: 'https://example.com/a(b)' }] };
  const file = Buffer.from(REPORT.buildPdf([page, page])).toString('latin1');
  assert.ok(file.startsWith('%PDF-1.4') && file.endsWith('%%EOF\n'));
  assert.ok(file.includes('/Count 2') && file.includes('a\\(b\\)'));
  // Every entry of the cross-reference table must point at its object.
  const start = Number(file.match(/startxref\n(\d+)/)[1]);
  const entries = [...file.slice(start).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  entries.forEach((offset, i) => assert.ok(file.startsWith(`${i + 1} 0 obj`, offset), `object ${i + 1}`));
});

test('the page works under its content security policy', () => {
  const policy = require('./vercel.json').headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.ok(policy.includes("script-src 'self';") && !policy.includes('unsafe'));
  assert.ok(!/<script(?![^>]*\ssrc=)|<style|\son\w+=|\sstyle=/.test(read('index.html')), 'no inline code in the page');
  for (const name of fs.readdirSync(path.join(__dirname, 'public')).filter((n) => n.endsWith('.js'))) {
    assert.ok(!/innerHTML|insertAdjacentHTML|\beval\(|document\.write/.test(read(name)), name);
  }
});

test('every translation exists in five languages', () => {
  for (const [key, values] of Object.entries(STRINGS)) {
    assert.strictEqual(values.length, 5, key);
    assert.ok(values.every(Boolean), key);
  }
  const needed = [...read('engine.js').matchAll(/add\((?:'\w+'|[^,]+\?[^,]+), '(\w+)'/g)].map((m) => `msg_${m[1]}`);
  for (const m of read('app.js').matchAll(/\bt\('(\w+)'/g)) needed.push(m[1]);
  for (const m of read('index.html').matchAll(/data-i18n="(\w+)"/g)) needed.push(m[1]);
  needed.push('msg_stockOk', 'msg_needCooler', 'msg_bios', 'msg_gen4Slow', 'msg_unsupported', 'msg_checkSupport');
  for (const key of needed) assert.ok(STRINGS[key], `missing ${key}`);
});
