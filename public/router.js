'use strict';
/*
 * Finds a path for a cable through the case that does not pass through any part.
 * The space is split into small cells; cells near a part are closed, and an A*
 * search walks the open ones. No page code here.
 */
(function (root) {
  /** Is the point inside any obstacle grown by `margin`? */
  function blocked(point, obstacles, margin) {
    return obstacles.some((o) => point.every((v, i) => v > o.min[i] - margin && v < o.max[i] + margin));
  }

  /** Is the straight line between two points free all the way? */
  function clear(a, b, obstacles, margin) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const steps = Math.max(1, Math.ceil(length / 2));
    for (let s = 0; s <= steps; s++) {
      if (blocked(a.map((v, i) => v + ((b[i] - v) * s) / steps), obstacles, margin)) return false;
    }
    return true;
  }

  /** A small priority queue: lowest cost first. */
  function queue() {
    const items = [];
    return {
      get size() { return items.length; },
      push(cost, value) {
        let i = items.length;
        items.push(null);
        while (i > 0) {
          const parent = (i - 1) >> 1;
          if (items[parent][0] <= cost) break;
          items[i] = items[parent];
          i = parent;
        }
        items[i] = [cost, value];
      },
      pop() {
        const first = items[0];
        const last = items.pop();
        if (items.length) {
          let i = 0;
          for (;;) {
            let child = i * 2 + 1;
            if (child >= items.length) break;
            if (child + 1 < items.length && items[child + 1][0] < items[child][0]) child++;
            if (items[child][0] >= last[0]) break;
            items[i] = items[child];
            i = child;
          }
          items[i] = last;
        }
        return first[1];
      },
    };
  }

  /**
   * from, to: [x, y, z]. obstacles: [{ min, max }]. bounds: { min, max }.
   * margin: half the cable thickness. hug: how strongly it keeps to the back wall.
   * Returns the points of the path, or null when there is no way through.
   */
  function route({ from, to, obstacles, bounds, margin = 5, cell = 8, hug = 0 }) {
    const size = [0, 1, 2].map((i) => Math.floor((bounds.max[i] - bounds.min[i]) / cell) + 1);
    const [nx, ny, nz] = size;
    const total = nx * ny * nz;
    const closed = new Uint8Array(total);
    for (const o of obstacles) {
      const low = [0, 1, 2].map((i) => Math.max(0, Math.floor((o.min[i] - margin - bounds.min[i]) / cell) + 1));
      const high = [0, 1, 2].map((i) => Math.min(size[i] - 1, Math.ceil((o.max[i] + margin - bounds.min[i]) / cell) - 1));
      for (let x = low[0]; x <= high[0]; x++) {
        for (let y = low[1]; y <= high[1]; y++) {
          for (let z = low[2]; z <= high[2]; z++) closed[x + nx * (y + ny * z)] = 1;
        }
      }
    }
    const cellsOf = (id) => [id % nx, Math.floor(id / nx) % ny, Math.floor(id / (nx * ny))];
    const pointOf = (id) => cellsOf(id).map((v, i) => bounds.min[i] + v * cell);

    /** The open cell closest to a point, or -1. */
    const nearest = (point) => {
      const middle = point.map((v, i) => Math.max(0, Math.min(size[i] - 1, Math.round((v - bounds.min[i]) / cell))));
      for (let reach = 0; reach <= 5; reach++) {
        let best = -1;
        let distance = Infinity;
        for (let dx = -reach; dx <= reach; dx++) {
          for (let dy = -reach; dy <= reach; dy++) {
            for (let dz = -reach; dz <= reach; dz++) {
              const [x, y, z] = [middle[0] + dx, middle[1] + dy, middle[2] + dz];
              if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue;
              const id = x + nx * (y + ny * z);
              if (closed[id]) continue;
              const far = Math.hypot(...pointOf(id).map((v, i) => v - point[i]));
              if (far < distance) [best, distance] = [id, far];
            }
          }
        }
        if (best >= 0) return best;
      }
      return -1;
    };

    const start = nearest(from);
    const goal = nearest(to);
    if (start < 0 || goal < 0) return null;
    const target = cellsOf(goal);
    const cost = new Float64Array(total).fill(Infinity);
    const came = new Int32Array(total).fill(-1);
    const done = new Uint8Array(total);
    const open = queue();
    cost[start] = 0;
    open.push(0, start);
    const steps = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    while (open.size) {
      const id = open.pop();
      if (id === goal) break;
      if (done[id]) continue;
      done[id] = 1;
      const at = cellsOf(id);
      const before = came[id] >= 0 ? id - came[id] : 0;
      for (const step of steps) {
        const x = at[0] + step[0];
        const y = at[1] + step[1];
        const z = at[2] + step[2];
        if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue;
        const next = x + nx * (y + ny * z);
        if (closed[next] || done[next]) continue;
        // Straight runs are preferred, and (with hug) staying near the back.
        const turn = before && next - id !== before ? 0.35 : 0;
        const price = cost[id] + 1 + turn + (hug * z) / nz;
        if (price >= cost[next]) continue;
        cost[next] = price;
        came[next] = id;
        open.push(price + Math.abs(x - target[0]) + Math.abs(y - target[1]) + Math.abs(z - target[2]), next);
      }
    }
    if (start !== goal && came[goal] < 0) return null;

    const cells = [];
    for (let id = goal; id >= 0; id = id === start ? -1 : came[id]) cells.unshift(pointOf(id));

    // Keep only the corners, then round each one where there is room.
    const corners = cells.filter((point, i) => {
      if (i === 0 || i === cells.length - 1) return true;
      return point.some((v, k) => v - cells[i - 1][k] !== cells[i + 1][k] - v);
    });
    const smooth = [corners[0]];
    for (let i = 1; i < corners.length - 1; i++) {
      const point = corners[i];
      const cut = (other) => {
        const length = Math.hypot(...other.map((v, k) => v - point[k]));
        const share = Math.min(0.45, 22 / (length || 1));
        return point.map((v, k) => v + (other[k] - v) * share);
      };
      const into = cut(corners[i - 1]);
      const out = cut(corners[i + 1]);
      const bend = [0, 0.33, 0.67, 1].map((s) => point.map((v, k) => (1 - s) ** 2 * into[k] + 2 * (1 - s) * s * v + s * s * out[k]));
      const safe = bend.every((p, k) => k === 0 || clear(bend[k - 1], p, obstacles, margin - 1));
      smooth.push(...(safe ? bend : [point]));
    }
    if (corners.length > 1) smooth.push(corners[corners.length - 1]);
    return smooth;
  }

  const ROUTER = { route, blocked, clear };
  if (typeof module === 'object') module.exports = ROUTER;
  else root.ROUTER = ROUTER;
})(this);
