'use strict';

const $ = (sel, root = document) => root.querySelector(sel);

/** Builds elements safely (text is never parsed as HTML). */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'class' || k === 'lang' || k.includes('-') || k === 'role') node.setAttribute(k, v);
    else node[k] = v;
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}

const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem('misuri.' + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('misuri.' + key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
  },
};

let toastTimer;
function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 2200);
}

/* ---------- Build state and share links ---------- */
const { CATEGORIES, MAX_DRIVES } = ENGINE;

/** Keeps only ids that exist, so old saves and edited links cannot break the page. */
function clean(raw) {
  const parts = ENGINE.resolve({ ...ENGINE.emptyBuild(), ...raw, storage: [].concat(raw?.storage || []) }, DATA);
  const build = ENGINE.emptyBuild();
  for (const c of CATEGORIES) {
    build[c] = c === 'storage' ? parts.storage.slice(0, MAX_DRIVES).map((d) => d.id) : parts[c]?.id ?? null;
  }
  return build;
}

const toHash = (b) => '#b=' + CATEGORIES.map((c) => (c === 'storage' ? b.storage.join('+') : b[c] || '')).join('.');
function fromHash(hash) {
  if (!hash.startsWith('#b=')) return null;
  const values = hash.slice(3).split('.');
  return clean(Object.fromEntries(CATEGORIES.map((c, i) => [c, c === 'storage' ? (values[i] || '').split('+') : values[i]])));
}

let build = fromHash(location.hash) || clean(store.get('build', {}));
let resolution = store.get('resolution', '1080p');

function update(next) {
  build = next;
  store.set('build', build);
  // A share link describes the old selection once something changes.
  if (location.hash.startsWith('#b=')) history.replaceState(null, '', location.pathname);
  render();
}

/* ---------- Part descriptions ---------- */
function specs(category, p) {
  switch (category) {
    case 'cpu': return [p.socket, t('spec_cores', { c: p.cores, t: p.threads }), `${p.power}W`, t(p.igpu ? 'spec_igpu' : 'spec_noIgpu'), p.stock && t('spec_stock')];
    case 'cooler': return [t('spec_cooling', { w: p.rating }), p.radiator ? t('spec_radiator', { n: p.radiator }) : t('spec_height', { n: p.height })];
    case 'board': return [p.socket, p.memory, p.size, t('spec_ramSlots', { n: p.ramSlots }), `${p.m2}× M.2`, `${p.sata}× SATA`];
    case 'ram': return [p.memory, `${p.size}GB`, `${p.sticks}×`, `${p.speed} MT/s`];
    case 'gpu': return [t('spec_vram', { n: p.vram }), `${p.power}W`, t('spec_length', { n: p.length }), t('spec_fans', { n: p.fans }), p.pin8 ? t('spec_cables', { n: p.pin8 }) : null, p.v12 && '12V-2x6'];
    case 'storage': return [{ m2: 'M.2 NVMe', sata: 'SATA SSD', hdd: 'SATA HDD' }[p.type], p.gen ? `PCIe ${p.gen}.0` : null];
    case 'psu': return [`${p.watts}W`, p.form, t('spec_cables', { n: p.pin8 }), p.v12 && '12V-2x6'];
    default: return [p.boards.join(' / '), t('spec_gpuMax', { n: p.gpuMax }), t('spec_coolerMax', { n: p.coolerMax }), p.radiator ? t('spec_radiatorMax', { n: p.radiator }) : null, p.psuForms.join(' / ')];
  }
}
const specLine = (category, p) => el('span', { class: 'muted' }, specs(category, p).filter(Boolean).join(' · '));

/* Line icons, drawn on a 24x24 grid. */
const ICONS = {
  cpu: 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4',
  cooler: 'M12 12c0-4 1-8 4-7s1 6-4 7M12 12c4 0 8 1 7 4s-6 1-7-4M12 12c0 4-1 8-4 7s-1-6 4-7M12 12c-4 0-8-1-7-4s6-1 7 4',
  board: 'M4 4h16v16H4zM8 8h5v5H8zM16 8v7M8 16h8',
  ram: 'M3 8h18v8H3zM7 11v2M11 11v2M15 11v2M6 16v3M12 16v3M18 16v3',
  gpu: 'M3 6h17v11H3zM9 11.500a3 3 0 1 0 .01 0M16 11.500a2 2 0 1 0 .01 0M5 17v3M12 17v3',
  storage: 'M4 5h16v14H4zM4 14h16M8 17h.01M12 17h.01',
  psu: 'M3 6h18v12H3zM9 12a3.500 3.500 0 1 0 .01 0M16 10h2M16 14h2',
  case: 'M7 3h10v18H7zM10 7h4M12 17h.01',
  download: 'M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14',
};
function icon(category) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[category]);
  svg.append(path);
  return svg;
}

