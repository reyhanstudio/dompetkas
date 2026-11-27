import { bacaSheets } from '../lib/sheets.js';
import { urai } from '../lib/urai.js';
import demo from '../lib/demo.js';

export default async function handler(req, res) {
  const { SHEET_ID, GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY } = process.env;
  const kirim = (kode, isi, cache) => {
    res.statusCode = kode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', cache);
    res.end(JSON.stringify(isi));
  };
  try {
    // Data contoh hanya bila belum ada pengaturan sama sekali; pengaturan setengah jadi dianggap galat.
    const contoh = !SHEET_ID && !GOOGLE_CLIENT_EMAIL && !GOOGLE_PRIVATE_KEY;
    if (!contoh && !(SHEET_ID && GOOGLE_CLIENT_EMAIL && GOOGLE_PRIVATE_KEY)) throw new Error('Pengaturan Google Sheets belum lengkap.');
    const data = contoh ? demo : urai(await bacaSheets(process.env));
    kirim(200, { ...data, contoh, diperbarui: new Date().toISOString() }, 's-maxage=30, stale-while-revalidate=30');
  } catch (e) {
    console.error(e);
    kirim(502, { galat: e.message }, 'no-store');
  }
}
