'use strict';
/* Turns the report from detect.ps1 into parts from the list. No page code here. */
(function (root) {
  const clean = (text) => String(text || '').replace(/\((R|TM|C)\)/gi, '').replace(/\s+/g, ' ').trim();
  const nearest = (list, value, read) => [...list].sort((a, b) => Math.abs(read(a) - value) - Math.abs(read(b) - value))[0];

  // The model number identifies a part regardless of the words around it.
  const cpuModel = (name) => clean(name).toUpperCase().match(
    /RYZEN \d (?:PRO )?(\d{4}[A-Z0-9]*)|\bI[3579]-(\d{4,5}[A-Z]*)|ULTRA \d (?:PROCESSOR )?(\d{3}[A-Z]*(?: PLUS)?)|\b(G\d{4})\b|ATHLON (\d{4}G)/,
  )?.slice(1).find(Boolean);

  function matchCpu(name, parts) {
    const model = cpuModel(name);
    // "PRO" office versions are different chips, so they are left unmatched.
    if (!model || / PRO /i.test(clean(name))) return null;
    return parts.find((p) => cpuModel(p.name) === model) || null;
  }

  function gpuModel(name) {
    const text = clean(name).toUpperCase();
    if (/LAPTOP|MOBILE|MAX-Q|\d{3,4}M\b/.test(text)) return null;
    let m;
    if ((m = text.match(/\b(RTX|GTX|GT) ?(\d{3,4})( ?TI)?( ?SUPER)?/))) return [m[1], m[2], m[3] && 'TI', m[4] && 'SUPER'].filter(Boolean).join(' ');
    if ((m = text.match(/\bRX ?(\d{3,4})(?: ?(XTX|XT|GRE)\b)?/))) return ['RX', m[1], m[2]].filter(Boolean).join(' ');
    if (/\bARC\b/.test(text) && (m = text.match(/\b([AB]\d{3})\b/))) return `ARC ${m[1]}`;
    return null;
  }

  function matchGpu(gpu, parts) {
    const model = gpuModel(gpu.name);
    if (!model) return null;
    const same = parts.filter((p) => gpuModel(p.name) === model);
    // Several memory sizes share a name; pick the one closest to the detected size.
    return same.length ? nearest(same, gpu.vram || same[0].vram, (p) => p.vram) : null;
  }

  function matchBoard(name, memory, socket, parts) {
    const text = clean(name).toUpperCase();
    const found = text.match(/(?<![A-Z0-9])(A320|B450|X470|A520|B550|X570|A620|B650|X670|B840|B850|X870|H310|B360|B365|Z390|H410|B460|H510|B560|Z490|Z590|H610|B660|B760|Z690|Z790|H810|B860|Z890)(E?)([MI]?)/);
    if (!found) return null;
    const [, chipset, , suffix] = found;
    const size = suffix === 'I' || /ITX/.test(text) ? 'ITX' : suffix === 'M' ? 'mATX' : 'ATX';
    let list = parts.filter((p) => p.chipset === chipset && (!socket || p.socket === socket));
    // "D4" in a product name marks the DDR4 version of an Intel board.
    const type = memory || (/\bD4\b|DDR4/.test(text) ? 'DDR4' : null);
    if (type && list.some((p) => p.memory === type)) list = list.filter((p) => p.memory === type);
    return list.find((p) => p.size === size) || list[0] || null;
  }

  function matchRam(sticks, boardMemory, parts) {
    if (!sticks.length) return null;
    const type = { 24: 'DDR3', 26: 'DDR4', 34: 'DDR5' }[sticks[0].type] || boardMemory;
    const size = sticks.reduce((sum, s) => sum + s.gb, 0);
    const same = parts.filter((p) => p.memory === type && p.size === size);
    if (!same.length) return null;
    const count = same.filter((p) => p.sticks === sticks.length);
    return nearest(count.length ? count : same, sticks[0].speed || 0, (p) => p.speed);
  }

  function matchDrive(disk, parts) {
    const type = disk.bus === 'NVMe' ? 'm2' : disk.media === 'HDD' ? 'hdd' : disk.media === 'SSD' ? 'sata' : null;
    if (!type) return null;
    const gigabytes = (p) => parseInt(p.name, 10) * (/^\d+TB/.test(p.name) ? 1000 : 1);
    // The PCIe generation is not reported, so prefer the common one.
    const same = parts.filter((p) => p.type === type && p.gen !== 5);
    return nearest(same, disk.gb, gigabytes) || null;
  }

  /**
   * A double-clickable Windows file: the first lines are batch, which hands the
   * rest of the same file to PowerShell. It opens the website with the result.
   */
  function launcher(script, site) {
    return [
      '<# :',
      '@echo off',
      'echo Misuri: reading your PC parts...',
      'set "MISURI_FILE=%~f0"',
      'powershell -NoProfile -Command "Invoke-Expression (Get-Content -Raw -LiteralPath $env:MISURI_FILE)"',
      'if errorlevel 1 pause',
      'exit /b',
      '#>',
      `$result = ${script.trim()}`,
      'if (-not $result) { Write-Host "Misuri could not read this PC."; exit 1 }',
      '$result | Set-Clipboard',
      // The text after # stays in the browser; it is never sent to the web server.
      "$data = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($result)).Replace('+', '-').Replace('/', '_').TrimEnd('=')",
      `Start-Process "${site}/#detect=$data"`,
    ].join('\n').replace(/\r/g, '').replace(/\n/g, '\r\n') + '\r\n';
  }

  /** Reads the text after "#detect=" back into a report, or null. */
  function decode(data) {
    try {
      if (data.length > 30000) return null;
      const binary = atob(data.replace(/-/g, '+').replace(/_/g, '/'));
      return parse(new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
    } catch {
      return null;
    }
  }

  /** Accepts the JSON text pasted by the user; returns null when it is not a Misuri report. */
  function parse(text) {
    try {
      const report = JSON.parse(String(text).trim().replace(/^﻿/, ''));
      return report?.misuri === 1 ? report : null;
    } catch {
      return null;
    }
  }

  /** Returns rows of { category, found: text from the PC, part: matched part or null, ramSpeed? }. */
  function match(report, data) {
    const list = (value) => [].concat(value || []).filter(Boolean);
    const rows = [];
    const add = (category, found, part, extra) => rows.push({ category, found: clean(found), part, ...extra });

    const cpu = matchCpu(report.cpu, data.parts.cpu);
    if (report.cpu) add('cpu', report.cpu, cpu);

    const sticks = list(report.ram);
    const reported = { 26: 'DDR4', 34: 'DDR5' }[sticks[0]?.type];
    const board = matchBoard(report.board, reported, cpu?.socket, data.parts.board);
    if (report.board) add('board', report.board, board);

    if (sticks.length) {
      const total = sticks.reduce((sum, s) => sum + s.gb, 0);
      const speed = sticks[0].speed;
      add('ram', `${total}GB (${sticks.map((s) => `${s.gb}GB`).join(' + ')})${speed ? ` @ ${speed} MT/s` : ''}`,
        matchRam(sticks, board?.memory, data.parts.ram), { speed });
    }

    // Built-in graphics and virtual displays have no model number and are skipped.
    const cards = list(report.gpus).filter((g) => gpuModel(g.name));
    if (cards.length) {
      const matched = cards.map((g) => ({ g, part: matchGpu(g, data.parts.gpu) }));
      const best = matched.sort((a, b) => (b.part?.score || 0) - (a.part?.score || 0))[0];
      add('gpu', best.g.name, best.part);
    }

    for (const disk of list(report.disks)) {
      add('storage', `${disk.gb >= 900 ? `${Math.round(disk.gb / 100) / 10}TB` : `${disk.gb}GB`} ${disk.bus} ${disk.media}`, matchDrive(disk, data.parts.storage));
    }
    return rows;
  }

  const DETECT = { parse, match, launcher, decode };
  if (typeof module === 'object') module.exports = DETECT;
  else root.DETECT = DETECT;
})(this);