const isOptional = (c, parts) => (c === 'gpu' && !!parts.cpu?.igpu) || (c === 'cooler' && !!parts.cpu?.stock);
const chosenIn = (c, parts) => (c === 'storage' ? parts.storage : parts[c] ? [parts[c]] : []);

/** 'empty', 'ok', 'warn' or 'error' for each category. */
function partStates(parts, issues) {
  return Object.fromEntries(CATEGORIES.map((c) => {
    const mine = issues.filter((i) => i.parts.includes(c));
    if (!chosenIn(c, parts).length) return [c, 'empty'];
    if (mine.some((i) => i.level === 'error')) return [c, 'error'];
    return [c, mine.some((i) => i.level === 'warn') ? 'warn' : 'ok'];
  }));
}

/* ---------- 3D view ---------- */
const scene = SCENE.create($('#viewer'), {
  onPick: (category) => openPicker(category),
  titleFor: (category) => t(`cat_${category}`),
  labelFor: (category, parts) => {
    const chosen = chosenIn(category, parts);
    const title = t(`cat_${category}`).replace(/\s*[(（].*[)）]$/, '');
    const base = { title, icon: icon(category) };
    if (!chosen.length) return { ...base, text: t(isOptional(category, parts) ? 'optional' : 'clickToChoose') };
    const [p] = chosen;
    const text = p.name.replace(/^(NVIDIA GeForce|AMD Radeon|Intel Arc|AMD|Intel) /, '').replace(/ \(.*\)$/, '')
      + (p.maker && p.look !== 'fe' && p.look !== 'amd-ref' ? ` · ${p.maker}` : '')
      + (chosen.length > 1 ? ` +${chosen.length - 1}` : '');
    const detail = {
      cpu: () => `${p.socket} · ${t('spec_cores', { c: p.cores, t: p.threads })}`,
      cooler: () => t('spec_cooling', { w: p.rating }),
      board: () => `${p.socket} · ${p.ramSlots}× RAM · ${p.m2}× M.2`,
      ram: () => `${p.sticks}× · ${p.speed} MT/s`,
      // A particular card shows whose card it is; a plain chip its size.
      gpu: () => (p.maker ? `${p.maker} ${p.line} · ${t('spec_fans', { n: p.fans })}` : `${p.power}W · ${t('spec_length', { n: p.length })}`),
      storage: () => specs('storage', p).filter(Boolean).join(' · '),
      psu: () => [p.form, p.v12 && '12V-2x6'].filter(Boolean).join(' · '),
      case: () => p.boards.join(' / '),
    }[category]();
    return { ...base, text, detail };
  },
});

function renderViewer(parts, issues, states) {
  const state = ENGINE.status(parts, issues);
  const pill = $('#view-status');
  pill.className = `pill ${state}`;
  pill.textContent = t(`status_${state}`);
  // The PC "turns on" once nothing blocks it and the essentials are in.
  const powered = state !== 'errors' && !!(parts.cpu && parts.board && parts.ram && parts.psu);
  scene.update(parts, states, powered);

  const total = CATEGORIES.length;
  const done = total - ENGINE.missing(parts).length;
  const count = $('#progress-text');
  count.textContent = `${done}/${total}`;
  count.title = t('progress', { n: done, total });
  count.classList.toggle('full', done === total);
}

$('#reset-view').addEventListener('click', () => scene.reset());
/** Shows whether a view option is switched on. */
function pressed(button, on) {
  button.classList.toggle('on', on);
  button.setAttribute('aria-pressed', String(on));
}
$('#labels-btn').addEventListener('click', (e) => pressed(e.currentTarget, scene.toggleLabels()));
$('#explode-btn').addEventListener('click', (e) => pressed(e.currentTarget, scene.toggleExplode()));
$('#spin-btn').addEventListener('click', (e) => {
  const button = e.currentTarget;
  pressed(button, scene.toggleSpin(() => pressed(button, false)));
});

/* ---------- Picker dialog ---------- */
const picker = $('#picker');

/** Puts the keyboard back on the label of the part that was just changed. */
const focusPart = (category) => $(`.tag[data-cat="${category}"]`)?.focus({ preventScroll: true });

/** Rebuilds the open panel after the build changes. */
let refreshPicker = null;
let pickerCategory = null;

/* ---------- Prices the visitor types in ---------- */
// One entry per part, kept on this device: { id: { min, max, link } }.
const prices = { ...store.get('prices', {}) };
let currency = store.get('currency', 'PHP');
const priceOf = (id) => PRICES.entry(prices[id]);
const money = (value) => PRICES.money(value, currency, document.documentElement.lang);
const priceText = (price) => (price.min == null ? '' : price.max == null ? money(price.min) : `${money(price.min)} – ${money(price.max)}`);
const siteName = (address) => new URL(address).hostname.replace(/^www\./, '');
const sourceLink = (address, text) => el('a', { class: 'source', href: address, target: '_blank', rel: 'noopener noreferrer', title: address }, text);

