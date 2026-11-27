// Menggambar kartu siswa di canvas, lalu menyimpannya sebagai PNG/JPG.
import { rp, tgl, lama } from './hitung.js';

export async function siapkanHuruf() {
  try { await Promise.all(['700 60px Fraunces', '500 30px "Plus Jakarta Sans"', '700 30px "Plus Jakarta Sans"'].map((f) => document.fonts.load(f))); } catch {}
}

export function gambarKartu(s, hariIni) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  const serif = 'Fraunces, Georgia, serif', sans = '"Plus Jakarta Sans", system-ui, sans-serif';
  const kotak = (x, y, w, h, r, warna) => {
    g.save(); g.shadowColor = '#6b54302e'; g.shadowBlur = 30; g.shadowOffsetY = 14;
    g.fillStyle = warna; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore();
  };
  const tulis = (t, x, y, ukuran, { huruf = sans, tebal = 500, warna = '#17231E', rata = 'left', maks = 920 } = {}) => {
    let u = ukuran;
    do { g.font = `${tebal} ${u}px ${huruf}`; } while (g.measureText(t).width > maks && --u > 16);
    g.fillStyle = warna; g.textAlign = rata; g.fillText(t, x, y);
  };
  g.fillStyle = '#F6F1E7'; g.fillRect(0, 0, 1080, 1350);

  kotak(48, 48, 984, 330, 56, '#1F5C46');
  tulis('Dompet Kas, Kelas XII', 96, 128, 32, { warna: '#F2C14E', tebal: 700 });
  tulis(s.nama, 96, 218, 66, { huruf: serif, tebal: 700, warna: '#FFF8E8', maks: 888 });
  const aman = s.total === 0;
  kotak(96, 262, aman ? 170 : 330, 68, 34, aman ? '#D5E9DC' : '#F8D9D1');
  tulis(aman ? 'Aman' : 'Ada tanggungan', aman ? 181 : 261, 307, 32, { rata: 'center', tebal: 700, warna: aman ? '#1F5C46' : '#B8442F' });

  const baris = (label, nilai, y, besar) => {
    tulis(label, 96, y, besar ? 38 : 31, { tebal: besar ? 700 : 500, warna: besar ? '#17231E' : '#586660', maks: 540 });
    tulis(nilai, 984, y, besar ? 44 : 31, { rata: 'right', tebal: 700, huruf: besar ? serif : sans, maks: 330 });
  };
  kotak(48, 410, 984, 330, 48, '#FFFBF3');
  baris('Hutang', rp(s.hutang), 482, true);
  baris('Pinjaman', s.pinjaman.length ? `${rp(s.pinjaman.reduce((a, p) => a + p.jumlah, 0))} (${s.sisaPinjaman ? 'Belum' : 'Lunas'})` : '-', 552);
  baris('Sisa denda keterlambatan', rp(s.telat.sisa), 610);
  baris('Sisa denda buku', rp(s.buku.sisa), 668);

  kotak(48, 772, 984, 170, 48, '#FFFBF3');
  baris('Nunggak iuran', rp(s.nunggak), 848, true);
  tulis(s.mingguNunggak ? lama(s.mingguNunggak) : 'Tidak ada tunggakan', 96, 902, 30, { warna: '#586660' });

  kotak(48, 974, 984, 170, 48, aman ? '#D5E9DC' : '#F8D9D1');
  tulis('Total harus dibayar', 96, 1038, 34, { tebal: 700 });
  tulis(rp(s.total), 96, 1112, 70, { huruf: serif, tebal: 700, warna: aman ? '#1F5C46' : '#B8442F' });

  baris('Sudah dibayar (iuran dan denda)', rp(s.dibayar), 1220);
  tulis(`Data per ${tgl(hariIni)}`, 96, 1288, 27, { warna: '#586660' });
  return c;
}

export const namaFile = (s, hariIni, ext) => `kartu-${s.nama.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${hariIni}.${ext}`;

export function keBlob(canvas, tipe = 'image/png') {
  const [kepala, isi] = canvas.toDataURL(tipe, 0.93).split(',');
  return new Blob([Uint8Array.from(atob(isi), (x) => x.charCodeAt(0))], { type: kepala.slice(5).split(';')[0] });
}

export function unduh(blob, nama) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nama });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ZIP tanpa kompresi, cukup untuk membungkus gambar.
const tabel = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (d) => { let c = 0xffffffff; for (const b of d) c = tabel[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function buatZip(berkas) {
  const bagian = [], pusat = [];
  let geser = 0;
  const kepala = (n, isi) => { const v = new DataView(new ArrayBuffer(n)); isi.forEach(([p, u, x]) => v[u === 2 ? 'setUint16' : 'setUint32'](p, x, true)); return new Uint8Array(v.buffer); };
  for (const { nama, data } of berkas) {
    const n = new TextEncoder().encode(nama), c = crc(data), s = data.length;
    bagian.push(kepala(30, [[0, 4, 0x04034b50], [4, 2, 20], [6, 2, 0x800], [12, 2, 33], [14, 4, c], [18, 4, s], [22, 4, s], [26, 2, n.length]]), n, data);
    pusat.push(kepala(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [8, 2, 0x800], [14, 2, 33], [16, 4, c], [20, 4, s], [24, 4, s], [28, 2, n.length], [42, 4, geser]]), n);
    geser += 30 + n.length + s;
  }
  const ukuran = pusat.reduce((a, b) => a + b.length, 0);
  return new Blob([...bagian, ...pusat, kepala(22, [[0, 4, 0x06054b50], [8, 2, berkas.length], [10, 2, berkas.length], [12, 4, ukuran], [16, 4, geser]])], { type: 'application/zip' });
}
