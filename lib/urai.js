// Mengubah isi mentah sheet (array baris) menjadi data yang rapi.
const teks = (v) => String(v ?? '').trim();
const angka = (v) => {
  if (typeof v === 'number') return v;
  const n = Number(teks(v).replace(/rp|\.|\s/gi, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const bernomor = (r) => teks(r[0]) !== '' && Number.isFinite(Number(r[0]));

// Menerima angka seri Google Sheets atau teks dd/mm/yyyy (juga dd/mm/yy).
export function tanggal(v) {
  if (typeof v === 'number' && v > 40000 && v < 60000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10);
  const m = teks(v).match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/);
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

function kepala(baris, kata, namaSheet) {
  const i = baris.findIndex((r) => r.some((c) => teks(c).toLowerCase().startsWith(kata)));
  if (i < 0) throw new Error(`Judul kolom "${kata}" tidak ditemukan di sheet ${namaSheet}.`);
  return i;
}

function tabelMinggu(baris, namaSheet) {
  const h = kepala(baris, 'nama siswa', namaSheet);
  const judul = baris[h];
  const kolom = judul.map((c, i) => ({ i, t: tanggal(c) })).filter((k) => k.t);
  const bayar = judul.findIndex((c) => /dibayar/i.test(teks(c)));
  const siswa = baris.slice(h + 1).filter((r) => bernomor(r) && teks(r[1]));
  return { kolom, bayar, siswa };
}

function denda(baris, namaSheet) {
  const { kolom, bayar, siswa } = tabelMinggu(baris, namaSheet);
  if (bayar < 0) throw new Error(`Kolom "Total Dibayar" tidak ditemukan di sheet ${namaSheet}.`);
  return Object.fromEntries(siswa.map((r) => [teks(r[1]), {
    catatan: kolom.map((k) => ({ t: k.t, n: angka(r[k.i]) })).filter((x) => x.n > 0),
    dibayar: angka(r[bayar]),
  }]));
}

// Nama di sheet pinjaman boleh nama panggilan, asalkan hanya cocok dengan satu siswa.
export function cocokkanNama(nama, daftar) {
  const a = teks(nama).toLowerCase();
  const sama = daftar.find((n) => n.toLowerCase() === a);
  if (sama) return sama;
  const mirip = daftar.filter((n) => n.toLowerCase().split(/\s+/).includes(a));
  return mirip.length === 1 ? mirip[0] : null;
}

export function urai(s) {
  const iuran = tabelMinggu(s['Pemasukan Kas'], 'Pemasukan Kas');
  const siswa = iuran.siswa.map((r) => ({
    nama: teks(r[1]),
    bayar: iuran.kolom.map((k) => r[k.i] === true || teks(r[k.i]).toUpperCase() === 'TRUE'),
  }));
  const nama = siswa.map((x) => x.nama);

  const pg = s['Pengeluaran Kas'];
  const pengeluaran = pg.slice(kepala(pg, 'tanggal', 'Pengeluaran Kas') + 1)
    .filter((r) => bernomor(r) && teks(r[2]) && angka(r[3]) > 0)
    .map((r) => ({ tanggal: tanggal(r[1]), ket: teks(r[2]), jumlah: angka(r[3]), pj: teks(r[4]), kategori: teks(r[5]) || 'Lainnya' }));

  const pj = s['Pinjaman Kas'];
  const pinjaman = pj.slice(kepala(pj, 'nama siswa', 'Pinjaman Kas') + 1)
    .filter((r) => bernomor(r) && teks(r[1]) && angka(r[3]) > 0)
    .map((r) => ({
      nama: cocokkanNama(r[1], nama) ?? teks(r[1]),
      dikenal: cocokkanNama(r[1], nama) !== null,
      jumlah: angka(r[3]),
      lunas: r[5] === true || ['TRUE', 'LUNAS'].includes(teks(r[5]).toUpperCase()),
    }));

  const lalu = s['Ringkasan Saldo'].find((r) => /tahun lalu/i.test(teks(r[0])));

  return {
    minggu: iuran.kolom.map((k) => k.t),
    siswa, pengeluaran, pinjaman,
    telat: denda(s['Keterlambatan'], 'Keterlambatan'),
    buku: denda(s['Pelanggaran Buku'], 'Pelanggaran Buku'),
    saldoAwal: lalu ? angka(lalu[1]) : 0,
  };
}