/** The price, optional upper price and source of one part. */
function priceForm(p) {
  const saved = priceOf(p.id);
  const note = el('p', { class: 'why', role: 'alert' });
  const open = el('span', { class: 'open-source' });
  const showLink = (address) => open.replaceChildren(...(address ? [sourceLink(address, `${t('openSource')} ${siteName(address)} ↗`)] : []));
  const field = (key, label, extra) => el('label', { class: `field ${key}` }, el('span', {}, label), el('input', {
    value: saved[key] ?? '', 'data-price': `${p.id}.${key}`, ...extra,
    onchange: (e) => {
      const raw = { ...prices[p.id], [key]: e.target.value.trim() };
      note.textContent = '';
      if (key === 'link') {
        const address = PRICES.link(raw.link);
        if (raw.link && !address) note.textContent = t('badLink');
        else e.target.value = address;
        showLink(address);
        raw.link = address;
      }
      prices[p.id] = raw;
      store.set('prices', prices);
      // Only the totals change; rebuilding the panel would lose the typing position.
      const parts = ENGINE.resolve(build, DATA);
      renderSummary(parts, ENGINE.check(parts));
      renderActions(parts);
    },
  }));
  showLink(saved.link);
  return el('div', { class: 'price-form' },
    field('min', `${t('price')} (${currency})`, { type: 'number', min: 0, step: 'any', inputMode: 'decimal', placeholder: '0' }),
    field('max', t('priceTo'), { type: 'number', min: 0, step: 'any', inputMode: 'decimal', placeholder: t('optionalShort') }),
    field('link', t('priceLink'), { type: 'text', inputMode: 'url', maxLength: 600, placeholder: 'https://' }),
    note, open);
}

/** What is chosen now, with its price and a button to take it out of the build. */
function currentParts(category) {
  const chosen = chosenIn(category, ENGINE.resolve(build, DATA));
  return chosen.map((p, index) => el('div', { class: 'current' },
    el('div', { class: 'current-head' },
      el('div', {}, el('span', { class: 'current-title' }, t('selected')), el('b', {}, p.name), specLine(category, p)),
      el('button', {
        class: 'btn danger', 'aria-label': `${t('remove')}: ${p.name}`,
        onclick: () => update({ ...build, [category]: category === 'storage' ? build.storage.filter((_, i) => i !== index) : null }),
      }, t('remove'))),
    // Two identical drives share one price, so ask only once.
    chosen.findIndex((other) => other.id === p.id) === index ? priceForm(p) : null));
}

/** Total of the typed prices, with a line for every chosen part. */
function costCard(parts) {
  const rows = CATEGORIES.flatMap((c) => chosenIn(c, parts).map((p) => ({ c, p, price: priceOf(p.id) })));
  const total = PRICES.estimate(rows.map((r) => r.p.id), prices);
  const choose = el('select', {
    'aria-label': t('currency'),
    onchange: (e) => { currency = e.target.value; store.set('currency', currency); render(); },
  }, PRICES.CURRENCIES.map((code) => el('option', { value: code, selected: code === currency }, code)));
  return el('section', { class: 'card cost' },
    el('div', { class: 'cost-head' }, el('h2', {}, t('costTitle')), choose),
    rows.length ? [
      el('ul', {}, rows.map(({ c, p, price }) => el('li', {},
        el('span', { class: 'cost-name', title: p.name }, p.name),
        price.min == null
          ? el('button', { class: 'add-price', onclick: () => openPicker(c) }, t('addPrice'))
          : el('button', { class: 'cost-value', title: t('change'), onclick: () => openPicker(c) }, priceText(price)),
        price.link ? sourceLink(price.link, `${siteName(price.link)} ↗`) : null))),
      total.priced ? el('div', { class: 'cost-total' }, el('span', {}, t('costTotal')),
        el('b', {}, priceText({ min: total.low, max: total.high === total.low ? null : total.high }))) : null,
      el('p', { class: 'muted small' }, `${t('costCount', { n: total.priced, total: total.total })} ${t('costNote')}`),
    ] : el('p', { class: 'muted' }, t('nothingYet')));
}

/** The part of the 3D stage that the panel does not cover. */
function freeArea() {
  const stage = $('.viewport').getBoundingClientRect();
  // The offset values ignore the slide-in animation, so the target does not jump.
  const panel = { left: picker.offsetLeft, top: picker.offsetTop, width: picker.offsetWidth };
  const top = Math.max(0, $('header.top').getBoundingClientRect().bottom - stage.top);
  let width = stage.width;
  let bottom = Math.min(stage.height, window.innerHeight - stage.top);
  // A panel at the side narrows the stage; one at the bottom shortens it.
  if (panel.width < window.innerWidth * 0.8) width = Math.min(width, panel.left - stage.left);
  else bottom = Math.min(bottom, panel.top - stage.top);
  return { x: 0, y: top, width: Math.max(200, width), height: Math.max(180, bottom - top) };
}

