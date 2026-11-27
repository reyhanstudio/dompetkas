// Semua aturan hitung ada di sini.
export const IURAN = 5000, DENDA = 2000, KELIPATAN = 10, POIN_BUKU = 5;

export const hariIniWIB = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d);
const jumlah = (a, f) => a.reduce((s, x) => s + f(x), 0);

function hitungDenda(d, pengali) {
  const total = jumlah(d?.catatan ?? [], (x) => x.n) * pengali;
  const denda = Math.floor(total / KELIPATAN) * DENDA;
  const dibayar = d?.dibayar ?? 0;
  return { total, denda, dibayar, sisa: Math.max(0, denda - dibayar), simpanan: total % KELIPATAN, catatan: d?.catatan ?? [] };
}

export function hitung(data, hariIni = hariIniWIB()) {
  const siswa = data.siswa.map((s) => {
    const status = data.minggu.map((t, i) => ({ t, s: s.bayar[i] ? (t > hariIni ? 'muka' : 'lunas') : (t > hariIni ? 'belum' : 'nunggak') }));
    const mingguNunggak = status.filter((x) => x.s === 'nunggak').length;
    const mingguBayar = s.bayar.filter(Boolean).length;
    const pinjaman = data.pinjaman.filter((p) => p.nama === s.nama);
    const sisaPinjaman = jumlah(pinjaman.filter((p) => !p.lunas), (p) => p.jumlah);
    const telat = hitungDenda(data.telat[s.nama], 1);
    const buku = hitungDenda(data.buku[s.nama], POIN_BUKU);
    const nunggak = mingguNunggak * IURAN;
    const hutang = sisaPinjaman + telat.sisa + buku.sisa;
    return {
      nama: s.nama, status, mingguNunggak, mingguMuka: status.filter((x) => x.s === 'muka').length,
      nunggak, pinjaman, sisaPinjaman, telat, buku, hutang, total: nunggak + hutang,
      iuranDibayar: mingguBayar * IURAN, dibayar: mingguBayar * IURAN + telat.dibayar + buku.dibayar,
    };
  });
  const iuran = jumlah(siswa, (s) => s.iuranDibayar);
  const dendaTelat = jumlah(Object.values(data.telat), (d) => d.dibayar);
  const dendaBuku = jumlah(Object.values(data.buku), (d) => d.dibayar);
  const keluar = jumlah(data.pengeluaran, (p) => p.jumlah);
  const pinjamanAktif = jumlah(data.pinjaman.filter((p) => !p.lunas), (p) => p.jumlah);
  return {
    siswa, hariIni, iuran, dendaTelat, dendaBuku, keluar, pinjamanAktif, saldoAwal: data.saldoAwal,
    saldo: data.saldoAwal + iuran + dendaTelat + dendaBuku - keluar - pinjamanAktif,
    totalNunggak: jumlah(siswa, (s) => s.nunggak),
  };
}

export const rp = (n) => (n < 0 ? '-' : '') + 'Rp ' + Math.abs(n).toLocaleString('id-ID');
export const tgl = (iso, opsi = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { ...opsi, timeZone: 'UTC' }) : 'Tanpa tanggal';
export const lama = (m) => (m < 4 ? `${m} minggu` : `${m} minggu (±${Math.round(m / 4)} bulan)`);
export const pesanTagihan = (s, hariIni) =>
  `Halo ${s.nama}, info Dompet Kas per ${tgl(hariIni)}:\n• Nunggak iuran: ${rp(s.nunggak)}\n• Hutang (pinjaman + denda): ${rp(s.hutang)}\nTotal: ${rp(s.total)}\nMohon segera dibayar ya. Terima kasih 🙏`;
