// DATA CONTOH (karangan). Dipakai hanya jika Google Sheets belum disambungkan.
const minggu = Array.from({ length: 48 }, (_, i) => new Date(Date.UTC(2026, 6, 20) + i * 7 * 864e5).toISOString().slice(0, 10));
const siswa = [['Siswa A', 15], ['Siswa B', 19], ['Siswa C', 4], ['Siswa D', 24]]
  .map(([nama, n]) => ({ nama, bayar: minggu.map((_, i) => i < n) }));
const d = (n, dibayar) => ({ catatan: n ? [{ t: '2026-08-03', n }] : [], dibayar });

export default {
  minggu, siswa, saldoAwal: 200000,
  pengeluaran: [
    { tanggal: '2026-08-10', ket: 'Sapu dan pengki', jumlah: 45000, pj: 'Siswa A', kategori: 'Keperluan Kelas' },
    { tanggal: '2026-10-27', ket: 'Sumbangan', jumlah: 30000, pj: 'Siswa B', kategori: 'Donasi' },
  ],
  pinjaman: [{ nama: 'Siswa A', dikenal: true, jumlah: 20000, lunas: false }, { nama: 'Siswa D', dikenal: true, jumlah: 15000, lunas: true }],
  telat: { 'Siswa A': d(54, 0), 'Siswa B': d(7, 0), 'Siswa C': d(33, 2000), 'Siswa D': d(0, 0) },
  buku: { 'Siswa A': d(6, 0), 'Siswa B': d(0, 0), 'Siswa C': d(2, 2000), 'Siswa D': d(1, 0) },
};
