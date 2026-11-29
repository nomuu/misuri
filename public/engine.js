'use strict';
/* Compatibility rules, power estimate and performance estimate. No page code here. */
(function (root) {
  const CATEGORIES = ['cpu', 'cooler', 'board', 'ram', 'gpu', 'storage', 'psu', 'case'];
  const MAX_DRIVES = 6;

  const emptyBuild = () => ({ cpu: null, cooler: null, board: null, ram: null, gpu: null, storage: [], psu: null, case: null });

  /** Turns the saved ids into part objects; unknown ids are ignored. */
  function resolve(build, data) {
    const find = (category, id) => data.parts[category].find((p) => p.id === id) || null;
    const out = {};
    for (const c of CATEGORIES) {
      out[c] = c === 'storage' ? (build.storage || []).map((id) => find(c, id)).filter(Boolean) : find(c, build[c]);
    }
    return out;
  }

  function power(p) {
    if (!p.cpu && !p.gpu) return { draw: 0, recommended: 0 };
    const draw = (p.cpu?.power || 0) + (p.gpu?.power || 0) + 60 + p.storage.length * 5;
    const sized = Math.ceil((draw * 1.35) / 50) * 50;
    return { draw, recommended: Math.max(sized, p.gpu?.psu || 0, 400) };
  }

  /** Whether a chipset runs a CPU of the same socket: 'yes', 'bios', 'check' or 'no'. */
  function cpuSupport(cpu, chipset) {
    const series = Number(cpu.name.match(/(?:Ryzen \d |i\d-)(\d+)/)?.[1] || 0);
    const on = (...list) => list.includes(chipset);
    if (cpu.socket === 'AM4') {
      // First-generation Zen and Zen+ chips, including the 3000-series APUs.
      const early = (series > 0 && series < 3000) || /3000G|3200G|3400G/.test(cpu.name);
      if (early) return on('A520', 'B550') ? 'no' : on('X570') ? 'check' : 'yes';
      if (on('A320')) return series >= 4000 ? 'check' : 'bios';
      if (on('B450', 'X470')) return 'bios';
      if (on('A520') && series >= 4000) return 'bios';
    }
    if (cpu.socket === 'AM5' && series >= 8000 && on('A620', 'B650', 'X670')) return 'bios';
    if (cpu.socket === 'LGA1151' && series >= 9000 && on('H310', 'B360')) return 'bios';
    if (cpu.socket === 'LGA1200' && series >= 11000) {
      if (on('H410', 'B460')) return 'no';
      if (on('Z490')) return 'bios';
    }
    if (cpu.socket === 'LGA1700') {
      if (series >= 13000 && on('H610', 'B660', 'Z690')) return 'bios';
      if (series >= 14000 && on('B760', 'Z790')) return 'bios';
    }
    if (cpu.socket === 'LGA1851' && / Plus$/.test(cpu.name)) return 'bios';
    return 'yes';
  }

  /** Returns [{ level: 'error'|'warn'|'info', key, vars, parts: [categories] }]. */
  function check(p) {
    const issues = [];
    const add = (level, key, parts, vars = {}) => issues.push({ level, key, parts, vars });
    const { cpu, cooler, board, ram, gpu, storage, psu } = p;
    const box = p.case;

    if (cpu && board) {
      if (cpu.socket !== board.socket) {
        add('error', 'socket', ['cpu', 'board'], { cpu: cpu.socket, board: board.socket });
      } else {
        const support = cpuSupport(cpu, board.chipset);
        if (support === 'no') add('error', 'unsupported', ['cpu', 'board'], { chipset: board.chipset });
        else if (support === 'check') add('warn', 'checkSupport', ['cpu', 'board'], { chipset: board.chipset });
        else if (support === 'bios') add('warn', 'bios', ['cpu', 'board'], { chipset: board.chipset });
        if (['A320', 'A520', 'A620', 'H310', 'H410', 'H510', 'H610', 'H810'].includes(board.chipset) && cpu.power > 120) {
          add('warn', 'weakBoard', ['cpu', 'board'], { chipset: board.chipset });
        }
        if (/\dKF?( Plus)?$/.test(cpu.name) && !board.chipset.startsWith('Z')) add('info', 'noOverclock', ['cpu', 'board'], { chipset: board.chipset });
      }
    }

    if (ram && board) {
      if (ram.memory !== board.memory) add('error', 'ramBoard', ['ram', 'board'], { ram: ram.memory, board: board.memory });
      if (ram.sticks > board.ramSlots) add('error', 'ramSlots', ['ram', 'board'], { sticks: ram.sticks, slots: board.ramSlots });
    }
    if (ram && cpu && !cpu.memory.includes(ram.memory)) {
      add('error', 'ramCpu', ['ram', 'cpu'], { cpu: cpu.socket, ram: ram.memory });
    }
    if (ram) {
      if (ram.sticks === 1) add('warn', 'singleChannel', ['ram']);
      if (ram.size < 16) add('warn', 'lowRam', ['ram']);
      if (ram.sticks === 4) add('info', 'fourSticks', ['ram']);
    }

    if (cpu && !gpu) {
      if (cpu.igpu) add('info', 'igpuOnly', ['gpu']);
      else add('warn', 'needGpu', ['cpu', 'gpu']);
    }

    if (cooler?.id === 'stock' && cpu && !cpu.stock) add('error', 'noStock', ['cpu', 'cooler']);
    if (cpu && !cooler) add(cpu.stock ? 'info' : 'warn', cpu.stock ? 'stockOk' : 'needCooler', ['cooler']);
    if (cpu && cooler && !(cooler.id === 'stock' && !cpu.stock) && cooler.rating < cpu.power) {
      add('warn', 'hotCpu', ['cpu', 'cooler'], { rating: cooler.rating, power: cpu.power });
    }
    if (cooler && box) {
      if (cooler.radiator) {
        if (cooler.radiator > box.radiator) add('error', 'radiator', ['cooler', 'case'], { size: cooler.radiator });
      } else if (cooler.height > box.coolerMax) {
        add('error', 'coolerHeight', ['cooler', 'case'], { height: cooler.height, max: box.coolerMax });
      }
    }

    if (board && box && !box.boards.includes(board.size)) add('error', 'boardSize', ['board', 'case'], { size: board.size });
    if (gpu && box) {
      if (gpu.length > box.gpuMax) add('error', 'gpuLength', ['gpu', 'case'], { length: gpu.length, max: box.gpuMax });
      else if (box.gpuMax - gpu.length < 15) add('warn', 'gpuTight', ['gpu', 'case'], { length: gpu.length, max: box.gpuMax });
    }
    if (psu && box && !box.psuForms.includes(psu.form)) add('error', 'psuForm', ['psu', 'case'], { form: psu.form });

    if (psu) {
      const { draw, recommended } = power(p);
      if (draw && psu.watts < draw * 1.1) add('error', 'psuWeak', ['psu', 'cpu', 'gpu'], { watts: psu.watts, draw });
      else if (psu.watts < recommended) add('warn', 'psuLow', ['psu'], { watts: psu.watts, recommended });
      if (!psu.rated) add('warn', 'psuUnrated', ['psu']);
      if (gpu && !(gpu.v12 && psu.v12) && psu.pin8 < gpu.pin8) {
        add('error', 'psuCables', ['psu', 'gpu'], { need: gpu.pin8, have: psu.pin8 });
      }
    }

    if (storage.length && board) {
      const m2 = storage.filter((d) => d.type === 'm2').length;
      if (m2 > board.m2) add('error', 'm2Slots', ['storage', 'board'], { need: m2, have: board.m2 });
      if (storage.length - m2 > board.sata) add('error', 'sataPorts', ['storage', 'board'], { need: storage.length - m2, have: board.sata });
      const gen5 = ['X670', 'B850', 'X870', 'Z890'].includes(board.chipset);
      const gen3 = ['A320', 'B450', 'X470', 'A520', 'H310', 'B360', 'B365', 'Z390', 'H410', 'B460', 'Z490', 'H510'].includes(board.chipset);
      if (!gen5 && storage.some((d) => d.gen === 5)) add('info', 'gen5Slow', ['storage', 'board']);
      else if (gen3 && storage.some((d) => d.gen === 4)) add('info', 'gen4Slow', ['storage', 'board']);
    }
    if (storage.length && storage.every((d) => d.type === 'hdd')) add('warn', 'hddOnly', ['storage']);

    return issues;
  }

  /** Parts still required before the PC can be assembled. */
  function missing(p) {
    return CATEGORIES.filter((c) => {
      if (c === 'storage') return !p.storage.length;
      if (c === 'gpu') return !p.gpu && !p.cpu?.igpu;
      if (c === 'cooler') return !p.cooler && !p.cpu?.stock;
      return !p[c];
    });
  }

  function status(p, issues = check(p)) {
    if (issues.some((i) => i.level === 'error')) return 'errors';
    if (missing(p).length) return 'incomplete';
    return issues.some((i) => i.level === 'warn') ? 'warnings' : 'ok';
  }

  /*
   * Average frames per second at high settings, native resolution, for a score of 100.
   * gpu: limit set by the graphics card at 1080p. cpu: limit set by the processor.
   */
  const GAME_CLASSES = [
    { id: 'esports', games: 'Valorant · CS2 · Dota 2 · League of Legends', gpu: 360, cpu: 380 },
    { id: 'aa', games: 'Resident Evil 4 · Palworld · Forza Horizon 5', gpu: 150, cpu: 190 },
    { id: 'aaa', games: 'Cyberpunk 2077 · Alan Wake 2 · Black Myth: Wukong', gpu: 88, cpu: 125 },
  ];
  const RESOLUTIONS = [
    { id: '1080p', scale: 1 },
    { id: '1440p', scale: 0.72 },
    { id: '4K', scale: 0.42 },
  ];

  const verdict = (fps) => (fps >= 100 ? 'excellent' : fps >= 60 ? 'smooth' : fps >= 40 ? 'playable' : fps >= 25 ? 'low' : 'no');
  const round5 = (n) => Math.max(1, n < 20 ? Math.round(n) : Math.round(n / 5) * 5);

  function performance(p) {
    if (!p.cpu || (!p.gpu && !p.cpu.igpu)) return null;
    const graphics = p.gpu ? p.gpu.score : p.cpu.igpu;
    const processor = p.cpu.score;
    const vram = p.gpu ? p.gpu.vram : 4;
    const ramSize = p.ram?.size ?? 16;
    const singleChannel = p.ram?.sticks === 1;

    const table = RESOLUTIONS.map((res) => ({
      id: res.id,
      rows: GAME_CLASSES.map((game) => {
        let gpuFps = (game.gpu * graphics * res.scale) / 100;
        let cpuFps = (game.cpu * processor) / 100;
        if (game.id !== 'esports') {
          if (res.id === '1440p' && vram < 10 && game.id === 'aaa') gpuFps *= 0.88;
          if (res.id === '4K' && vram < 12) gpuFps *= game.id === 'aaa' ? 0.7 : 0.85;
          if (vram <= 4) gpuFps *= 0.75;
        }
        let fps = Math.min(gpuFps, cpuFps);
        if (ramSize < 16) fps *= game.id === 'aaa' ? 0.75 : 0.88;
        // Integrated graphics lean heavily on memory bandwidth.
        if (singleChannel) fps *= p.gpu ? 0.9 : 0.7;
        return { id: game.id, games: game.games, low: round5(fps * 0.85), high: round5(fps * 1.15), verdict: verdict(fps) };
      }),
    }));

    // A slow processor holds the whole system back, so it caps the overall tier.
    const effective = Math.min(graphics, processor * 1.9);
    const tier = effective < 25 ? 'basic' : effective < 60 ? 'low' : effective < 115 ? 'mid' : effective < 165 ? 'high' : 'extreme';
    let balance = null;
    if (p.gpu) {
      if (graphics > processor * 1.9) balance = 'cpuLimit';
      else if (processor > graphics * 1.8) balance = 'gpuLimit';
      else balance = 'balanced';
    }
    return { tier, balance, table, effective, integrated: !p.gpu };
  }

  /** Errors that choosing `part` would cause with the rest of the build. */
  function conflicts(build, category, part, data) {
    const trial = { ...build, [category]: category === 'storage' ? [...build.storage, part.id] : part.id };
    return check(resolve(trial, data)).filter((i) => i.level === 'error' && i.parts.includes(category));
  }

  const ENGINE = { CATEGORIES, MAX_DRIVES, emptyBuild, resolve, power, check, missing, status, performance, conflicts };
  if (typeof module === 'object') module.exports = ENGINE;
  else root.ENGINE = ENGINE;
})(this);