function openPicker(category) {
  const list = el('div', { class: 'options' });
  const search = el('input', { type: 'search', placeholder: t('searchParts'), 'aria-label': t('searchParts') });
  const only = el('input', { type: 'checkbox', checked: store.get('compatibleOnly', false) });

  // Long lists get one button per brand.
  const brandOf = (p) => p.name.split(' ')[0];
  const brands = ['cpu', 'gpu'].includes(category) ? [...new Set(DATA.parts[category].map(brandOf))].sort() : [];
  let brand = '';
  const brandBar = el('div', { class: 'brands', role: 'group' });
  const drawBrands = () => brandBar.replaceChildren(...['', ...brands].map((name) => el('button', {
    class: 'chip' + (name === brand ? ' on' : ''), 'aria-pressed': String(name === brand),
    onclick: () => { brand = name; drawBrands(); fill(); list.scrollTop = 0; },
  }, name || t('all'))));
  // Graphics cards can also be narrowed by video memory size.
  const sizes = category === 'gpu' ? [...new Set(DATA.parts.gpu.map((p) => p.vram))].sort((a, b) => a - b) : [];
  let vram = 0;
  const vramBar = el('div', { class: 'brands', role: 'group', 'aria-label': 'VRAM' });
  const drawSizes = () => vramBar.replaceChildren(el('span', { class: 'muted' }, 'VRAM'), ...[0, ...sizes].map((size) => el('button', {
    class: 'chip' + (size === vram ? ' on' : ''), 'aria-pressed': String(size === vram),
    onclick: () => { vram = size; drawSizes(); fill(); list.scrollTop = 0; },
  }, size ? `${size}GB` : t('all'))));
  const count = el('span', { class: 'muted' });
  // Spaces and punctuation are ignored, so "rx6700xt" finds "RX 6700 XT".
  const squash = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

  const fill = () => {
    // When replacing a part, judge candidates against the build without the old one.
    const base = category === 'storage'
      ? { ...build, storage: build.storage.length >= MAX_DRIVES ? build.storage.slice(0, -1) : build.storage }
      : { ...build, [category]: null };
    const words = search.value.split(/\s+/).map(squash).filter(Boolean);
    const rows = DATA.parts[category]
      .filter((p) => !brand || brandOf(p) === brand)
      .filter((p) => !vram || p.vram === vram)
      .filter((p) => {
        const text = squash(`${p.name} ${specs(category, p).join(' ')}`);
        return words.every((word) => text.includes(word));
      })
      .map((p) => ({ p, problems: ENGINE.conflicts(base, category, p, DATA) }))
      .filter((row) => !only.checked || !row.problems.length)
      .sort((a, b) => Math.sign(a.problems.length) - Math.sign(b.problems.length));
    count.textContent = t('partCount', { n: rows.length });
    list.replaceChildren(...(rows.length ? rows.map(({ p, problems }) => {
      const isChosen = category !== 'storage' && build[category] === p.id;
      return el('div', { class: 'option' + (problems.length ? ' bad' : '') + (isChosen ? ' chosen' : '') },
        el('div', {},
          el('b', {}, p.name),
          specLine(category, p),
          problems.length ? el('span', { class: 'why' }, `${t('incompatible')}: ${t(`msg_${problems[0].key}`, problems[0].vars)}`) : null),
        el('button', {
          class: 'btn' + (isChosen ? ' on' : ''), 'data-part': p.id,
          onclick: () => {
            update({ ...base, [category]: category === 'storage' ? [...base.storage, p.id] : p.id });
            list.querySelector(`[data-part="${p.id}"]`)?.focus({ preventScroll: true });
            toast(`${t(`cat_${category}`)}: ${p.name}`);
          },
        }, t(isChosen ? 'selected' : 'select')));
    }) : [el('p', { class: 'muted' }, t('noParts'))]));
  };
  search.addEventListener('input', fill);
  only.addEventListener('change', () => { store.set('compatibleOnly', only.checked); fill(); });

  const current = el('div', { class: 'current-list' });
  // Quick switch to any other part without closing the panel.
  const tabs = el('nav', { class: 'part-tabs', 'aria-label': t('pdfParts') }, CATEGORIES.map((c) => el('button', {
    class: c === category ? 'on' : '', title: t(`cat_${c}`), 'aria-label': t(`cat_${c}`), 'aria-pressed': String(c === category),
    onclick: () => { openPicker(c); $('.part-tabs .on', picker).focus(); },
  }, icon(c))));

  picker.replaceChildren(...[
    el('div', { class: 'picker-head' },
      el('h2', { id: 'picker-title' }, t(`cat_${category}`)),
      el('button', { class: 'icon-btn', 'aria-label': t('close'), title: t('close'), onclick: () => picker.close() }, '✕')),
    tabs,
    current,
    search,
    brands.length ? brandBar : null,
    sizes.length ? vramBar : null,
    el('label', { class: 'check' }, only, t('compatibleOnly')),
    count,
    list,
    el('button', { class: 'btn primary done', onclick: () => picker.close() }, t('done')),
  ].filter(Boolean));
  if (brands.length) drawBrands();
  if (sizes.length) drawSizes();

  pickerCategory = category;
  refreshPicker = () => {
    const position = list.scrollTop;
    current.replaceChildren(...currentParts(category));
    fill();
    list.scrollTop = position;
  };
  refreshPicker();
  if (!picker.open) {
    // Bring the 3D view into sight before the part flies out of it.
    // Small screens have no room to spare, so the stage itself goes to the top.
    const stage = $(window.innerWidth > 960 ? '.view-card' : '.viewport');
    const gap = stage.getBoundingClientRect().top - $('header.top').offsetHeight - 8;
    if (Math.abs(gap) > 4) window.scrollBy({ top: gap, behavior: 'instant' });
    picker.show();
  }
  document.body.classList.add('picking');
  scene.focus(category, freeArea);
}
picker.addEventListener('close', () => {
  // A panel reopened at once has already replaced this one.
  if (picker.open) return;
  refreshPicker = null;
  document.body.classList.remove('picking');
  scene.focus(null);
  focusPart(pickerCategory);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && picker.open && !$('#detector').open) picker.close();
});

