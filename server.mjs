#!/usr/bin/env node
/**
 * Sylvan Pet Local Status Hub (zero-dependency Node.js server)
 * - Serves pet.html at http://127.0.0.1:47921
 * - SSE stream at GET /events for real-time state updates
 * - State endpoint at POST /state  { state, label?, source? }
 * - Health check at GET /health
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.SYLVAN_PET_PORT || 47921);
const HOST = '127.0.0.1';
const PET_HTML = path.join(__dirname, 'pet.html');

const VALID_STATES = new Set(['idle', 'typing', 'working', 'done', 'error']);
const clients = new Set();
let current = { state: 'idle', label: '空闲 · 随时待命', source: 'system', ts: Date.now() };

function broadcast(payload) {
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try { res.write(data); } catch { clients.delete(res); }
  }
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

const server = http.createServer((req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${HOST}:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, clients: clients.size, current }));
    return;
  }

  if (req.method === 'GET' && url.pathname === '/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });
    res.write(`data: ${JSON.stringify(current)}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/state') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 8192) req.destroy();
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const state = VALID_STATES.has(parsed.state) ? parsed.state : 'idle';
        const source = parsed.source ? String(parsed.source).slice(0, 24) : '';
        const rawLabel = parsed.label ? String(parsed.label).slice(0, 48) : '';
        const label = rawLabel || (source ? `${source} · ${state}` : '');
        current = { state, label, source, ts: Date.now() };
        broadcast(current);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, current }));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
      }
    });
    return;
  }

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/pet.html')) {
    try {
      const html = fs.readFileSync(PET_HTML, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch {
      res.writeHead(404);
      res.end('pet.html not found');
    }
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

function openMiniWindow() {
  const edgePaths = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  const edge = edgePaths.find(p => fs.existsSync(p));
  const targetUrl = `http://${HOST}:${PORT}/?sync=1`;
  if (edge) {
    spawn(edge, [`--app=${targetUrl}`, '--window-size=410,248'], { detached: true, stdio: 'ignore' }).unref();
  }
}

server.listen(PORT, HOST, () => {
  console.log(`[SylvanPet] Hub listening on http://${HOST}:${PORT}`);
  if (process.argv.includes('--open')) openMiniWindow();
});
