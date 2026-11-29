'use strict';
// Local preview server for Misuri. The website itself is the static `public` folder.
//   node server.js          -> this computer only
//   node server.js --lan    -> also reachable from a phone on the same Wi-Fi
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');

const PUBLIC = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 4747;
const LAN = process.argv.includes('--lan');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.ps1': 'text/plain; charset=utf-8',
};

/*
 * Reads this computer's part names. Only answers a browser on the same computer:
 * the address and Host checks block other devices and DNS rebinding, and the
 * custom header cannot be sent by another website without permission.
 */
function detect(req, res) {
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
    && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host || '')
    && req.headers['x-misuri'] === 'detect';
  const reply = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
  };
  if (!local || process.platform !== 'win32') return reply(403, '{}');
  const script = fs.readFileSync(path.join(PUBLIC, 'detect.ps1'), 'utf8');
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { timeout: 30000, windowsHide: true }, (err, stdout) => {
    if (err || !stdout.trim()) {
      console.warn(`Detection failed: ${err?.message || 'no output'}`);
      return reply(500, '{}');
    }
    reply(200, stdout.trim());
  });
}

// The same security headers the hosted site sends, so problems show up locally too.
const HEADERS = Object.fromEntries(require('./vercel.json').headers[0].headers.map((h) => [h.key, h.value]));

const server = http.createServer((req, res) => {
  for (const [key, value] of Object.entries(HEADERS)) res.setHeader(key, value);
  const fail = (status) => { res.writeHead(status); res.end(); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(405);
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return fail(400); }
  // A null byte makes the file functions throw, which would stop the server.
  if (name.includes('\0')) return fail(400);
  if (name === '/api/detect') return detect(req, res);
  const file = path.join(PUBLIC, name === '/' ? 'index.html' : name);
  if (!file.startsWith(PUBLIC + path.sep)) return fail(404);
  fs.readFile(file, (err, body) => {
    if (err) return fail(404);
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
});

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE'
    ? `Port ${PORT} is already in use. Misuri may already be running: http://localhost:${PORT}`
    : err.message);
  process.exit(1);
});

server.listen(PORT, LAN ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`\n  Misuri is running: http://localhost:${PORT}`);
  if (LAN) {
    for (const list of Object.values(os.networkInterfaces())) {
      for (const n of list) {
        if (n.family === 'IPv4' && !n.internal) console.log(`  On your phone (same Wi-Fi): http://${n.address}:${PORT}`);
      }
    }
  }
  console.log('  Close this window to stop.\n');
});