/* ---------- Summary ---------- */
function renderSummary(parts, issues) {
  const state = ENGINE.status(parts, issues);
  const missing = ENGINE.missing(parts);
  const { draw, recommended } = ENGINE.power(parts);
  const perf = ENGINE.performance(parts);
  const rank = { error: 0, warn: 1, info: 2 };
  const sorted = [...issues].sort((a, b) => rank[a.level] - rank[b.level]);

  const statusCard = el('section', { class: `card status ${state}` },
    el('h2', {}, el('span', { class: 'dot', 'aria-hidden': 'true' }), t(`status_${state}`)),
    missing.length ? el('p', { class: 'muted' }, t('stillNeeded', { list: missing.map((c) => t(`cat_${c}`)).join(', ') })) : null,
    sorted.length
      ? el('ul', { class: 'issues' }, sorted.map((i) => el('li', { class: i.level },
        el('strong', {}, t(`level_${i.level}`)), ' ', t(`msg_${i.key}`, i.vars))))
      : el('p', { class: 'muted' }, t('noIssues')));

  const load = parts.psu && draw ? Math.round((draw / parts.psu.watts) * 100) : null;
  const powerCard = el('section', { class: 'card' },
    el('h2', {}, t('powerTitle')),
    draw ? [
      el('div', {}, t('powerDraw', { w: draw })),
      el('div', { class: 'muted' }, t('powerRec', { w: recommended })),
      load != null ? el('div', { class: 'meter' + (load > 90 ? ' error' : parts.psu.watts < recommended ? ' warn' : '') },
        el('i', { style: `width:${Math.min(100, load)}%` })) : null,
      load != null ? el('div', { class: 'muted' }, `${draw}W / ${parts.psu.watts}W (${load}%)`) : null,
    ] : el('p', { class: 'muted' }, t('powerEmpty')));

  let perfBody;
  if (!perf) perfBody = el('p', { class: 'muted' }, t('perfEmpty'));
  else if (state === 'errors') perfBody = el('p', { class: 'blocked' }, t('perfBlocked'));
  else {
    const current = perf.table.find((r) => r.id === resolution) || perf.table[0];
    perfBody = [
      el('div', { class: `tier ${perf.tier}` }, t(`tier_${perf.tier}`)),
      el('p', { class: 'muted' }, perf.integrated ? t('integrated') : t(`balance_${perf.balance}`)),
      el('div', { class: 'tabs', role: 'group' }, perf.table.map((r) => el('button', {
        class: 'chip' + (r.id === current.id ? ' on' : ''), 'aria-pressed': String(r.id === current.id),
        onclick: () => { resolution = r.id; store.set('resolution', r.id); render(); },
      }, r.id))),
      el('div', {}, current.rows.map((row) => el('div', { class: 'game' },
        el('div', {}, el('b', {}, t(`game_${row.id}`)), el('span', { class: 'muted' }, row.games)),
        el('div', { class: 'score' }, el('b', {}, `${row.low}–${row.high} FPS`),
          el('span', { class: `verdict ${row.verdict}` }, t(`verdict_${row.verdict}`)))))),
      el('p', { class: 'muted small' }, t('perfNote')),
    ];
  }
  const perfCard = el('section', { class: 'card' }, el('h2', {}, t('perfTitle')), perfBody);

  const download = el('button', { class: 'btn primary download', id: 'pdf-btn', onclick: downloadPdf },
    icon('download'), t('pdfButton'));
  $('#summary').replaceChildren(download, statusCard, costCard(parts), perfCard, powerCard);
}

