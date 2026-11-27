// Membaca Google Sheets memakai service account (tanpa pustaka tambahan).
import { createSign } from 'node:crypto';

export const NAMA_SHEET = ['Pemasukan Kas', 'Pengeluaran Kas', 'Pinjaman Kas', 'Keterlambatan', 'Pelanggaran Buku', 'Ringkasan Saldo'];

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

async function ambilToken(email, kunci) {
  const iat = Math.floor(Date.now() / 1000);
  const isi = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: email, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600,
  })}`;
  const ttd = createSign('RSA-SHA256').update(isi).sign(kunci, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${isi}.${ttd}` }),
  });
  if (!r.ok) throw new Error(`Login Google gagal (${r.status}). Periksa GOOGLE_CLIENT_EMAIL dan GOOGLE_PRIVATE_KEY.`);
  return (await r.json()).access_token;
}

export async function bacaSheets({ SHEET_ID, GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY }) {
  const token = await ambilToken(GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'));
  const q = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' });
  for (const n of NAMA_SHEET) q.append('ranges', `'${n}'`);
  const r = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values:batchGet?${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok) throw new Error(`Spreadsheet tidak terbaca (${r.status}). Periksa SHEET_ID, nama sheet, dan akses "Viewer" untuk service account.`);
  const { valueRanges } = await r.json();
  return Object.fromEntries(NAMA_SHEET.map((n, i) => [n, valueRanges[i].values || []]));
}
