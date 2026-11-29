'use strict';
/*
 * The 3D system unit. Built with CSS 3D transforms, so it needs no library.
 * Coordinates: x to the right, y downwards, z towards the viewer. The motherboard
 * tray is at the back; the rear of the PC is on the left and its front on the right.
 */
(function (root) {
  const SVG = 'http://www.w3.org/2000/svg';
  const CASE_SIZES = { itx: [330, 340, 180], matx: [360, 390, 180], budget: [400, 440, 190], airflow: [430, 450, 190], full: [460, 500, 200] };
  const BOARD_SIZES = { ITX: [200, 200], mATX: [258, 258], ATX: [258, 305] };
  const LEFT = ['cpu', 'cooler', 'board', 'psu'];
  const START = { x: -12, y: 24 };

  const div = (className, text) => {
    const node = document.createElement('div');
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const move = (x, y, z, extra = '') => `translate3d(${x}px, ${y}px, ${z}px) ${extra}`;

  /** A flat panel centred on its own position. */
  function plane(w, h, transform, className) {
    const node = div(`face ${className}`);
    Object.assign(node.style, { width: `${w}px`, height: `${h}px`, left: `${-w / 2}px`, top: `${-h / 2}px`, transform });
    return node;
  }

  const fans = (count, vertical) => {
    const row = div(`fans${vertical ? ' vertical' : ''}`);
    for (let i = 0; i < count; i++) {
      const fan = div('fan');
      fan.append(div('blades'));
      row.append(fan);
    }
    return row;
  };

  const shortName = (name) => name.replace(/^(NVIDIA GeForce|AMD Radeon|Intel Arc) /, '').replace(/ \(.*\)$/, '');

  /**
   * Gives every card a height as close to its part as possible, keeping the
   * order (so lines never cross) and a minimum gap between cards.
   */
  function stack(items, height, gap = 10, edge = 10) {
    let floor = edge;
    for (const item of items) {
      item.top = Math.max(floor, item.y - item.h / 2);
      floor = item.top + item.h + gap;
    }
    let ceiling = height - edge;
    for (const item of [...items].reverse()) {
      item.top = Math.max(edge, Math.min(item.top, ceiling - item.h));
      ceiling = item.top - gap;
    }
    return items;
  }

  const shape = (tag, attributes) => {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  };

  function create(container, { onPick, labelFor, titleFor }) {
    const view = div('viewport');
    view.tabIndex = 0;
    const scene = div('scene');
    const lines = document.createElementNS(SVG, 'svg');
    lines.setAttribute('class', 'leaders');
    lines.setAttribute('aria-hidden', 'true');
    const overlay = div('overlay');
    const legend = div('legend');
    view.append(scene, lines, overlay);
    container.append(view, legend);

    const angle = { ...START };
    let size = CASE_SIZES.budget;
    let anchors = {};
    let labels = {};
    let showLabels = true;
    let hot = null;
    let seen = null;
    let frame = 0;

    /** Places the camera, then moves every label and leader line to match. */
    function layout() {
      cancelAnimationFrame(frame);
      frame = 0;
      const width = view.clientWidth;
      const height = view.clientHeight;
      if (!width) return;
      const compact = width < 540;
      container.classList.toggle('compact', compact);
      container.classList.toggle('no-labels', !showLabels);
      const labelWidth = compact || !showLabels ? 0 : Math.round(Math.min(214, Math.max(140, width * 0.235)));
      container.classList.toggle('tight', labelWidth > 0 && labelWidth < 164);
      const [w, h, d] = size;
      const scale = Math.min((width - 2 * labelWidth + (labelWidth ? 24 : -24)) / (w + d * 0.45), (height - 40) / (h + d * 0.3), 1.7);
      scene.style.transform = `scale3d(${scale}, ${scale}, ${scale}) rotateX(${angle.x}deg) rotateY(${angle.y}deg)`;

      const frameRect = view.getBoundingClientRect();
      const points = Object.entries(anchors).map(([category, node]) => {
        const rect = node.getBoundingClientRect();
        return { category, x: rect.left - frameRect.left, y: rect.top - frameRect.top };
      });
      lines.setAttribute('viewBox', `0 0 ${width} ${height}`);
      lines.replaceChildren();
      for (const side of ['left', 'right']) {
        const mine = points.filter((p) => LEFT.includes(p.category) === (side === 'left')).sort((a, b) => a.y - b.y);
        if (compact) {
          // Small screens get numbered pins; the names are listed underneath.
          for (const p of mine) Object.assign(labels[p.category].pin.style, { left: `${p.x}px`, top: `${p.y}px` });
          continue;
        }
        if (!showLabels) continue;
        for (const item of mine) {
          const { card } = labels[item.category];
          card.style.width = `${labelWidth - 12}px`;
          item.h = card.offsetHeight;
        }
        const direction = side === 'left' ? 1 : -1;
        for (const { category, x, y, top, h } of stack(mine, height)) {
          const label = labels[category];
          label.card.style.top = `${top}px`;
          const startX = side === 'left' ? labelWidth - 2 : width - labelWidth + 2;
          const startY = top + h / 2;
          // A short level run, then a 45 degree bend into the part.
          const reach = Math.max(0, (x - startX) * direction);
          const bend = Math.min(Math.abs(y - startY), Math.max(0, reach - 14));
          const elbow = x - direction * bend;
          const path = `M${startX} ${startY} H${elbow} L${x} ${y}`;
          const group = shape('g', { class: `leader ${label.state}${category === hot ? ' hot' : ''}` });
          group.append(
            shape('path', { d: path, class: 'shadow' }),
            shape('path', { d: path, class: 'line' }),
            shape('circle', { cx: startX, cy: startY, r: 2.5, class: 'start' }),
            shape('circle', { cx: x, cy: y, r: 8, class: 'ring' }),
            shape('circle', { cx: x, cy: y, r: 3, class: 'dot' }),
          );
          lines.append(group);
        }
      }
    }
    const queue = () => { frame ||= requestAnimationFrame(layout); };

    /* ---------- Rotation and clicking ---------- */
    let drag = null;
    let dragged = false;
    const turn = (x, y) => {
      angle.x = Math.max(-40, Math.min(10, x));
      angle.y = Math.max(-55, Math.min(55, y));
      queue();
    };
    view.addEventListener('pointerdown', (e) => {
      dragged = false;
      if (e.button === 0 && !e.target.closest('button')) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: { ...angle } };
    });
    view.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      if (!dragged) view.setPointerCapture(e.pointerId);
      dragged = true;
      turn(drag.from.x - dy * 0.25, drag.from.y + dx * 0.35);
    });
    for (const type of ['pointerup', 'pointercancel']) view.addEventListener(type, () => { drag = null; });
    view.addEventListener('click', (e) => {
      const target = e.target.closest('[data-cat]');
      if (!dragged && target) onPick(target.dataset.cat);
      // A later keyboard press on a label has no pointer events to clear this.
      dragged = false;
    });
    legend.addEventListener('click', (e) => {
      const target = e.target.closest('[data-cat]');
      if (target) onPick(target.dataset.cat);
    });
    view.addEventListener('keydown', (e) => {
      const steps = { ArrowLeft: [0, -8], ArrowRight: [0, 8], ArrowUp: [-5, 0], ArrowDown: [5, 0] }[e.key];
      if (!steps || e.target !== view) return;
      e.preventDefault();
      turn(angle.x + steps[0], angle.y + steps[1]);
    });
    new ResizeObserver(queue).observe(view);

    /* ---------- Building the model ---------- */
    function build(parts, states) {
      scene.replaceChildren();
      anchors = {};
      const ids = {};
      for (const c of Object.keys(states)) ids[c] = [].concat(parts[c] || []).map((p) => p.id).join();

      size = CASE_SIZES[parts.case?.id] || CASE_SIZES.budget;
      const [W, H, D] = size;
      const L = -W / 2;
      const T = -H / 2;
      const back = -D / 2;

      /** Adds a box. `faces` gives a class name (or content) for the visible sides. */
      function box(category, { x, y, z, w, h, d, kind, front, anchor }) {
        const obj = div(`obj ${kind} ${states[category]}`);
        obj.dataset.cat = category;
        obj.style.transform = move(x, y, z);
        obj.title = titleFor(category);
        const inner = div('inner');
        if (seen && ids[category] && seen[category] !== ids[category]) {
          inner.classList.add('drop');
          inner.addEventListener('animationend', queue, { once: true });
        }
        const sides = [
          [w, h, `translateZ(${d / 2}px)`, 'front'],
          [w, h, `rotateY(180deg) translateZ(${d / 2}px)`, 'rear'],
          [d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, 'left'],
          [d, h, `rotateY(90deg) translateZ(${w / 2}px)`, 'right'],
          [w, d, `rotateX(90deg) translateZ(${h / 2}px)`, 'top'],
          [w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, 'bottom'],
        ];
        for (const [fw, fh, transform, side] of sides) {
          const face = plane(fw, fh, transform, side);
          if (side === 'front' && front) face.append(...[].concat(front));
          inner.append(face);
        }
        obj.append(inner);
        if (anchor) {
          const point = div('anchor');
          point.style.transform = move(anchor[0] * w, anchor[1] * h, d / 2 + 1);
          inner.append(point);
          anchors[category] = point;
        }
        scene.append(obj);
        return obj;
      }
      const ghost = (category, options) => box(category, { ...options, kind: `ghost ghost-${category}`, front: div('plus', '+') });

      // Case: floor, back tray, front wall and a mostly open top and rear.
      const shell = div(`shell ${parts.case ? 'built' : 'empty'} ${states.case} case-${parts.case?.id || 'none'}`);
      shell.dataset.cat = 'case';
      shell.title = titleFor('case');
      shell.append(
        plane(W, H, move(0, 0, back), 'tray'),
        plane(W, D, move(0, H / 2, 0, 'rotateX(90deg)'), 'floor'),
        plane(W, D, move(0, T, 0, 'rotateX(90deg)'), 'roof'),
        plane(D, H, move(W / 2, 0, 0, 'rotateY(90deg)'), 'wall-front'),
        plane(D, H, move(L, 0, 0, 'rotateY(90deg)'), 'wall-rear'),
        plane(W, H, move(0, 0, -back), 'glass'),
      );
      const casePoint = div('anchor');
      casePoint.style.transform = move(W / 2 - 4, T + 14, -back);
      shell.append(casePoint);
      anchors.case = casePoint;
      if (parts.case) {
        const wall = plane(D - 24, H - 40, move(W / 2 - 3, 0, 0, 'rotateY(-90deg)'), 'front-fans');
        wall.append(fans(parts.case.id === 'itx' ? 2 : 3, true));
        shell.append(wall);
      }
      scene.append(shell);

      // Motherboard
      const [bw, bh] = BOARD_SIZES[parts.board?.size] || BOARD_SIZES[parts.case?.id === 'itx' ? 'ITX' : parts.case?.id === 'matx' ? 'mATX' : 'ATX'];
      const bx = L + 14;
      const by = T + 20;
      const surface = back + 10;
      const boardBox = { x: bx + bw / 2, y: by + bh / 2, z: back + 6, w: bw, h: bh, d: 6, anchor: [-0.4, 0.38] };
      if (parts.board) {
        const art = div('pcb-art');
        art.append(div('heatsink io'), div('socket'), div('heatsink chipset'), div('pcie s1'), div('pcie s2'), div('pcb-name', parts.board.chipset));
        box('board', { ...boardBox, kind: 'board', front: art });
      } else ghost('board', boardBox);

      // Processor
      const cx = bx + bw * 0.43;
      const cy = by + bh * 0.27;
      const cpuBox = { x: cx, y: cy, z: surface + 4, w: 58, h: 58, d: 7, anchor: [-0.42, -0.36] };
      if (parts.cpu) {
        const maker = parts.cpu.name.startsWith('AMD') ? 'amd' : 'intel';
        box('cpu', { ...cpuBox, kind: `cpu ${maker}`, front: div('chip-name', maker === 'amd' ? 'RYZEN' : 'INTEL') });
      } else ghost('cpu', cpuBox);

      // Cooler
      const cooler = parts.cooler;
      if (cooler?.radiator) {
        const rw = Math.min(cooler.radiator * 0.82, W - 28);
        const rx = Math.min(L + W / 2 + 12, W / 2 - rw / 2 - 14);
        const count = Math.max(1, Math.round(cooler.radiator / (cooler.radiator % 140 ? 120 : 140)));
        box('cooler', { x: rx, y: T + 22, z: 10, w: rw, h: 30, d: 90, kind: 'radiator', front: div('fins') });
        const underside = plane(rw, 84, move(rx, T + 39, 10, 'rotateX(-90deg)'), 'rad-fans');
        underside.append(fans(count));
        underside.dataset.cat = 'cooler';
        scene.append(underside);
        const tubeHeight = Math.max(20, cy - 20 - (T + 36));
        for (const offset of [-12, 12]) {
          box('cooler', { x: cx + offset, y: cy - 20 - tubeHeight / 2, z: surface + 26, w: 7, h: tubeHeight, d: 7, kind: 'tube' });
        }
        const ring = div('pump-ring');
        box('cooler', { x: cx, y: cy, z: surface + 22, w: 58, h: 58, d: 28, kind: 'pump', front: ring, anchor: [-0.4, 0.3] });
      } else if (cooler) {
        const tower = cooler.id === 'tower' || cooler.id === 'dual';
        const [cw, ch, cd] = cooler.id === 'dual' ? [128, 112, 90] : tower ? [96, 108, 88] : cooler.id === 'low' ? [94, 94, 36] : [82, 82, 32];
        box('cooler', { x: cx, y: cy, z: surface + 8 + cd / 2, w: cw, h: ch, d: cd, kind: tower ? 'tower' : 'flat-cooler', front: fans(cooler.id === 'dual' ? 2 : 1), anchor: [-0.42, 0.34] });
      } else if (parts.cpu) {
        ghost('cooler', { x: cx, y: cy, z: surface + 40, w: 80, h: 80, d: 56, anchor: [-0.42, 0.34] });
      } else {
        // Without a processor, keep clear of its slot so both stay clickable.
        ghost('cooler', { x: cx + 60, y: T + 24, z: 20, w: 150, h: 26, d: 70, anchor: [-0.42, 0] });
      }

      // Memory
      const sticks = parts.ram?.sticks || 2;
      const rh = Math.min(130, bh * 0.46);
      const ramX = (i) => Math.min(cx + 74, bx + bw - 12 - (sticks - 1) * 13) + i * 13;
      for (let i = 0; i < sticks; i++) {
        const options = { x: ramX(i), y: cy + 4, z: surface + 18, w: 8, h: rh, d: 34, anchor: i === sticks - 1 ? [0.3, -0.22] : null };
        if (parts.ram) box('ram', { ...options, kind: 'ram' });
        else ghost('ram', options);
      }

      // Graphics card
      const gpuY = by + bh * 0.68;
      if (parts.gpu) {
        const length = parts.gpu.length * 0.84;
        const brand = parts.gpu.name.split(' ')[0].toLowerCase();
        box('gpu', {
          x: bx + 2 + length / 2, y: gpuY, z: surface + 50, w: length, h: 66, d: 100, kind: `gpu ${brand}`,
          front: [fans(parts.gpu.length >= 280 ? 3 : parts.gpu.length >= 200 ? 2 : 1), div('gpu-name', shortName(parts.gpu.name))],
          anchor: [0.44, 0],
        });
      } else {
        ghost('gpu', { x: bx + 2 + 90, y: gpuY, z: surface + 40, w: 180, h: 44, d: 70, anchor: [0.4, 0] });
      }

      // Storage: M.2 sticks on the board, larger drives in the bay by the front.
      const m2Spots = [0.52, 0.86, 0.95, 0.08];
      let m2 = 0;
      let bay = 0;
      let first = true;
      for (const drive of parts.storage) {
        const anchor = first ? [0.42, 0] : null;
        first = false;
        if (drive.type === 'm2') {
          box('storage', { x: cx - 6, y: by + bh * m2Spots[m2++ % 4], z: surface + 3, w: 76, h: 13, d: 5, kind: 'm2', anchor });
        } else {
          box('storage', {
            x: W / 2 - 66, y: H / 2 - 16 - bay++ * 28, z: 6, w: 96, h: 22, d: D * 0.55, kind: 'drive',
            front: div('drive-name', drive.type === 'hdd' ? 'HDD' : 'SSD'), anchor,
          });
        }
      }
      if (!parts.storage.length) ghost('storage', { x: W / 2 - 66, y: H / 2 - 30, z: 6, w: 96, h: 34, d: 70, anchor: [0, 0] });

      // Power supply
      const psuBox = { x: L + 80, y: H / 2 - 40, z: -6, w: 140, h: 70, d: D - 36, anchor: [-0.36, -0.1] };
      if (parts.psu) {
        box('psu', { ...psuBox, w: parts.psu.form === 'SFX' ? 108 : 140, kind: 'psu', front: [div('psu-watts', `${parts.psu.watts}W`), div('psu-form', parts.psu.form)] });
      } else ghost('psu', psuBox);

      seen = ids;
    }

    function drawLabels(parts, states) {
      overlay.replaceChildren();
      legend.replaceChildren();
      labels = {};
      Object.keys(anchors)
        .sort((a, b) => Object.keys(states).indexOf(a) - Object.keys(states).indexOf(b))
        .forEach((category, i) => {
          const { title, text, detail, icon } = labelFor(category, parts);
          const state = states[category];
          const content = (tag, className) => {
            const node = document.createElement(tag);
            node.type = 'button';
            node.className = `${className} ${state}`;
            node.dataset.cat = category;
            return node;
          };
          const side = LEFT.includes(category) ? 'left' : 'right';
          const card = content('button', `tag ${side}`);
          const badge = div('tag-icon');
          badge.append(icon);
          const words = div('tag-words');
          words.append(div('tag-title', title), div('tag-text', text));
          if (detail) words.append(div('tag-detail', detail));
          card.append(badge, words);
          card.title = `${title}: ${text}`;
          card.addEventListener('pointerenter', () => highlight(category));
          card.addEventListener('pointerleave', () => highlight(null));
          const pin = content('button', 'pin');
          pin.textContent = i + 1;
          pin.setAttribute('aria-label', `${title}: ${text}`);
          overlay.append(card, pin);
          const row = content('button', 'legend-row');
          const number = div('legend-number', String(i + 1));
          const body = div('');
          body.append(div('tag-title', title), div('tag-text', text));
          row.append(number, body);
          legend.append(row);
          labels[category] = { card, pin, state };
        });
    }

    function highlight(category) {
      hot = category;
      for (const node of container.querySelectorAll('[data-cat]')) node.classList.toggle('hot', node.dataset.cat === category);
      queue();
    }

    return {
      /** states: category -> 'empty' | 'ok' | 'warn' | 'error'. powered: fans spin and lights come on. */
      update(parts, states, powered) {
        build(parts, states);
        drawLabels(parts, states);
        container.classList.toggle('powered', powered);
        layout();
      },
      highlight,
      reset() { turn(START.x, START.y); },
      toggleLabels() { showLabels = !showLabels; layout(); return showLabels; },
    };
  }

  root.SCENE = { create };
})(this);