/* ---------- PDF build sheet ---------- */
const SITE = 'https://misuri.imronaldmendoza.com';

/** Everything printed on the sheet, in the current language. */
function reportModel(logo) {
  const parts = ENGINE.resolve(build, DATA);
  const issues = ENGINE.check(parts);
  const state = ENGINE.status(parts, issues);
  const missing = ENGINE.missing(parts);
  const { draw, recommended } = ENGINE.power(parts);
  const perf = ENGINE.performance(parts);
  const rank = { error: 0, warn: 1, info: 2 };

  const total = PRICES.estimate(CATEGORIES.flatMap((c) => chosenIn(c, parts).map((p) => p.id)), prices);
  let performance = { heading: t('perfTitle') };
  if (!perf) performance.message = t('perfEmpty');
  else if (state === 'errors') performance.message = t('perfBlocked');
  else {
    performance = {
      ...performance,
      tier: t(`tier_${perf.tier}`),
      note: perf.integrated ? t('integrated') : t(`balance_${perf.balance}`),
      columns: perf.table.map((r) => r.id),
      rows: perf.table[0].rows.map((row, i) => ({
        name: t(`game_${row.id}`),
        games: row.games,
        cells: perf.table.map(({ rows }) => ({ fps: `${rows[i].low}–${rows[i].high} FPS`, verdict: t(`verdict_${rows[i].verdict}`), level: rows[i].verdict })),
      })),
      footnote: t('perfNote'),
    };
  }

  const power = draw ? [t('powerDraw', { w: draw }), t('powerRec', { w: recommended })] : [t('powerEmpty')];
  if (draw && parts.psu) power.push(t('pdfPsuLoad', { draw, watts: parts.psu.watts, load: Math.round((draw / parts.psu.watts) * 100) }));

  return {
    logo,
    title: t('pdfTitle'),
    date: new Date().toLocaleDateString(document.documentElement.lang, { year: 'numeric', month: 'long', day: 'numeric' }),
    site: SITE,
    siteName: SITE.replace('https://', ''),
    promo: t('pdfPromo'),
    disclaimer: t('disclaimer'),
    status: { level: state, text: t(`status_${state}`), note: missing.length ? t('stillNeeded', { list: missing.map((c) => t(`cat_${c}`)).join(', ') }) : '' },
    parts: {
      heading: t('pdfParts'),
      headings: [t('pdfType'), t('pdfPart'), t('pdfPrice')],
      rows: CATEGORIES.flatMap((c) => {
        const chosen = chosenIn(c, parts);
        const type = t(`cat_${c}`);
        if (!chosen.length) return [{ type, name: t(isOptional(c, parts) ? 'optional' : 'notChosen'), specs: '' }];
        return chosen.map((p) => {
          const price = priceOf(p.id);
          return {
            type, name: p.name, specs: specs(c, p).filter(Boolean).join(' · '),
            price: price.min == null ? null : price.max == null ? [money(price.min)] : [money(price.min), `– ${money(price.max)}`],
            source: price.link ? { label: `${t('source')}: ${price.link.replace(/^https?:\/\/(www\.)?/, '')}`, url: price.link } : null,
          };
        });
      }),
      total: t('pdfTotal'),
      totalPrice: !total.priced ? null : total.high === total.low ? [money(total.low)] : [money(total.low), `– ${money(total.high)}`],
      priceNote: total.priced ? `${t('pdfPriceNote')} ${t('costCount', { n: total.priced, total: total.total })}` : '',
    },
    checks: {
      heading: t('pdfChecks'),
      empty: t('noIssues'),
      rows: [...issues].sort((a, b) => rank[a.level] - rank[b.level])
        .map((i) => ({ level: i.level, label: t(`level_${i.level}`), text: t(`msg_${i.key}`, i.vars) })),
    },
    performance,
    power: { heading: t('powerTitle'), lines: power },
    link: { label: t('pdfOpen'), url: `${SITE}/${toHash(build)}` },
  };
}

async function downloadPdf() {
  if (isEmpty(build)) { toast(t('nothingYet')); return; }
  try {
    const logo = new Image();
    logo.src = '/favicon.svg';
    await logo.decode().catch(() => {});
    const file = REPORT.create(reportModel(logo.naturalWidth ? logo : null));
    const url = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }));
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    el('a', { href: url, download: `misuri-pc-build-${day}.pdf` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    toast(t('pdfDone'));
  } catch (err) {
    console.error(err);
    toast(t('pdfFailed'));
  }
}

/* ---------- Actions and saved builds ---------- */
const isEmpty = (b) => CATEGORIES.every((c) => (c === 'storage' ? !b.storage.length : !b[c]));

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('copied'));
  } catch {
    // Clipboard access is blocked on plain http from another device.
    prompt(t('copyFailed'), text);
  }
}

