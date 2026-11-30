'use strict';
/*
 * The downloadable PDF of a build. Each page is drawn on a canvas, so every
 * language prints correctly with the device's fonts, then wrapped into a PDF.
 * No library is used.
 */
(function (root) {
  const PAGE = { width: 595, height: 842, margin: 40, top: 90, bottom: 780 }; // A4 in points
  const SCALE = 2.5;
  const FONT = '"Segoe UI", system-ui, "Yu Gothic UI", "Malgun Gothic", "Microsoft YaHei", sans-serif';
  const INK = '#171a29';
  const GREY = '#5f667f';
  const LINE = '#dde0ee';
  const TONES = { ok: '#15803d', warnings: '#b45309', errors: '#c81e1e', incomplete: '#2563eb', error: '#c81e1e', warn: '#b45309', info: '#2563eb', excellent: '#15803d', smooth: '#15803d', playable: '#b45309', low: '#b45309', no: '#c81e1e' };

  /* ---------- PDF file ---------- */
  /** pages: [{ jpeg: Uint8Array, width, height, links: [{ x, y, w, h, url }] }] -> Uint8Array */
  function buildPdf(pages) {
    const encoder = new TextEncoder();
    const chunks = [];
    const offsets = [];
    let length = 0;
    const write = (data) => {
      const bytes = typeof data === 'string' ? encoder.encode(data) : data;
      chunks.push(bytes);
      length += bytes.length;
    };
    const object = (id, body, stream) => {
      offsets[id] = length;
      write(`${id} 0 obj\n${body}`);
      if (stream) {
        write('\nstream\n');
        write(stream);
        write('\nendstream');
      }
      write('\nendobj\n');
    };
    // Parentheses and backslashes would end a PDF string early.
    const text = (value) => String(value).replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, '');

    write('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
    let next = 3;
    const kids = [];
    for (const page of pages) {
      const [pageId, contentId, imageId] = [next++, next++, next++];
      const links = (page.links || []).map((link) => ({ ...link, id: next++ }));
      kids.push(`${pageId} 0 R`);
      object(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /XObject << /Im ${imageId} 0 R >> >> /Contents ${contentId} 0 R /Annots [${links.map((l) => `${l.id} 0 R`).join(' ')}] >>`);
      const draw = `q ${PAGE.width} 0 0 ${PAGE.height} 0 0 cm /Im Do Q`;
      object(contentId, `<< /Length ${draw.length} >>`, draw);
      object(imageId, `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>`, page.jpeg);
      for (const l of links) {
        // PDF measures from the bottom of the page.
        const rect = [l.x, PAGE.height - l.y - l.h, l.x + l.w, PAGE.height - l.y].map((n) => n.toFixed(1)).join(' ');
        object(l.id, `<< /Type /Annot /Subtype /Link /Rect [${rect}] /Border [0 0 0] /A << /S /URI /URI (${text(l.url)}) >> >>`);
      }
    }
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${kids.join(' ')}] >>`);
    const info = next++;
    object(info, '<< /Title (Misuri PC build) /Creator (Misuri PC Builder) >>');

    const table = length;
    write(`xref\n0 ${next}\n0000000000 65535 f \n`);
    for (let id = 1; id < next; id++) write(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    write(`trailer\n<< /Size ${next} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${table}\n%%EOF\n`);

    const file = new Uint8Array(length);
    let position = 0;
    for (const chunk of chunks) {
      file.set(chunk, position);
      position += chunk.length;
    }
    return file;
  }

  /* ---------- Drawing ---------- */
  /**
   * model: { title, date, logo, site, siteName, promo, disclaimer,
   *   status: { level, text, note }, parts: { headings, rows: [{ type, name, specs }], total },
   *   checks: { heading, empty, rows: [{ level, label, text }] },
   *   performance: { heading, message } or { heading, tier, note, columns, rows: [{ name, games, cells }], footnote },
   *   power: { heading, lines }, link: { label, url } }
   */
  function create(model) {
    const pages = [];
    let ctx;
    let canvas;
    let links;
    let y = 0;
    const left = PAGE.margin;
    const right = PAGE.width - PAGE.margin;
    const wide = right - left;

    const font = (size, weight = 400) => { ctx.font = `${weight} ${size}px ${FONT}`; };

    /** Splits text into lines. Chinese and Japanese may break between any characters. */
    function wrap(value, width) {
      const tokens = String(value).match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+\s*|\s+/g) || [];
      const lines = [''];
      for (const token of tokens) {
        const last = lines.length - 1;
        if (ctx.measureText(lines[last] + token.trimEnd()).width <= width) lines[last] += token;
        else if (ctx.measureText(token.trimEnd()).width <= width) lines.push(token);
        else {
          // A single long word, such as a link, is broken by character.
          for (const letter of token) {
            const end = lines.length - 1;
            if (ctx.measureText(lines[end] + letter).width <= width) lines[end] += letter;
            else lines.push(letter);
          }
        }
      }
      return lines.map((line) => line.trimEnd()).filter(Boolean);
    }

    function write(lines, x, top, size, { weight = 400, color = INK, leading = 1.38, align = 'left' } = {}) {
      font(size, weight);
      ctx.fillStyle = color;
      ctx.textAlign = align;
      lines.forEach((line, i) => ctx.fillText(line, x, top + size + i * size * leading));
      ctx.textAlign = 'left';
      return lines.length * size * leading;
    }
    const measure = (value, width, size, weight = 400) => { font(size, weight); return wrap(value, width); };

    const rule = (top, color = LINE) => { ctx.fillStyle = color; ctx.fillRect(left, top, wide, 0.8); };
    const fill = (x, top, w, h, color, radius = 6) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, top, w, h, radius);
      ctx.fill();
    };

    function header() {
      if (model.logo) ctx.drawImage(model.logo, left, 28, 40, 40);
      write(['Misuri'], left + 50, 28, 20, { weight: 800 });
      write(['PC BUILDER'], left + 50, 53, 8.5, { weight: 700, color: GREY });
      write([model.title], right, 31, 14, { weight: 700, align: 'right' });
      write([model.date], right, 53, 9, { color: GREY, align: 'right' });
      const gradient = ctx.createLinearGradient(left, 0, right, 0);
      gradient.addColorStop(0, '#8b5cf6');
      gradient.addColorStop(1, '#2563eb');
      fill(left, 78, wide, 3, gradient, 1.5);
    }

    function newPage() {
      canvas = document.createElement('canvas');
      canvas.width = Math.round(PAGE.width * SCALE);
      canvas.height = Math.round(PAGE.height * SCALE);
      ctx = canvas.getContext('2d');
      ctx.scale(SCALE, SCALE);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, PAGE.width, PAGE.height);
      links = [];
      pages.push({ canvas, links });
      header();
      y = PAGE.top;
    }
    const room = (height) => { if (y + height > PAGE.bottom) newPage(); };
    const heading = (value, following = 40) => {
      room(22 + following);
      y += 4;
      y += write([value.toUpperCase()], left, y, 10, { weight: 800, color: '#6d28d9' }) + 2;
      rule(y);
      y += 4;
    };

    newPage();

    // Compatibility result
    const tone = TONES[model.status.level];
    const note = model.status.note ? measure(model.status.note, wide - 28, 9) : [];
    const boxHeight = 30 + note.length * 12.5;
    fill(left, y, wide, boxHeight, '#f3f4fb');
    fill(left, y, 4, boxHeight, tone, 2);
    write([model.status.text], left + 15, y + 6, 12.5, { weight: 800, color: tone });
    write(note, left + 15, y + 25, 9, { color: GREY });
    y += boxHeight + 6;

    // Parts, with room for the store to write prices
    const [typeHeading, partHeading, priceHeading] = model.parts.headings;
    const columns = { type: left, part: left + 112, price: right - 112 };
    heading(model.parts.heading, 60);
    write([typeHeading], columns.type, y, 8.5, { weight: 700, color: GREY });
    write([partHeading], columns.part, y, 8.5, { weight: 700, color: GREY });
    write([priceHeading], right, y, 8.5, { weight: 700, color: GREY, align: 'right' });
    y += 16;
    for (const row of model.parts.rows) {
      const type = measure(row.type, 102, 9, 700);
      const name = measure(row.name, columns.price - columns.part - 12, 10.5, 700);
      const specs = row.specs ? measure(row.specs, columns.price - columns.part - 12, 8.5) : [];
      const sourceSpace = columns.price - columns.part - 12;
      let source = row.source?.label || '';
      if (source) {
        // A long address is shortened on paper; the link still opens it in full.
        font(8.5);
        if (ctx.measureText(source).width > sourceSpace) {
          while (source.length > 1 && ctx.measureText(`${source}…`).width > sourceSpace) source = source.slice(0, -1);
          source += '…';
        }
      }
      const height = Math.max(type.length * 12.4, name.length * 14.5 + specs.length * 11.7 + (source ? 12 : 0), (row.price?.length || 0) * 13.5) + 4;
      room(height);
      write(type, columns.type, y + 2, 9, { weight: 700, color: GREY });
      const used = write(name, columns.part, y, 10.5, { weight: 700 });
      const specsHeight = write(specs, columns.part, y + used + 1, 8.5, { color: GREY });
      if (source) {
        const top = y + used + 1 + specsHeight;
        write([source], columns.part, top, 8.5, { color: '#2563eb' });
        links.push({ x: columns.part, y: top, w: sourceSpace, h: 12, url: row.source.url });
      }
      if (row.price) write(row.price, right, y, 9.5, { weight: 700, align: 'right' });
      else {
        // Left blank for the store to fill in.
        ctx.fillStyle = '#9aa0b8';
        ctx.fillRect(right - 84, y + 15, 84, 0.7);
      }
      y += height;
      rule(y - 3);
    }
    const sum = model.parts.totalPrice;
    room(sum ? 12 + sum.length * 15 : 26);
    write([model.parts.total], columns.price - 4, y + 4, 11, { weight: 800, align: 'right' });
    if (sum) y += Math.max(24, write(sum, right, y + 4, 11, { weight: 800, color: '#6d28d9', align: 'right' }) + 9);
    else {
      ctx.fillStyle = INK;
      ctx.fillRect(right - 84, y + 18, 84, 1);
      y += 24;
    }
    if (model.parts.priceNote) {
      const note = measure(model.parts.priceNote, wide, 8);
      room(note.length * 11);
      y += write(note, left, y, 8, { color: GREY });
    }

    // Problems and notes
    heading(model.checks.heading);
    if (!model.checks.rows.length) y += write([model.checks.empty], left, y, 9.5, { color: GREY });
    for (const check of model.checks.rows) {
      const lines = measure(`${check.label}: ${check.text}`, wide - 16, 9.5);
      room(lines.length * 13.2 + 3);
      fill(left + 1, y + 5, 6, 6, TONES[check.level], 3);
      y += write(lines, left + 14, y, 9.5, { color: check.level === 'info' ? INK : TONES[check.level] }) + 3;
    }

    // Gaming performance
    const perf = model.performance;
    heading(perf.heading, 110);
    if (perf.message) y += write(measure(perf.message, wide, 10), left, y, 10, { color: GREY });
    else {
      font(13, 800);
      const tierWidth = ctx.measureText(perf.tier).width + 12;
      write([perf.tier], left, y, 13, { weight: 800, color: '#6d28d9' });
      // The note sits beside the tier when it fits, otherwise below it.
      const beside = measure(perf.note, wide - tierWidth, 9).length === 1;
      if (!beside) y += 18;
      y += Math.max(18, write(measure(perf.note, beside ? wide - tierWidth : wide, 9), left + (beside ? tierWidth : 0), y + (beside ? 4 : 0), 9, { color: GREY })) + 3;
      const first = 180;
      const cell = (wide - first) / perf.columns.length;
      perf.columns.forEach((column, i) => write([column], left + first + cell * i + cell / 2, y, 9.5, { weight: 800, align: 'center' }));
      y += 17;
      rule(y - 2);
      for (const row of perf.rows) {
        const games = measure(row.games, first - 12, 8);
        const height = Math.max(31, 15 + games.length * 11) + 4;
        room(height);
        write([row.name], left, y + 2, 10, { weight: 700 });
        write(games, left, y + 17, 8, { color: GREY });
        row.cells.forEach((value, i) => {
          const x = left + first + cell * i + cell / 2;
          write([value.fps], x, y + 4, 10.5, { weight: 800, align: 'center' });
          write([value.verdict], x, y + 20, 8.5, { weight: 700, color: TONES[value.level], align: 'center' });
        });
        y += height;
        rule(y - 3);
      }
      const footnote = measure(perf.footnote, wide, 8);
      room(footnote.length * 11);
      y += write(footnote, left, y + 1, 8, { color: GREY });
    }

    // Power
    heading(model.power.heading);
    const power = measure(model.power.lines.join('   ·   '), wide, 9.5);
    room(power.length * 13.2);
    y += write(power, left, y, 9.5);

    // Link that reopens the same build
    const address = measure(model.link.url, wide, 8.5);
    room(22 + address.length * 11.7);
    y += 6;
    y += write([model.link.label], left, y, 9.5, { weight: 800, color: '#6d28d9' });
    const linkHeight = write(address, left, y, 8.5, { color: '#2563eb' });
    links.push({ x: left, y: y - 14, w: wide, h: linkHeight + 17, url: model.link.url });
    y += linkHeight;

    // Footer on every page, once the page count is known.
    pages.forEach((page, index) => {
      ctx = page.canvas.getContext('2d');
      rule(786);
      write([`${model.promo} ${model.siteName}`], left, 793, 10, { weight: 800, color: '#6d28d9' });
      page.links.push({ x: left, y: 793, w: wide - 50, h: 15, url: model.site });
      font(7.5);
      write(wrap(model.disclaimer, wide - 50).slice(0, 2), left, 809, 7.5, { color: GREY });
      write([`${index + 1} / ${pages.length}`], right, 793, 9, { color: GREY, align: 'right' });
    });

    return buildPdf(pages.map((page) => ({
      jpeg: Uint8Array.from(atob(page.canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), (c) => c.charCodeAt(0)),
      width: page.canvas.width,
      height: page.canvas.height,
      links: page.links,
    })));
  }

  const REPORT = { create, buildPdf };
  if (typeof module === 'object') module.exports = REPORT;
  else root.REPORT = REPORT;
})(this);
