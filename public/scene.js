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

  const shape = (tag, attributes = {}, ...children) => {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  };

  /* ---------- Building blocks ---------- */
  /** A flat panel centred on its own position. */
  function plane(w, h, transform, className) {
    const node = div(`face ${className}`);
    Object.assign(node.style, { width: `${w}px`, height: `${h}px`, left: `${-w / 2}px`, top: `${-h / 2}px`, transform });
    return node;
  }

  /** A flat panel facing the viewer, added to `parent`. */
  function flat(parent, className, x, y, z, w, h, ...children) {
    const node = plane(w, h, move(x, y, z), className);
    node.dataset.box = [x, y, z, w, h, 0].join();
    node.append(...children);
    parent.append(node);
    return node;
  }

  /**
   * A solid block. Content can be put on any visible side. The back is left out
   * because the camera never turns far enough to see it.
   */
  function block(parent, className, x, y, z, w, h, d, content = {}) {
    const node = div(`block ${className}`);
    node.style.transform = move(x, y, z);
    node.dataset.box = [x, y, z, w, h, d].join();
    const sides = {
      front: [w, h, `translateZ(${d / 2}px)`],
      left: [d, h, `rotateY(-90deg) translateZ(${w / 2}px)`],
      right: [d, h, `rotateY(90deg) translateZ(${w / 2}px)`],
      top: [w, d, `rotateX(90deg) translateZ(${h / 2}px)`],
      bottom: [w, d, `rotateX(-90deg) translateZ(${h / 2}px)`],
    };
    for (const [side, [fw, fh, transform]] of Object.entries(sides)) {
      const face = plane(fw, fh, transform, side);
      if (content[side]) face.append(...[].concat(content[side]));
      node.append(face);
    }
    parent.append(node);
    return node;
  }

  const BLADE = 'M-3 -11 C 4 -22 6 -34 -4 -43 C 17 -45 33 -30 12 -7 C 8 -10 2 -12 -3 -11 Z';

  /** A fan drawn as vectors: frame, light ring, curved blades and hub. */
  function fan(size, { frame = true, className = '' } = {}) {
    const rotor = shape('g', { class: 'rotor' });
    for (let i = 0; i < 9; i++) rotor.append(shape('path', { d: BLADE, class: 'blade', transform: `rotate(${i * 40})` }));
    const svg = shape('svg', { viewBox: '-50 -50 100 100', width: size, height: size, class: `fan ${className}` });
    if (frame) {
      svg.append(shape('rect', { x: -50, y: -50, width: 100, height: 100, rx: 11, class: 'fan-frame' }));
      for (const [sx, sy] of [[-42, -42], [42, -42], [-42, 42], [42, 42]]) svg.append(shape('circle', { cx: sx, cy: sy, r: 3.5, class: 'screw' }));
    }
    svg.append(
      shape('circle', { r: 46, class: 'fan-well' }),
      rotor,
      shape('circle', { r: 45.5, class: 'fan-ring' }),
      shape('circle', { r: 13, class: 'hub' }),
      shape('path', { d: 'M-5 4 V-4 L0 1 L5 -4 V4', class: 'hub-mark' }),
    );
    return svg;
  }

  /** A round part such as a hose or sleeved cable, made of short flat segments. */
  function tube(parent, className, points, thickness) {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay, az] = points[i - 1];
      const [bx, by, bz] = points[i];
      const dx = bx - ax;
      const dy = by - ay;
      const dz = bz - az;
      const length = Math.hypot(dx, dy, dz) + thickness * 0.35;
      const yaw = Math.atan2(-dz, dx);
      const pitch = Math.atan2(dy, Math.hypot(dx, dz));
      const along = `${move((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)} rotateY(${yaw}rad) rotateZ(${pitch}rad)`;
      // Two crossed strips look round from every angle.
      parent.append(plane(length, thickness, along, className), plane(length, thickness, `${along} rotateX(90deg)`, className));
    }
  }

  /** Points along a cubic Bezier curve in space. */
  const curve = (a, b, c, d, steps = 12) => Array.from({ length: steps + 1 }, (_, i) => {
    const s = i / steps;
    const r = 1 - s;
    return [0, 1, 2].map((k) => r * r * r * a[k] + 3 * r * r * s * b[k] + 3 * r * s * s * c[k] + s * s * s * d[k]);
  });

  /** Copper traces and solder points printed on the motherboard. */
  function circuitArt(w, h) {
    const svg = shape('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'circuit' });
    for (let i = 0; i < 16; i++) {
      const x = 10 + ((w - 60) * ((i * 37) % 91)) / 100;
      const y = 26 + ((h - 56) * ((i * 53) % 87)) / 100;
      // Each bundle ends inside the board, with room for its bend.
      const room = w - 12 - x - 12;
      const run = Math.max(6, Math.min(18 + ((i * 29) % 60), room * 0.6));
      const tail = Math.max(0, Math.min(run / 2, room - run));
      const dir = i % 2 ? 1 : -1;
      for (let k = 0; k < 3; k++) svg.append(shape('path', { d: `M${x} ${y + k * 4} h${run} l${12} ${12 * dir} h${tail}`, class: 'trace' }));
      svg.append(shape('circle', { cx: x, cy: y, r: 1.8, class: 'via' }));
    }
    for (const [x, y] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8], [w - 8, h / 2]]) {
      svg.append(shape('circle', { cx: x, cy: y, r: 5, class: 'hole' }), shape('circle', { cx: x, cy: y, r: 2.2, class: 'screw' }));
    }
    return svg;
  }

  /** Where the power sockets sit along a graphics card, from its middle; .width and .small describe them. */
  function powerPlugs(card) {
    if (!card.pin8) return Object.assign([], { width: 0 });
    // Founders Edition cards, and plain chips that come with one, use the small 12-pin socket.
    const small = card.plug === '12v' || (card.v12 && !card.maker);
    const count = small ? 1 : Math.min(card.pin8, 3);
    const width = small ? 18 : 24;
    return Object.assign(Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * (width + 4)), { width, small });
  }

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

  /** The middle and size of a part that may be made of several groups. */
  function measure(items) {
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (const item of items) {
      for (const node of item.node.querySelectorAll('[data-box]')) {
        const [x, y, z, w, h, d] = node.dataset.box.split(',').map(Number);
        [[item.x + x, w], [item.y + y, h], [item.z + z, d]].forEach(([middle, length], axis) => {
          low[axis] = Math.min(low[axis], middle - length / 2);
          high[axis] = Math.max(high[axis], middle + length / 2);
        });
      }
    }
    if (low[0] > high[0]) return { center: [0, 0, 0], size: [100, 100, 100] };
    return { center: low.map((v, i) => (v + high[i]) / 2), size: high.map((v, i) => v - low[i]) };
  }

  const calm = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function create(container, { onPick, labelFor, titleFor }) {
    const view = div('viewport');
    view.tabIndex = 0;
    const scene = div('scene');
    const lines = shape('svg', { class: 'leaders', 'aria-hidden': 'true' });
    const overlay = div('overlay');
    const zoomBar = div('zoom');
    const legend = div('legend');
    const veil = div('veil');
    const showcase = div('scene showcase');
    const pivot = div('pivot');
    showcase.append(pivot);
    const nameTag = div('showcase-name');
    view.append(scene, veil, showcase, lines, overlay, nameTag, zoomBar);
    container.append(view, legend);

    const angle = { ...START };
    let size = CASE_SIZES.budget;
    let anchors = {};
    let labels = {};
    let showLabels = true;
    let exploded = false;
    let magnify = 1;
    let spinning = null;
    let hot = null;
    let seen = null;
    let frame = 0;
    let placed = [];
    let wholePc = { center: [0, 0, 0], size: CASE_SIZES.budget };
    let focused = null; // { category, area, angle, fit, zoom, spin, timer }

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
      if (focused) aim();
      const [w, h, d] = size;
      const fit = Math.min((width - 2 * labelWidth + (labelWidth ? 24 : -24)) / (w + d * 0.45), (height - 56) / (h + d * 0.3), 1.7);
      const scale = fit * magnify * (exploded ? 0.78 : 1);
      scene.style.transform = `scale3d(${scale}, ${scale}, ${scale}) rotateX(${angle.x}deg) rotateY(${angle.y}deg)`;

      const frameRect = view.getBoundingClientRect();
      const points = Object.entries(anchors).map(([category, node]) => {
        const rect = node.getBoundingClientRect();
        // When zoomed in, a part can leave the stage; its line stops at the edge.
        const keep = (value, max) => Math.max(6, Math.min(max - 6, value));
        return { category, x: keep(rect.left - frameRect.left, width), y: keep(rect.top - frameRect.top, height) };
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
        for (const { category, x, y, top, h: cardHeight } of stack(mine, height)) {
          const label = labels[category];
          label.card.style.top = `${top}px`;
          const startX = side === 'left' ? labelWidth - 2 : width - labelWidth + 2;
          const startY = top + cardHeight / 2;
          // A short level run, then a 45 degree bend into the part.
          const reach = Math.max(0, (x - startX) * direction);
          const bend = Math.min(Math.abs(y - startY), Math.max(0, reach - 14));
          const elbow = x - direction * bend;
          const path = `M${startX} ${startY} H${elbow} L${x} ${y}`;
          lines.append(shape('g', { class: `leader ${label.state}${category === hot ? ' hot' : ''}` },
            shape('path', { d: path, class: 'shadow' }),
            shape('path', { d: path, class: 'line' }),
            shape('circle', { cx: startX, cy: startY, r: 2.5, class: 'start' }),
            shape('circle', { cx: x, cy: y, r: 8, class: 'ring' }),
            shape('circle', { cx: x, cy: y, r: 3, class: 'dot' })));
        }
      }
    }
    const queue = () => { frame ||= requestAnimationFrame(layout); };
    /** Keeps the lines attached while parts are gliding to new places. */
    function follow(duration) {
      const until = performance.now() + duration;
      const step = () => {
        layout();
        if (performance.now() < until) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    /* ---------- Camera: rotating, zooming and clicking ---------- */
    let drag = null;
    let dragged = false;
    const turn = (x, y) => {
      angle.x = Math.max(-45, Math.min(15, x));
      angle.y = Math.max(-70, Math.min(70, y));
      queue();
    };
    const zoom = (factor) => {
      if (focused) {
        focused.zoom = Math.max(0.6, Math.min(2.2, focused.zoom * factor));
        aim();
        return;
      }
      magnify = Math.max(0.7, Math.min(2, magnify * factor));
      follow(450);
    };
    for (const [text, factor, name] of [['+', 1.2, 'Zoom in'], ['−', 1 / 1.2, 'Zoom out']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.setAttribute('aria-label', name);
      button.title = name;
      button.addEventListener('click', () => zoom(factor));
      zoomBar.append(button);
    }
    function stopSpin() {
      if (!spinning) return;
      cancelAnimationFrame(spinning.frame);
      spinning.done();
      spinning = null;
    }

    view.addEventListener('pointerdown', (e) => {
      dragged = false;
      if (e.button !== 0 || e.target.closest('button')) return;
      stopSpin();
      showcase.classList.remove('moving');
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: { ...(focused ? focused.angle : angle) } };
    });
    view.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      if (!dragged) {
        view.setPointerCapture(e.pointerId);
        view.classList.add('dragging');
      }
      dragged = true;
      if (focused) {
        focused.angle = { x: Math.max(-80, Math.min(80, drag.from.x - dy * 0.35)), y: drag.from.y + dx * 0.5 };
        aim();
      } else turn(drag.from.x - dy * 0.25, drag.from.y + dx * 0.35);
    });
    for (const type of ['pointerup', 'pointercancel']) {
      view.addEventListener(type, () => { drag = null; view.classList.remove('dragging'); });
    }
    // Ctrl + wheel zooms; a plain wheel still scrolls the page.
    view.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1);
    }, { passive: false });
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
      if (e.target !== view) return;
      const steps = { ArrowLeft: [0, -8], ArrowRight: [0, 8], ArrowUp: [-5, 0], ArrowDown: [5, 0] }[e.key];
      if (steps && focused) {
        focused.angle = { x: focused.angle.x + steps[0], y: focused.angle.y + steps[1] };
        aim();
      } else if (steps) turn(angle.x + steps[0], angle.y + steps[1]);
      else if (e.key === '+' || e.key === '=') zoom(1.2);
      else if (e.key === '-') zoom(1 / 1.2);
      else return;
      e.preventDefault();
    });
    new ResizeObserver(queue).observe(view);

    /* ---------- Showcase: one part taken out of the PC ---------- */
  /** Centres the showcase in the part of the stage that is not covered. */
    function aim() {
      const area = focused.area();
      Object.assign(showcase.style, { left: `${area.x + area.width / 2}px`, top: `${area.y + area.height / 2}px` });
      Object.assign(nameTag.style, { left: `${area.x + area.width / 2}px`, top: `${area.y + area.height - 112}px`, maxWidth: `${area.width - 20}px` });
      const [w, h, d] = focused.size;
      // Leave room for the part to turn without leaving the stage.
      const fit = Math.min((area.width * 0.76) / Math.hypot(w, d), (area.height * 0.58) / (h + d * 0.3), 3.6);
      const s = fit * focused.zoom;
      showcase.style.transform = `scale3d(${s}, ${s}, ${s}) rotateX(${focused.angle.x}deg) rotateY(${focused.angle.y}deg)`;
    }

    /** Where the part sits inside the PC, as a transform for the showcase. */
    function home() {
      const box = scene.getBoundingClientRect();
      const stage = view.getBoundingClientRect();
      const anchor = anchors[focused.category]?.getBoundingClientRect() || box;
      Object.assign(showcase.style, { left: `${anchor.left - stage.left}px`, top: `${anchor.top - stage.top}px` });
      const s = (view.clientHeight / (size[1] * 1.4)) * magnify;
      showcase.style.transform = `scale3d(${s}, ${s}, ${s}) rotateX(${angle.x}deg) rotateY(${angle.y}deg)`;
    }

    /** Copies the focused part into the showcase and hides it inside the PC. */
    function fill() {
      const { category } = focused;
      const whole = category === 'case';
      const mine = whole ? [] : placed.filter((item) => item.node.dataset.cat === category);
      const measured = whole ? wholePc : measure(mine);
      const sources = whole ? [...scene.children] : mine.map((item) => item.node);
      pivot.replaceChildren(...sources.map((source) => {
        const copy = source.cloneNode(true);
        copy.classList.remove('taken', 'hot');
        // Positions in the copy are those of the assembled PC, not the exploded view.
        const item = placed.find((p) => p.node === source);
        if (item) copy.style.transform = move(item.x, item.y, item.z);
        for (const node of copy.querySelectorAll('.drop')) node.classList.remove('drop');
        // Seen from every side, blocks need their backs.
        for (const block of copy.querySelectorAll('.block')) {
          const [, , , w, h, d] = block.dataset.box.split(',').map(Number);
          block.append(plane(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, 'rear'));
        }
        return copy;
      }));
      pivot.style.transform = move(...measured.center.map((v) => -v));
      focused.size = measured.size;
      for (const item of placed) item.node.classList.toggle('taken', !whole && item.node.dataset.cat === category);
      scene.classList.toggle('taken', whole);
      const { title, text } = labelFor(category, focused.parts);
      nameTag.replaceChildren(div('tag-title', title), div('tag-text', text));
    }

    function spinShowcase() {
      let last = null;
      const step = (now) => {
        if (!focused) return;
        // Pauses while the user is turning the part.
        if (!drag && !calm() && last != null) {
          focused.angle.y += Math.min(60, now - last) * 0.022;
          aim();
        }
        last = now;
        focused.spin = requestAnimationFrame(step);
      };
      focused.spin = requestAnimationFrame(step);
    }

    function unfocus() {
      if (!focused) return;
      const old = focused;
      cancelAnimationFrame(old.spin);
      clearTimeout(old.timer);
      // Fly back along the nearest turn, not through every turn made so far.
      old.angle.y = ((old.angle.y % 360) + 540) % 360 - 180;
      showcase.classList.remove('moving');
      aim();
      void showcase.offsetWidth;
      showcase.classList.add('moving');
      home();
      focused = null;
      container.classList.remove('focusing');
      old.timer = setTimeout(() => {
        if (focused) return;
        pivot.replaceChildren();
        showcase.classList.remove('moving', 'on');
        scene.classList.remove('taken');
        for (const item of placed) item.node.classList.remove('taken');
        queue();
      }, calm() ? 0 : 650);
    }

    /* ---------- Building the model ---------- */
    // Exploded, a part floats forward and also spreads away from the middle.
    const place = (item) => {
      const [spread, lift] = exploded && item.lift ? [1.2, item.lift * 1.25] : [1, 0];
      item.node.style.transform = move(item.x * spread, item.y * (spread > 1 ? 1.1 : 1), item.z + lift);
    };

    function build(parts, states) {
      scene.replaceChildren();
      anchors = {};
      placed = [];
      const ids = {};
      for (const c of Object.keys(states)) ids[c] = [].concat(parts[c] || []).map((p) => p.id).join();

      size = CASE_SIZES[parts.case?.id] || CASE_SIZES.budget;
      const [W, H, D] = size;
      const L = -W / 2;
      const T = -H / 2;
      const back = -D / 2;

      /** A group that moves together. `lift` is how far it floats out in the exploded view. */
      function group(className, x, y, z, lift) {
        const node = div(`obj ${className}`);
        const inner = div('inner');
        node.append(inner);
        const item = { node, x, y, z, lift };
        placed.push(item);
        place(item);
        scene.append(node);
        return inner;
      }

      /** The group for one part; clicking anything inside it opens that picker. */
      function part(category, kind, x, y, z, { lift = 0, anchor } = {}) {
        const inner = group(`${kind} ${states[category]}`, x, y, z, lift);
        const node = inner.parentNode;
        node.dataset.cat = category;
        node.title = titleFor(category);
        if (seen && ids[category] && seen[category] !== ids[category]) {
          inner.classList.add('drop');
          inner.addEventListener('animationend', queue, { once: true });
        }
        if (anchor) {
          const point = div('anchor');
          point.style.transform = move(...anchor);
          inner.append(point);
          anchors[category] = point;
        }
        return inner;
      }

      /** The dashed outline of a part that has not been chosen yet. */
      function ghost(category, x, y, z, w, h, d, anchor, lift) {
        const inner = part(category, `ghost ghost-${category}`, x, y, z, { lift, anchor });
        block(inner, 'outline', 0, 0, 0, w, h, d, { front: div('plus', '+') });
      }

      wholePc = { center: [0, 0, 0], size: [W, H, D] };
      buildCase(parts, states, group, { W, H, D, L, T, back });

      const hoses = [];

      /* Motherboard */
      const form = parts.board?.size || (parts.case?.id === 'itx' ? 'ITX' : parts.case?.id === 'matx' ? 'mATX' : 'ATX');
      const [bw, bh] = BOARD_SIZES[form];
      const bx = L + 14;
      const by = T + 22;
      const surface = back + 10;
      const cx = bx + bw * 0.43;
      const cy = by + bh * 0.27;
      const sticks = parts.ram?.sticks || 2;
      const slots = parts.board?.ramSlots || 4;
      const rh = Math.min(130, bh * 0.46);
      const ramStart = Math.min(cx + 74, bx + bw - 12 - (Math.max(slots, sticks) - 1) * 13);
      const gpuY = by + bh * 0.68;
      const m2Spots = [0.52, 0.86, 0.95, 0.08];
      const chipset = parts.board?.chipset || '';
      const tier = /^[AH]/.test(chipset) ? 'entry' : /^[XZ]/.test(chipset) ? 'high' : 'mid';
      const socketType = parts.board?.socket || parts.cpu?.socket || 'AM5';
      // Processor size in px (1mm = 1.45px). Intel desktop chips since LGA1700 are oblong and stand upright.
      const chip = { AM5: { w: 58, h: 58 }, AM4: { w: 58, h: 58 }, LGA1851: { w: 54, h: 65 }, LGA1700: { w: 54, h: 65 } }[socketType] || { w: 54, h: 54 };

      if (parts.board) {
        const g = part('board', `board tier-${tier}`, bx + bw / 2, by + bh / 2, back + 6, { lift: 18, anchor: [-bw * 0.4, bh * 0.38, 5] });
        // Positions below are measured from the top left corner of the board.
        const U = (u) => u - bw / 2;
        const V = (v) => v - bh / 2;
        block(g, 'pcb', 0, 0, 0, bw, bh, 5, { front: circuitArt(bw, bh) });
        // Entry boards (A320, H610...) have bare power parts; B boards a heatsink; X and Z boards more and bigger ones.
        if (tier !== 'entry') block(g, 'shroud', U(bw * 0.085), V(bh * 0.24), 15, bw * 0.13, bh * 0.42, 24, { front: [div('accent-line'), div('shroud-name', 'MISURI')] });
        else block(g, 'io-ports', U(bw * 0.04), V(bh * 0.24), 10, bw * 0.06, bh * 0.4, 16);
        for (let i = 0; i < 7; i++) block(g, 'capacitor', U(bw * 0.19), V(bh * 0.13 + i * bh * 0.045), 7, 7, 7, 9);
        for (let i = 0; i < 8; i++) block(g, 'choke', U(bw * 0.24 + i * bw * 0.047), V(bh * 0.115), 6, 9, 9, 7);
        if (tier !== 'entry') block(g, 'sink', U(bw * 0.41), V(bh * 0.08), 13, bw * 0.4, bh * 0.07, tier === 'high' ? 22 : 16);
        if (tier === 'high') block(g, 'sink', U(bw * 0.2), V(bh * 0.3), 13, bw * 0.06, bh * 0.36, 22);
        // The socket matches the processor: AM4 is a white socket for a CPU with pins,
        // the others a metal frame with a lever that holds the CPU down.
        const lga = socketType !== 'AM4';
        flat(g, `socket ${lga ? 'lga' : 'pga'}`, U(cx - bx), V(cy - by), 3.5, chip.w + 14, chip.h + 14);
        block(g, 'socket-lever', U(cx - bx + chip.w / 2 + 11), V(cy - by), 5, 3, chip.h + 10, 3);
        for (let i = 0; i < slots; i++) block(g, 'dimm', U(ramStart - bx + i * 13), V(cy - by + 4), 5, 6, rh + 14, 5);
        block(g, 'connector', U(bw * 0.965), V(bh * 0.34), 9, 12, bh * 0.2, 13);
        block(g, 'connector', U(bw * 0.2), V(bh * 0.03), 9, 30, 10, 12);
        // Mini-ITX has one card slot, Micro-ATX two, ATX three.
        for (const v of { ITX: [0.68], mATX: [0.68, 0.915], ATX: [0.68, 0.8, 0.915] }[form]) block(g, v === 0.8 ? 'pcie short' : 'pcie', U(v === 0.8 ? bw * 0.2 : bw * 0.41), V(bh * v), 6, v === 0.8 ? bw * 0.12 : bw * 0.66, 7, 7);
        m2Spots.slice(0, parts.board.m2).forEach((v, i) => {
          flat(g, 'm2-slot', U(cx - bx - 6), V(bh * v), 3.4, 82, 15);
          // Better boards cover their extra M.2 slots with heatsinks.
          if (i > 0 && tier !== 'entry') block(g, 'm2-cover', U(cx - bx - 6), V(bh * v), 12, 88, 18, 5, { front: div('accent-line') });
        });
        block(g, 'chipset', U(bw * 0.81), V(bh * 0.82), 9, bw * 0.22, bh * 0.15, 12, { front: [div('accent-line'), div('chipset-name', parts.board.chipset)] });
        // SATA ports sit low on the edge, clear of the graphics card.
        for (let i = 0; i < 3; i++) block(g, 'sata', U(bw * 0.955), V(bh * 0.885 + i * 11), 8, 13, 9, 11);
        flat(g, 'battery', U(bw * 0.58), V(bh * 0.8), 4, 20, 20);
      } else ghost('board', bx + bw / 2, by + bh / 2, back + 6, bw, bh, 6, [-bw * 0.4, bh * 0.38, 4], 18);

      /* Processor */
      if (parts.cpu) {
        const p = parts.cpu;
        const maker = p.name.startsWith('AMD') ? 'amd' : 'intel';
        const g = part('cpu', `cpu ${maker} socket-${p.socket.toLowerCase()}`, cx, cy, surface + 3, { lift: 62, anchor: [-chip.w * 0.41, -chip.h * 0.36, 6] });
        // AM4 chips carry their pins underneath; the others have flat pads.
        block(g, 'substrate', 0, 0, 0, chip.w, chip.h, 4, { bottom: div(p.socket === 'AM4' ? 'cpu-pins' : 'cpu-pads') });
        // The metal lid: AM5 has cut-outs on its sides, Intel lids have notches.
        const family = p.name.match(/Ryzen (\d)|Core (Ultra \d|i\d)|(Pentium|Athlon)/);
        const series = family ? (family[1] ? `RYZEN ${family[1]}` : family[2] ? `CORE ${family[2].replace('Ultra', 'ULTRA')}` : family[3].toUpperCase()) : '';
        const model = p.name.replace(/ Plus$/, '').split(/[\s-]/).pop();
        block(g, `ihs ${p.socket === 'AM5' ? 'octopus' : p.socket.startsWith('LGA') ? 'notched' : 'plain'}`, 0, 0, 4, chip.w - 12, chip.h - 12, 5, {
          front: [div('chip-brand', maker === 'amd' ? 'AMD' : 'intel'), div('chip-name', series), div('chip-model', model)],
        });
        flat(g, 'pin-one', -chip.w / 2 + 5, chip.h / 2 - 5, 2.6, 7, 7);
      } else ghost('cpu', cx, cy, surface + 4, chip.w, chip.h, 7, [-chip.w * 0.41, -chip.h * 0.36, 4], 62);

      /* Cooler */
      const cooler = parts.cooler;
      if (cooler?.radiator) {
        const rw = Math.min(cooler.radiator * 0.82, W - 40);
        const rx = Math.min(L + W / 2 + 12, W / 2 - rw / 2 - 20);
        const count = Math.max(1, Math.round(cooler.radiator / (cooler.radiator % 140 ? 120 : 140)));
        const radiatorY = T + 24;
        const radiator = part('cooler', 'aio', rx, radiatorY, 10, { lift: 150 });
        block(radiator, 'core', 0, 0, 0, rw, 24, 90);
        for (const side of [-1, 1]) block(radiator, 'tank', side * (rw / 2 + 5), 0, 0, 10, 28, 94);
        const cell = Math.min(86, (rw - 6) / count);
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * cell;
          const under = block(radiator, 'fan-body', x, 22, 0, cell - 3, 18, Math.min(86, cell - 3));
          under.querySelector('.bottom').append(fan(cell - 6));
        }
        const pump = part('cooler', 'pump', cx, cy, surface + 9, { lift: 150, anchor: [-26, 18, 34] });
        block(pump, 'pump-base', 0, 0, 3, 48, 48, 12);
        for (let i = 0; i < 9; i++) flat(pump, 'puck', 0, 0, 10 + i * 2.6, 62, 62);
        flat(pump, 'pump-cap', 0, 0, 34, 62, 62, div('pump-ring'), div('pump-logo', 'M'));
        for (const [offset, lane] of [[-12, 0], [12, 1]]) {
          const end = rx + rw / 2 - 12 - lane * 24;
          hoses.push({ from: [cx + 29, cy + offset, surface + 30], out: [cx + 46, cy + offset, surface + 46], into: [end, radiatorY + 52, 36], to: [end, radiatorY + 13, 36] });
        }
      } else if (cooler && (cooler.id === 'tower' || cooler.id === 'dual')) {
        const dual = cooler.id === 'dual';
        const [cw, ch, cd] = dual ? [124, 112, 92] : [76, 110, 90];
        const g = part('cooler', 'tower', cx + 6, cy, surface + 12, { lift: 150, anchor: [-cw / 2 - 20, ch * 0.34, cd * 0.7] });
        block(g, 'cold-plate', -6, 0, 3, 40, 40, 10);
        const stacks = dual ? [-cw * 0.29, cw * 0.29] : [0];
        const stackWidth = dual ? cw * 0.4 : cw;
        for (const sx of stacks) {
          for (let i = 0; i < 12; i++) flat(g, 'fin', sx, 0, 14 + i * ((cd - 18) / 11), stackWidth, ch);
          const cap = block(g, 'fin-cap', sx, 0, cd, stackWidth, ch, 5, { front: [div('accent-line'), div('cooler-name', 'MISURI')] });
          const front = cap.querySelector('.front');
          for (let i = 0; i < 6; i++) {
            const tip = div(`pipe-tip t${i}`);
            front.append(tip);
          }
          for (const dy of [-ch * 0.52, ch * 0.52]) block(g, 'heatpipe', sx, dy, cd / 2, 7, 7, cd - 6);
        }
        const fanSize = ch - 4;
        const mounts = dual ? [-cw / 2 - 12, 0] : [-cw / 2 - 12];
        for (const x of mounts) {
          const body = block(g, 'fan-body', x, 0, cd / 2 + 6, 20, fanSize, cd - 4);
          body.querySelector('.left').append(fan(Math.min(cd - 6, fanSize)));
        }
      } else if (cooler) {
        const low = cooler.id === 'low';
        // In the box: AMD's Wraith (round black shroud) or Intel's Laminar (round, with a ring).
        const maker = parts.cpu?.name.startsWith('Intel') ? 'intel' : 'amd';
        const [cw, cd] = low ? [96, 34] : maker === 'intel' ? [82, 30] : [92, 34];
        const g = part('cooler', `flat-cooler ${low ? 'low' : `stock stock-${maker}`}`, cx, cy, surface + 9, { lift: 150, anchor: [-cw / 2 + 6, cw * 0.34, cd + 2] });
        for (let i = 0; i < 5; i++) flat(g, low ? 'fin' : 'fin round', 0, 0, 3 + i * ((cd - 16) / 4), cw - 4, cw - 4);
        block(g, 'fan-body', 0, 0, cd - 6, cw, cw, 14, { front: [fan(cw - 2, { frame: low }), ...(low ? [] : [div('stock-ring'), div('stock-logo', maker === 'amd' ? 'AMD' : 'intel')])] });
      } else if (parts.cpu) {
        ghost('cooler', cx, cy, surface + 44, 84, 84, 56, [-34, 28, 30], 150);
      } else {
        // Without a processor, keep clear of its slot so both stay clickable.
        ghost('cooler', cx + 60, T + 24, 20, 150, 26, 70, [-64, 0, 36], 150);
      }

      /* Memory */
      for (let i = 0; i < sticks; i++) {
        // Two sticks go in the second and fourth slots, as board makers recommend.
        const slot = parts.ram && sticks === 2 && slots === 4 ? i * 2 + 1 : i;
        const x = ramStart + slot * 13;
        const anchor = i === sticks - 1 ? [3, -rh * 0.22, 36] : undefined;
        if (parts.ram) {
          // Slow DDR4 sticks are usually bare boards; faster kits have heat spreaders, and the fastest a light bar.
          const { memory, speed } = parts.ram;
          const bare = memory === 'DDR4' && speed <= 2666;
          const lit = speed >= (memory === 'DDR5' ? 6000 : 3600);
          const g = part('ram', `ram ${memory.toLowerCase()}${bare ? ' bare' : ''}`, x, cy + 4, surface + 4, { lift: 105, anchor });
          const label = div('ram-label', `${parts.ram.size / sticks}GB ${memory}-${speed}`);
          if (bare) {
            // The memory chips sit on the board itself; DDR5 also has its own power chip.
            block(g, 'ram-board', 0, 0, 16, 3, rh + 4, 32, { left: [div('ram-chips'), label] });
          } else {
            block(g, 'ram-board', 0, 0, 4, 4, rh + 4, 8);
            block(g, 'spreader', 0, 0, 20, 9, rh, lit ? 26 : 30, { left: label });
            if (lit) block(g, 'lightbar', 0, 0, 35, 8, rh - 8, 5);
          }
        } else ghost('ram', x, cy + 4, surface + 18, 8, rh, 34, anchor ? [3, -rh * 0.22, 19] : undefined, 105);
      }

      /* Graphics card */
      if (parts.gpu) {
        const card = parts.gpu;
        const length = card.length * 0.84;
        const brand = card.name.split(' ')[0].toLowerCase();
        // Thicker cards (more slots) get a taller cooler; the board side stays put.
        const tall = 54 + (card.slots - 2) * 16;
        const middle = -27 + tall / 2;
        const g = part('gpu', `gpu ${brand} ${card.look ? `look-${card.look}` : ''} fans-${card.fans}`, bx + 8 + length / 2, gpuY, surface + 50, { lift: 175, anchor: [length * 0.44, 0, 52] });
        block(g, 'gpu-board', 0, -27, -4, length - 6, 4, 94);
        block(g, 'backplate', 0, -32, -3, length, 5, 96, { top: [div('backplate-name', shortName(card.name)), div('accent-line')] });
        for (let i = 0; i < 5; i++) flat(g, 'gpu-fins', 0, middle - 6, -34 + i * 17, length - 14, tall - 16);
        const cooling = div('gpu-fans');
        // Fans fill the cooler as on the real card; a Founders Edition leaves a gap between its two.
        const diameter = Math.min(tall - 4, (length - 16) / card.fans - 4);
        for (let i = 0; i < card.fans; i++) cooling.append(fan(diameter, { frame: false }));
        const badge = card.maker && card.look !== 'fe' ? [div('gpu-maker', card.maker.toUpperCase())] : [];
        block(g, 'shroud', 0, middle, 43, length, tall, 16, {
          front: [div('cut cut-a'), div('cut cut-b'), cooling, ...badge, div('gpu-name', card.line ? card.line.toUpperCase() : shortName(card.name))],
          top: div('light-strip'),
        });
        block(g, 'bracket', -length / 2 - 4, middle, 0, 6, tall + 16, 100, { left: [div('port'), div('port'), div('port'), div('port')] });
        block(g, 'gold', -length * 0.22, 2, -47, length * 0.3, 8, 4);
        // Power sockets along the top edge: one per 8-pin cable, or the small 12-pin.
        powerPlugs(card).forEach((x, i, all) => block(g, all.small ? 'power-plug small' : 'power-plug', length * 0.24 + x, -39, 18, all.width, 10, 20));
      } else {
        ghost('gpu', bx + 2 + 90, gpuY, surface + 40, 180, 44, 70, [72, 0, 36], 175);
      }

      /* Storage: M.2 sticks on the board, larger drives in the bay by the front. */
      let m2 = 0;
      // Drives stack up from the floor of the bay; each keeps its place for its cables.
      let floor = H / 2 - 8;
      const bays = [];
      let first = true;
      for (const drive of parts.storage) {
        const lead = first;
        first = false;
        if (drive.type === 'm2') {
          const g = part('storage', 'm2', cx - 6, by + bh * m2Spots[m2++ % 4], surface + 2, { lift: 78, anchor: lead ? [34, 0, 8] : undefined });
          // A 2280 stick (80mm): controller, memory chips and a label with its size.
          block(g, 'm2-board', 0, 0, 1, 67, 13, 3, { front: div('m2-label', drive.name.split(' ')[0]) });
          for (const x of [-10, 10]) block(g, 'memory-chip', x, 0, 4, 15, 10, 3);
          block(g, 'controller', -26, 0, 4, 9, 9, 3);
          // PCIe 5.0 drives run hot and come with a heatsink.
          if (drive.gen === 5) block(g, 'm2-heatsink', 4, 0, 9, 70, 14, 8);
        } else {
          // 3.5-inch hard drive (147 x 102 x 26mm) or 2.5-inch SSD (100 x 70 x 7mm).
          const hdd = drive.type === 'hdd';
          const [w, h, d] = hdd ? [123, 22, 85] : [84, 6, 59];
          const x = W / 2 - 22 - w / 2;
          const y = floor - h / 2;
          floor -= h + 7;
          bays.push({ x, y, w });
          const g = part('storage', `drive ${drive.type}`, x, y, 6, { lift: 90, anchor: lead ? [w * 0.4, 0, d / 2] : undefined });
          block(g, 'enclosure', 0, 0, 0, w, h, d, {
            front: div('drive-name', hdd ? 'HDD' : ''),
            top: [div('drive-sticker', `${drive.name.split(' ')[0]} ${hdd ? 'HARD DRIVE' : 'SSD'}`), ...(hdd ? [div('hdd-holes')] : [])],
          });
        }
      }
      if (!parts.storage.length) ghost('storage', W / 2 - 70, H / 2 - 30, 6, 96, 34, 70, [0, 0, 36], 90);

      /* Power supply */
      const psuWidth = parts.psu?.form === 'SFX' ? 110 : 140;
      const psuDepth = D - 36;
      const psuX = L + 10 + psuWidth / 2;
      const psuY = H / 2 - 40;
      if (parts.psu) {
        const rating = parts.psu.name.match(/80\+ (\w+)/)?.[1];
        const modular = /Gold|Platinum|Titanium/.test(rating || '');
        const g = part('psu', `psu ${modular ? 'modular' : 'fixed'} rating-${rating?.toLowerCase() || 'none'}`, psuX, psuY, -6, { lift: 120, anchor: [-psuWidth * 0.36, -7, psuDepth / 2 + 1] });
        const grill = div('grill');
        grill.append(fan(Math.min(psuWidth - 24, psuDepth - 24), { frame: false }), div('grill-wires'));
        // ATX is 150 x 86mm, SFX 125 x 63.5mm. Gold and better units are usually modular
        // (sockets on the back for each cable); cheaper ones have their cables fixed in a bundle.
        const psuTall = parts.psu.form === 'SFX' ? 54 : 70;
        block(g, 'housing', 0, (70 - psuTall) / 2, 0, psuWidth, psuTall, psuDepth, {
          front: [div('psu-watts', `${parts.psu.watts}W`), div(`psu-badge ${rating?.toLowerCase() || 'none'}`, rating ? `80+ ${rating}` : 'NO 80+')],
          top: grill,
          left: [div('socket-ac'), div('switch')],
          right: modular ? [div('modular-sockets')] : [div('cable-bundle')],
        });
      } else ghost('psu', psuX, psuY, -6, psuWidth, 70, psuDepth, [-psuWidth * 0.36, -7, psuDepth / 2 + 1], 120);

      /* Cables and hoses are routed around every part. */
      const wires = group('cables', 0, 0, 0, 0);
      const obstacles = [];
      for (const item of placed) {
        for (const node of item.node.querySelectorAll('[data-box]')) {
          const [x, y, z, w, h, d] = node.dataset.box.split(',').map(Number);
          const middle = [item.x + x, item.y + y, item.z + z];
          const half = [w / 2, h / 2, d / 2];
          obstacles.push({ min: middle.map((v, i) => v - half[i]), max: middle.map((v, i) => v + half[i]) });
        }
      }
      // The case fans along the front.
      if (parts.case) obstacles.push({ min: [W / 2 - 16, T, back], max: [W / 2, H / 2, -back] });
      const bounds = { min: [L + 7, T + 7, back + 4], max: [W / 2 - 18, H / 2 - 7, -back - 10] };

      /**
       * Draws one cable: a short plug at each end (from -> out, into -> to) and a
       * routed middle part. Without a free path it is left out, never drawn through a part.
       */
      function cable(parent, kind, { from, out, into, to }, thickness, hug = 0.9) {
        const middle = ROUTER.route({ from: out, to: into, obstacles, bounds, margin: thickness / 2 + 1.5, cell: 7, hug });
        if (!middle) return;
        tube(parent, `cable ${kind}`, [from, out, ...middle, into, to], thickness);
      }

      if (hoses.length) {
        const g = part('cooler', 'hoses', 0, 0, 0);
        for (const hose of hoses) cable(g, 'hose', hose, 9, 0.2);
      }
      if (parts.psu) {
        const side = psuX + psuWidth / 2;
        const outlet = (dy, z) => ({ from: [side, psuY + dy, z], out: [side + 12, psuY + dy, z] });
        if (parts.board) {
          // Main 24-pin to the right edge of the board.
          const x = bx + bw * 0.965 + 6;
          const y = by + bh * 0.34;
          cable(wires, 'main', { ...outlet(-16, 14), into: [x + 16, y, surface + 12], to: [x, y, surface + 12] }, 8);
          // Processor power to the top corner.
          const top = by + bh * 0.03 - 5;
          cable(wires, 'eps', { ...outlet(-24, back + 14), into: [bx + bw * 0.2, top - 6, surface + 22], to: [bx + bw * 0.2, top, surface + 12] }, 5);
        }
        if (parts.gpu?.pin8) {
          const length = parts.gpu.length * 0.84;
          powerPlugs(parts.gpu).forEach((dx, i) => {
            const x = bx + 8 + length / 2 + length * 0.24 + dx;
            cable(wires, 'pcie', { ...outlet(-4 + i * 7, 44), into: [x, gpuY - 58, surface + 68], to: [x, gpuY - 44, surface + 68] }, 6);
          });
        }
      }
      // Every SATA drive gets a data cable to the board and a power cable.
      bays.forEach(({ x, y, w }, i) => {
        const face = x - w / 2;
        if (parts.board && i < parts.board.sata) {
          const port = [bx + bw * 0.955 + 7, by + bh * 0.885 + (i % 3) * 11, surface + 6];
          cable(wires, 'sata-data', { from: [face, y, -14], out: [face - 11, y, -14], into: [port[0] + 13, port[1], surface + 6], to: port }, 4);
        }
        if (parts.psu) {
          const side = psuX + psuWidth / 2;
          const dy = 6 + (i % 4) * 7;
          cable(wires, 'sata-power', { from: [face, y, 24], out: [face - 11, y, 24], into: [side + 12, psuY + dy, 30], to: [side, psuY + dy, 30] }, 5);
        }
      });

      seen = ids;
    }

    function buildCase(parts, states, group, { W, H, D, L, T, back }) {
      const shell = div(`shell ${parts.case ? 'built' : 'empty'} ${states.case} case-${parts.case?.id || 'none'}`);
      shell.dataset.cat = 'case';
      shell.title = titleFor('case');
      const tray = plane(W, H, move(0, 0, back), 'tray');
      for (const [x, y, h] of [[78, 12, 18], [78, 42, 18], [78, 72, 12]]) {
        const hole = div('grommet');
        Object.assign(hole.style, { left: `${x}%`, top: `${y}%`, height: `${h}%` });
        tray.append(hole);
      }
      shell.append(
        plane(W * 1.35, D * 1.7, move(0, H / 2 + 22, 0, 'rotateX(90deg)'), 'shadow'),
        tray,
        plane(W - 8, H - 8, move(0, 0, back + 1), 'ambient'),
        plane(W, D, move(0, H / 2, 0, 'rotateX(90deg)'), 'floor'),
        plane(W, D, move(0, T, 0, 'rotateX(90deg)'), 'roof'),
        plane(D, H, move(W / 2, 0, 0, 'rotateY(90deg)'), 'wall-front'),
        plane(D, H, move(L, 0, 0, 'rotateY(90deg)'), 'wall-rear'),
      );
      const casePoint = div('anchor');
      casePoint.style.transform = move(W / 2 - 4, T + 14, -back);
      shell.append(casePoint);
      anchors.case = casePoint;
      scene.append(shell);
      if (!parts.case) {
        shell.append(plane(W, H, move(0, 0, -back), 'glass'));
        return;
      }

      // Solid frame edges, feet and the power button.
      const edge = (x, y, z, w, h, d) => block(shell, 'edge', x, y, z, w, h, d);
      for (const y of [T, H / 2]) {
        for (const z of [back, -back]) edge(0, y, z, W + 7, 7, 7);
        for (const x of [L, W / 2]) edge(x, y, 0, 7, 7, D - 7);
      }
      for (const x of [L, W / 2]) for (const z of [back, -back]) edge(x, 0, z, 7, H - 7, 7);
      for (const x of [L + 34, W / 2 - 34]) for (const z of [back + 26, -back - 26]) block(shell, 'foot', x, H / 2 + 10, z, 38, 12, 22);
      block(shell, 'power-button', W / 2 - 30, T - 6, -back - 26, 18, 6, 18);

      // How these cases usually come: compact ones with two front fans, budget towers with two plain fans,
      // airflow towers with three behind a mesh front, full towers with three big front fans and two on top.
      const frontFans = { itx: 2, matx: 2, budget: 2, airflow: 3, full: 3 }[parts.case.id] || 3;
      const fanSize = Math.min(D - 44, (H - 60) / 3);
      if (parts.case.id === 'full') {
        for (const x of [-0.12, 0.2]) {
          const top = plane(fanSize * 0.9, fanSize * 0.9, move(x * W, T + 6, 0, 'rotateX(90deg)'), 'mount');
          top.append(fan(fanSize * 0.9));
          shell.append(top);
        }
      }
      for (let i = 0; i < frontFans; i++) {
        const mount = plane(fanSize, fanSize, move(W / 2 - 6, (i - (frontFans - 1) / 2) * (fanSize + 6), 0, 'rotateY(-90deg)'), parts.case.id === 'budget' ? 'mount plain-fan' : 'mount');
        mount.append(fan(fanSize));
        shell.append(mount);
      }
      // Rear exhaust fan and expansion slot covers.
      const exhaust = Math.min(92, D - 60);
      const rear = plane(exhaust, exhaust, move(L + 5, T + H * 0.2, 8, 'rotateY(-90deg)'), 'mount');
      rear.append(fan(exhaust));
      shell.append(rear);
      for (let i = 0; i < 5; i++) shell.append(plane(D * 0.6, 9, move(L + 3, T + H * 0.56 + i * 15, -4, 'rotateY(90deg)'), 'slot-cover'));

      const glass = group('side-glass', 0, 0, -back, 240);
      flat(glass, 'glass', 0, 0, 0, W - 4, H - 4);
      for (const x of [-1, 1]) for (const y of [-1, 1]) flat(glass, 'thumb-screw', x * (W / 2 - 15), y * (H / 2 - 15), 1, 11, 11);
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

    let lastParts = {};

    return {
      /**
       * Takes a part out of the PC, brings it close and turns it. `area` returns the
       * free rectangle of the stage. Pass null to put the part back.
       */
      focus(category, area) {
        if (!category) { unfocus(); return; }
        stopSpin();
        const already = !!focused;
        if (focused) {
          cancelAnimationFrame(focused.spin);
          clearTimeout(focused.timer);
        }
        focused = { category, area, parts: lastParts, angle: { x: -18, y: 28 }, zoom: 1, size: [100, 100, 100] };
        showcase.classList.remove('moving');
        showcase.classList.add('on');
        container.classList.add('focusing');
        fill();
        if (!already) home();
        void showcase.offsetWidth;
        showcase.classList.add('moving');
        aim();
        const mine = focused;
        mine.timer = setTimeout(() => {
          if (focused !== mine) return;
          showcase.classList.remove('moving');
          spinShowcase();
        }, calm() ? 0 : 750);
      },
      /** states: category -> 'empty' | 'ok' | 'warn' | 'error'. powered: fans spin and lights come on. */
      update(parts, states, powered) {
        build(parts, states);
        drawLabels(parts, states);
        container.classList.toggle('powered', powered);
        lastParts = parts;
        layout();
        if (focused) {
          focused.parts = parts;
          fill();
          aim();
        }
      },
      highlight,
      reset() {
        stopSpin();
        magnify = 1;
        turn(START.x, START.y);
        follow(450);
      },
      toggleLabels() { showLabels = !showLabels; layout(); return showLabels; },
      /** Pulls the parts apart so each one can be seen on its own. */
      toggleExplode() {
        exploded = !exploded;
        container.classList.add('gliding');
        container.classList.toggle('exploded', exploded);
        placed.forEach(place);
        // A wider angle shows how far apart the layers are.
        angle.y = exploded ? 38 : START.y;
        follow(800);
        setTimeout(() => container.classList.remove('gliding'), 800);
        return exploded;
      },
      /** Swings the case from side to side until the user takes over. */
      toggleSpin(done) {
        if (spinning) { stopSpin(); return false; }
        const begin = performance.now();
        const phase = Math.asin(Math.max(-1, Math.min(1, (angle.y - 4) / 40)));
        spinning = { done };
        const step = (now) => {
          if (!spinning) return;
          angle.y = 4 + 40 * Math.sin(phase + (now - begin) / 2200);
          layout();
          spinning.frame = requestAnimationFrame(step);
        };
        spinning.frame = requestAnimationFrame(step);
        return true;
      },
    };
  }

  root.SCENE = { create };
})(this);