function listText(parts) {
  const chosen = CATEGORIES.flatMap((c) => chosenIn(c, parts).map((p) => ({ c, p, price: priceOf(p.id) })));
  const lines = chosen.map(({ c, p, price }) => [`${t(`cat_${c}`)}: ${p.name}`, priceText(price), price.link].filter(Boolean).join(' — '));
  const total = PRICES.estimate(chosen.map((r) => r.p.id), prices);
  if (total.priced) lines.push('', `${t('costTotal')}: ${priceText({ min: total.low, max: total.high === total.low ? null : total.high })} (${t('costCount', { n: total.priced, total: total.total })})`);
  const issues = ENGINE.check(parts);
  return ['Misuri PC build', ...lines, '', t(`status_${ENGINE.status(parts, issues)}`), location.origin + location.pathname + toHash(build)].join('\n');
}

function renderActions(parts) {
  const needParts = (run) => () => (isEmpty(build) ? toast(t('nothingYet')) : run());
  const saved = [].concat(store.get('saved', [])).filter((entry) => entry && typeof entry === 'object' && entry.build);
  $('#actions').replaceChildren(
    el('button', {
      class: 'btn primary',
      onclick: needParts(() => {
        const name = prompt(t('buildName'), t('defaultName', { n: saved.length + 1 }))?.trim();
        if (!name) return;
        store.set('saved', [{ name: name.slice(0, 60), build }, ...saved].slice(0, 20));
        render();
        toast(t('savedToast'));
      }),
    }, t('save')),
    el('button', { class: 'btn', onclick: needParts(() => copy(location.origin + location.pathname + toHash(build))) }, t('share')),
    el('button', { class: 'btn', onclick: needParts(() => copy(listText(parts))) }, t('copyList')),
    el('button', {
      class: 'btn',
      onclick: needParts(() => { if (confirm(t('confirmReset'))) update(ENGINE.emptyBuild()); }),
    }, t('reset')));

  $('#saved').replaceChildren(...(saved.length ? [
    el('h2', {}, t('saved')),
    ...saved.map((entry, index) => el('div', { class: 'saved-row' },
      el('b', {}, String(entry.name)),
      el('button', { class: 'btn', onclick: () => update(clean(entry.build)) }, t('load')),
      el('button', {
        class: 'btn', onclick: () => { store.set('saved', saved.filter((_, i) => i !== index)); render(); },
      }, t('remove')))),
  ] : []));
}

function render() {
  const parts = ENGINE.resolve(build, DATA);
  const issues = ENGINE.check(parts);
  const states = partStates(parts, issues);
  renderViewer(parts, issues, states);
  renderSummary(parts, issues);
  renderActions(parts);
  refreshPicker?.();
  $('#presets').replaceChildren(...DATA.presets.map((preset) => el('button', {
    class: 'chip', onclick: () => update(clean(preset.build)),
  }, t(`preset_${preset.id}`))));
}

/* ---------- Auto detect ---------- */
const detector = $('#detector');

function showDetector(...body) {
  detector.replaceChildren(
    el('div', { class: 'picker-head' },
      el('h2', { id: 'detector-title' }, t('autoDetect')),
      el('button', { class: 'icon-btn', 'aria-label': t('close'), title: t('close'), onclick: () => detector.close() }, '✕')),
    el('div', { class: 'options' }, body.flat().filter(Boolean)));
  if (!detector.open) detector.showModal();
}

/** Lists what was found and lets the user put it into the build. */
function showReport(report) {
  const rows = DETECT.match(report, DATA);
  const found = rows.filter((r) => r.part);
  const hasCard = rows.some((r) => r.category === 'gpu');
  const ram = rows.find((r) => r.category === 'ram');
  const apply = () => {
    const next = { ...build, storage: [...build.storage] };
    const drives = found.filter((r) => r.category === 'storage').map((r) => r.part.id);
    if (drives.length) next.storage = drives;
    for (const row of found) if (row.category !== 'storage') next[row.category] = row.part.id;
    // A PC without a graphics card must not keep one from an earlier build.
    if (!hasCard) next.gpu = null;
    detector.close();
    update(clean(next));
    toast(t('detectApplied'));
  };
  showDetector(
    rows.map((row) => el('div', { class: 'option' + (row.part ? '' : ' bad') },
      el('div', {},
        el('span', { class: 'muted' }, t(`cat_${row.category}`)),
        el('b', {}, row.found),
        row.part
          ? el('span', { class: 'muted' }, `→ ${row.part.name}`)
          : el('span', { class: 'why' }, t('detectUnmatched'))))),
    hasCard ? null : el('p', { class: 'muted' }, t('detectNoCard')),
    ram?.part && ram.speed && ram.speed < ram.part.speed ? el('p', { class: 'muted' }, t('detectRamSpeed', { speed: ram.speed })) : null,
    el('p', { class: 'muted' }, t('detectManual')),
    found.length ? el('button', { class: 'btn primary', onclick: apply }, t('detectApply')) : null);
}

