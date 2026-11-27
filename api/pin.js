import { createHash, timingSafeEqual } from 'node:crypto';

const hash = (s) => createHash('sha256').update(String(s)).digest();

export default async function handler(req, res) {
  const kirim = (kode, isi) => {
    res.statusCode = kode;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(isi));
  };
  if (req.method !== 'POST') return kirim(405, { ok: false });
  const pin = process.env.BENDAHARA_PIN;
  if (!pin) return kirim(503, { ok: false, pesan: 'PIN bendahara belum diatur di server.' });

  let badan = req.body;
  if (badan === undefined) {
    let t = '';
    for await (const c of req) { t += c; if (t.length > 500) return kirim(413, { ok: false }); }
    badan = t;
  }
  try { if (typeof badan === 'string') badan = JSON.parse(badan); } catch { return kirim(400, { ok: false }); }

  if (timingSafeEqual(hash(badan?.pin), hash(pin))) return kirim(200, { ok: true });
  await new Promise((r) => setTimeout(r, 1500)); // memperlambat tebak-tebakan
  return kirim(401, { ok: false, pesan: 'PIN salah. Coba lagi.' });
}
