// Server lokal untuk mencoba di laptop: node server.js
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import data from './api/data.js';
import pin from './api/pin.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const akar = join(process.cwd(), 'public');
const tipe = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  const jalur = req.url.split('?')[0];
  if (jalur === '/api/data') return data(req, res);
  if (jalur === '/api/pin') return pin(req, res);
  const file = normalize(join(akar, jalur === '/' ? 'index.html' : jalur));
  if (!file.startsWith(akar + sep)) { res.statusCode = 403; return res.end(); }
  try {
    const isi = await readFile(file);
    res.setHeader('Content-Type', `${tipe[extname(file)] || 'application/octet-stream'}; charset=utf-8`);
    res.end(isi);
  } catch { res.statusCode = 404; res.end('Tidak ditemukan'); }
}).listen(3000, () => console.log('Buka http://localhost:3000'));