/** Used when the page cannot read this PC itself, such as on a hosted website. */
async function showManual() {
  let script = '';
  try {
    const res = await fetch('/detect.ps1');
    if (res.ok) script = await res.text();
  } catch { /* shown as an error below */ }
  if (!script) return showDetector(el('p', { class: 'why' }, t('detectFailed')));
  const command = `${script.trim().replace(/\r/g, '')} | Set-Clipboard; Write-Host 'Misuri: copied. Paste it into the website.'`;
  const input = el('textarea', { rows: 5, placeholder: t('detectPaste'), 'aria-label': t('detectPaste') });
  const error = el('p', { class: 'why', role: 'alert' });
  showDetector(
    el('p', {}, t('detectManualIntro')),
    el('ol', {},
      el('li', {}, el('button', { class: 'btn primary', onclick: () => copy(command) }, t('detectCopy'))),
      el('li', {}, t('detectStepRun')),
      el('li', {}, t('detectStepPaste'))),
    el('details', {}, el('summary', {}, t('detectShowScript')), el('pre', {}, command)),
    input, error,
    el('button', {
      class: 'btn primary',
      onclick: () => {
        // A real report is small; anything else pasted here is refused.
        const report = input.value.length < 20000 ? DETECT.parse(input.value) : null;
        try {
          if (!report) throw new Error('not a report');
          showReport(report);
        } catch {
          // This is what Command Prompt prints when given PowerShell lines.
          error.textContent = t(/is not recognized/i.test(input.value) ? 'detectWrongShell' : 'detectBadPaste');
        }
      },
    }, t('detectRead')));
}

$('#detect-btn').addEventListener('click', async () => {
  showDetector(el('p', {}, t('detectWorking')));
  let report = null;
  try {
    const res = await fetch('/api/detect', { headers: { 'X-Misuri': 'detect' } });
    if (res.ok) report = DETECT.parse(await res.text());
  } catch { /* fall back to the copy and paste steps */ }
  if (!detector.open) return;
  if (report) showReport(report);
  else showManual();
});
detector.addEventListener('click', (e) => { if (e.target === detector) detector.close(); });

/* ---------- Website settings (theme and language) ---------- */
const prefsButton = $('#prefs-btn');
const prefs = $('#prefs');

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  store.set('theme', theme);
}

/** One radio group inside the settings menu. */
const prefGroup = (title, name, current, options, onPick) => el('fieldset', {}, el('legend', {}, title),
  options.map(([value, text, lang]) => el('label', {},
    el('input', { type: 'radio', name, value, checked: value === current, onchange: () => onPick(value) }),
    el('span', { lang }, text))));

/** Applies a language to the whole page, then rebuilds the settings menu. */
function applyLanguage(code) {
  // The open panel is written in the old language, so close it.
  if (picker.open) picker.close();
  const lang = setLanguage(code);
  document.documentElement.lang = lang;
  prefsButton.title = t('settings');
  prefsButton.setAttribute('aria-label', t('settings'));
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  prefs.replaceChildren(
    el('h3', {}, t('settings')),
    prefGroup(t('theme'), 'theme', document.documentElement.dataset.theme,
      [['dark', `🌙 ${t('dark')}`], ['light', `☀️ ${t('light')}`]], setTheme),
    prefGroup(t('language'), 'language', lang, LANGUAGES.map((l) => [l.code, l.name, l.code]), (picked) => {
      store.set('language', picked);
      applyLanguage(picked);
      $(`input[value="${picked}"]`, prefs).focus();
    }));
  render();
}

function showPrefs(open) {
  prefs.hidden = !open;
  prefsButton.setAttribute('aria-expanded', String(open));
}
prefsButton.addEventListener('click', () => showPrefs(prefs.hidden));
document.addEventListener('pointerdown', (e) => {
  if (!prefs.hidden && !prefs.contains(e.target) && !prefsButton.contains(e.target)) showPrefs(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !prefs.hidden) { showPrefs(false); prefsButton.focus(); }
});

window.addEventListener('hashchange', () => {
  const shared = fromHash(location.hash);
  if (shared) { build = shared; store.set('build', build); render(); }
});

// The 3D view sticks just below the header, whose height depends on the screen and language.
new ResizeObserver(([entry]) => {
  document.documentElement.style.setProperty('--header', `${entry.target.offsetHeight}px`);
}).observe($('header.top'));

$('#year').textContent = new Date().getFullYear();
$('#to-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
if (fromHash(location.hash)) store.set('build', build);
setTheme(store.get('theme', 'dark'));
applyLanguage(store.get('language', 'en'));
