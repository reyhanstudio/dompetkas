import { hitung, rp, tgl, lama, pesanTagihan, hariIniWIB, IURAN, DENDA, KELIPATAN, POIN_BUKU } from './hitung.js';
import { siapkanHuruf, gambarKartu, namaFile, keBlob, unduh, buatZip } from './kartu.js';

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const isi = $('#isi');
let data, h, jejak, sudahAnimasi = false;
const saring = { bulan: '', kategori: '', cari: '' };
let bendahara = false;
try { bendahara = sessionStorage.getItem('bendahara') === '1'; } catch {}

const MENU = [['beranda', 'Beranda'], ['iuran', 'Iuran'], ['pengeluaran', 'Pengeluaran'], ['pinjaman', 'Pinjaman'], ['denda', 'Denda'], ['kartu', 'Kartu Siswa'], ['aturan', 'Aturan']];

function roti(t) {
  const el = $('#roti'); el.textContent = t; el.classList.add('tampil');
  clearTimeout(roti.t); roti.t = setTimeout(() => el.classList.remove('tampil'), 3500);
}

const rute = () => {
  const [hal, ...sisa] = location.hash.slice(1).split('/');
  let arg = '';
  try { arg = decodeURIComponent(sisa.join('/')); } catch {}
  return { hal: hal || 'beranda', arg };
};
const cari = (nama) => h.siswa.find((s) => s.nama === nama);
const tautan = (s) => `#siswa/${encodeURIComponent(s.nama)}`;
const cap = (merah, t) => `<span class="cap ${merah ? 'merah' : ''}">${t}</span>`;
const bagian = (no, judul, badan, lanjut = '') => `<section class="bagian"><header>${no ? `<i>${no}</i>` : ''}<h2>${judul}</h2>${lanjut}</header>${badan}</section>`;
const buku = (baris) => `<ul class="buku">${baris.map(([l, n]) => `<li><span>${l}</span><span></span><b>${n}</b></li>`).join('')}</ul>`;
const pilihNama = () => `<select data-pilih aria-label="Pilih nama siswa"><option value="">Pilih namamu</option>${h.siswa.map((s) => `<option value="${esc(s.nama)}">${esc(s.nama)}</option>`).join('')}</select>`;

function grafik() {
  const bulan = {};
  const ambil = (t) => (bulan[t.slice(0, 7)] ??= { masuk: 0, keluar: 0 });
  data.siswa.forEach((s) => s.bayar.forEach((b, i) => { if (b) ambil(data.minggu[i]).masuk += IURAN; }));
  data.pengeluaran.forEach((p) => { if (p.tanggal) ambil(p.tanggal).keluar += p.jumlah; });
  const urut = Object.keys(bulan).sort();
  const maks = Math.max(1, ...urut.flatMap((k) => [bulan[k].masuk, bulan[k].keluar]));
  const nama = (k, o) => tgl(`${k}-01`, o);
  return `<div class="clay"><div class="grafik">${urut.map((k) => `<button class="bulan" type="button" aria-pressed="false" data-info="${nama(k, { month: 'long', year: 'numeric' })}: iuran ${rp(bulan[k].masuk)}, pengeluaran ${rp(bulan[k].keluar)}"><span class="batang"><i class="${bulan[k].masuk ? '' : 'nol'}" style="height:${(bulan[k].masuk / maks) * 100}%"></i><i class="${bulan[k].keluar ? '' : 'nol'}" style="height:${(bulan[k].keluar / maks) * 100}%"></i></span>${nama(k, { month: 'short' })}</button>`).join('')}</div>
  <p class="kunci"><span><i></i>Iuran menurut bulan tagihan</span><span><i style="background:var(--koral)"></i>Pengeluaran</span></p>
  <p class="redup" id="info-grafik">Sentuh sebuah bulan untuk melihat angkanya.</p></div>`;
}

const barisKeluar = (daftar) => daftar.length ? `<ul class="daftar dua">${daftar.map((p) => `<li class="clay"><div class="atas"><div><h3>${esc(p.ket)}</h3><p class="redup">${tgl(p.tanggal)}${p.pj ? `, oleh ${esc(p.pj)}` : ''}</p></div><b class="angka">${rp(p.jumlah)}</b></div><p style="margin:10px 0 0"><span class="cap">${esc(p.kategori)}</span></p></li>`).join('')}</ul>` : '<p>Tidak ada pengeluaran untuk pilihan ini.</p>';
const terbaru = () => [...data.pengeluaran].sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));

const petak = (s) => `<div class="petak">${s.status.map((x) => {
  const label = { lunas: 'Lunas', muka: 'Muka', nunggak: 'Nunggak', belum: 'Nanti' }[x.s];
  return `<span class="${x.s}"><b>${tgl(x.t, { day: 'numeric', month: 'short' })}</b>${label}</span>`;
}).join('')}</div>`;
const ringkasIuran = (s) => s.mingguNunggak ? cap(true, `Nunggak ${lama(s.mingguNunggak)}`) : cap(false, s.mingguMuka ? `Bayar di muka ${s.mingguMuka} minggu` : 'Lunas');

const kartuDenda = (judul, d, satuan) => `<li class="clay"><div class="atas"><h3>${judul}</h3>${d.sisa ? cap(true, `Sisa ${rp(d.sisa)}`) : cap(false, 'Tidak ada sisa')}</div>
  ${buku([[`Total ${satuan}`, d.total], ['Denda', rp(d.denda)], ['Sudah dibayar', rp(d.dibayar)], [`Disimpan ke berikutnya`, `${d.simpanan} ${satuan}`]])}
  ${d.catatan.length ? `<details><summary>Lihat catatan per minggu</summary>${buku(d.catatan.map((x) => [tgl(x.t), satuan === 'menit' ? `${x.n} menit` : `${x.n} kali`]))}</details>` : ''}</li>`;

const halaman = {
  beranda: () => `<div class="hero"><div class="dompet"><span class="kancing"></span><p>Saldo kas bersih saat ini</p><p class="nilai" id="saldo">${rp(h.saldo)}</p><p>Uang yang seharusnya ada di bendahara.</p></div>
    <div class="clay pilih"><h2>Cek punyamu</h2><p class="redup">Lihat tanggungan dan unduh kartumu.</p>${pilihNama()}</div></div>
    <div class="kisi"><div>${bagian('01', 'Asal saldo', buku([['Saldo tahun lalu', rp(h.saldoAwal)], ['Iuran mingguan', rp(h.iuran)], ['Denda keterlambatan', rp(h.dendaTelat)], ['Denda buku', rp(h.dendaBuku)], ['Pengeluaran', rp(-h.keluar)], ['Pinjaman belum kembali', rp(-h.pinjamanAktif)]]))}</div>
    <div>${bagian('02', 'Arus kas', grafik())}</div></div>
    ${bagian('03', 'Pengeluaran terbaru', barisKeluar(terbaru().slice(0, 4)), '<a href="#pengeluaran">Lihat semua</a>')}`,

  iuran: () => `<h1>Iuran mingguan</h1><p>${rp(IURAN)} per minggu. Terkumpul ${rp(h.iuran)}, belum dibayar ${rp(h.totalNunggak)}.</p>
    <input id="cari" type="search" placeholder="Cari nama" aria-label="Cari nama" value="${esc(saring.cari)}" style="margin-bottom:16px">
    <ul class="daftar dua">${h.siswa.map((s) => `<li class="clay" data-nama="${esc(s.nama.toLowerCase())}"><div class="atas"><h3><a href="${tautan(s)}">${esc(s.nama)}</a></h3>${ringkasIuran(s)}</div><details><summary>Lihat per minggu</summary>${petak(s)}</details></li>`).join('')}</ul>`,

  pengeluaran: () => {
    const bulan = [...new Set(data.pengeluaran.map((p) => p.tanggal?.slice(0, 7)).filter(Boolean))].sort();
    const kategori = [...new Set(data.pengeluaran.map((p) => p.kategori))].sort();
    const pilihan = data.pengeluaran.length ? terbaru().filter((p) => (!saring.bulan || p.tanggal?.startsWith(saring.bulan)) && (!saring.kategori || p.kategori === saring.kategori)) : [];
    const opsi = (v, t, aktif) => `<option value="${esc(v)}" ${v === aktif ? 'selected' : ''}>${esc(t)}</option>`;
    return `<h1>Pengeluaran</h1><div class="saring"><select data-saring="bulan" aria-label="Bulan">${opsi('', 'Semua bulan', saring.bulan)}${bulan.map((b) => opsi(b, tgl(`${b}-01`, { month: 'long', year: 'numeric' }), saring.bulan)).join('')}</select>
      <select data-saring="kategori" aria-label="Kategori">${opsi('', 'Semua kategori', saring.kategori)}${kategori.map((k) => opsi(k, k, saring.kategori)).join('')}</select></div>
      <p>Total tampil: <b>${rp(pilihan.reduce((a, p) => a + p.jumlah, 0))}</b></p>${barisKeluar(pilihan)}`;
  },

  pinjaman: () => `<h1>Pinjaman darurat</h1><p>Belum kembali: <b>${rp(h.pinjamanAktif)}</b></p><ul class="daftar dua">${[
    ...h.siswa.flatMap((s) => s.pinjaman.length ? s.pinjaman : [{ nama: s.nama }]),
    ...data.pinjaman.filter((p) => !p.dikenal),
  ].map((p) => `<li class="clay atas"><div><h3>${esc(p.nama)}</h3><p class="redup">${p.jumlah ? rp(p.jumlah) : '-'}${p.dikenal === false ? '. Nama tidak cocok dengan daftar siswa' : ''}</p></div>${p.jumlah ? cap(!p.lunas, p.lunas ? 'Lunas' : 'Belum') : '<span>-</span>'}</li>`).join('')}</ul>`,

  denda: () => `<h1>Denda</h1>${h.siswa.map((s) => bagian('', `<a href="${tautan(s)}">${esc(s.nama)}</a>`, `<ul class="daftar dua">${kartuDenda('Keterlambatan', s.telat, 'menit')}${kartuDenda('Tidak membawa buku', s.buku, 'poin')}</ul>`)).join('')}`,

  kartu: () => `<h1>Kartu siswa</h1><div class="clay" style="max-width:480px"><p style="margin-top:0">Pilih nama untuk melihat dan mengunduh kartunya.</p>${pilihNama()}</div>`,

  aturan: () => `<h1>Aturan</h1><ul class="daftar dua">
    <li class="clay"><h3>Iuran</h3><p>${rp(IURAN)} per minggu. Dihitung nunggak sejak tanggal yang tertera, sampai dicentang lunas.</p></li>
    <li class="clay"><h3>Keterlambatan</h3><p>Menit terlambat dijumlahkan. Setiap ${KELIPATAN} menit dikenai ${rp(DENDA)}. Sisa menit disimpan.</p></li>
    <li class="clay"><h3>Buku pelajaran</h3><p>Setiap kali tidak membawa buku bernilai ${POIN_BUKU} poin. Setiap ${KELIPATAN} poin dikenai ${rp(DENDA)}.</p></li>
    <li class="clay"><h3>Hutang</h3><p>Pinjaman yang belum kembali ditambah sisa kedua denda.</p></li></ul>`,

  siswa: (nama) => {
    const s = cari(nama);
    if (!s) return '<h1>Nama tidak ditemukan</h1><p>Mungkin sudah diubah di spreadsheet.</p><a class="tombol utama" href="#beranda">Kembali</a>';
    return `<a class="tombol kecil" href="#beranda">Kembali ke dashboard umum</a><h1>${esc(s.nama)}</h1>
    <div class="kisi"><div><canvas class="pratinjau" id="pratinjau" width="1080" height="1350" role="img" aria-label="Kartu ${esc(s.nama)}: total harus dibayar ${rp(s.total)}"></canvas>
      <div class="baris-tombol"><button class="tombol utama" data-unduh="png" type="button">Unduh PNG</button><button class="tombol" data-unduh="jpg" type="button">Unduh JPG</button></div></div>
    <div><div class="clay">${buku([['Hutang', rp(s.hutang)], ['Nunggak iuran', rp(s.nunggak)], ['Total harus dibayar', rp(s.total)], ['Sudah dibayar', rp(s.dibayar)]])}</div>
      ${bagian('', 'Pinjaman', s.pinjaman.length ? buku(s.pinjaman.map((p) => [p.lunas ? 'Lunas' : 'Belum', rp(p.jumlah)])) : '<p>-</p>')}</div></div>
    ${bagian('', 'Iuran', `<div class="clay">${ringkasIuran(s)}${petak(s)}</div>`)}
    ${bagian('', 'Denda', `<ul class="daftar dua">${kartuDenda('Keterlambatan', s.telat, 'menit')}${kartuDenda('Tidak membawa buku', s.buku, 'poin')}</ul>`)}`;
  },

  bendahara: () => {
    if (!bendahara) return `<h1>Masuk bendahara</h1><form class="clay" id="form-pin" style="max-width:420px"><label for="pin">PIN</label><input id="pin" type="password" inputmode="numeric" autocomplete="off" required><div class="baris-tombol"><button class="tombol utama">Masuk</button></div></form>`;
    const daftar = h.siswa.filter((s) => s.total > 0).sort((a, b) => b.total - a.total);
    return `<h1>Daftar penunggak</h1><p>${daftar.length} siswa, total ${rp(daftar.reduce((a, s) => a + s.total, 0))}.</p>
    <div class="baris-tombol" style="margin-bottom:20px"><button class="tombol utama" id="semua" type="button">Unduh semua kartu</button><button class="tombol" id="keluar" type="button">Keluar</button></div>
    <ul class="daftar dua">${daftar.map((s) => `<li class="clay"><div class="atas"><h3><a href="${tautan(s)}">${esc(s.nama)}</a></h3><b class="angka merah-teks">${rp(s.total)}</b></div>
      ${buku([['Nunggak iuran', rp(s.nunggak)], ['Hutang', rp(s.hutang)]])}<div class="baris-tombol"><button class="tombol utama kecil" type="button" data-kirim="${esc(s.nama)}">Kirim tagihan</button><button class="tombol kecil" type="button" data-salin="${esc(s.nama)}">Salin pesan</button></div></li>`).join('') || '<li>Semua siswa sudah lunas.</li>'}</ul>`;
  },
};

function gambar() {
  if (!h) return;
  const r = rute();
  const hal = Object.hasOwn(halaman, r.hal) ? r.hal : 'beranda';
  const buka = [...isi.querySelectorAll('details')].map((d) => d.open);
  document.body.classList.toggle('mode-siswa', hal === 'siswa');
  isi.innerHTML = (data.contoh ? '<p class="contoh">Ini data contoh. Google Sheets belum disambungkan.</p>' : '') + halaman[hal](r.arg);
  if (isi.dataset.rute === location.hash) isi.querySelectorAll('details').forEach((d, i) => { d.open = buka[i]; });
  isi.dataset.rute = location.hash;
  document.querySelectorAll('nav a').forEach((a) => a.toggleAttribute('aria-current', false));
  document.querySelectorAll(`nav a[href="#${hal}"]`).forEach((a) => a.setAttribute('aria-current', 'page'));
  if (hal === 'iuran') saringNama();
  if (hal === 'siswa' && cari(r.arg)) siapkanHuruf().then(() => {
    const c = $('#pratinjau'), s = cari(rute().arg);
    if (c && s) c.getContext('2d').drawImage(gambarKartu(s, h.hariIni), 0, 0);
  });
  if (hal === 'beranda') animasiSaldo();
}

function animasiSaldo() {
  if (sudahAnimasi) return;
  sudahAnimasi = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const mulai = performance.now();
  const langkah = (t) => {
    const el = $('#saldo'); if (!el) return;
    const p = Math.min(1, Math.max(0, (t - mulai) / 800));
    el.textContent = rp(Math.round(h.saldo * (1 - (1 - p) ** 3)));
    if (p < 1) requestAnimationFrame(langkah);
  };
  requestAnimationFrame(langkah);
}

function saringNama() {
  const q = saring.cari.toLowerCase();
  isi.querySelectorAll('[data-nama]').forEach((li) => { li.hidden = !li.dataset.nama.includes(q); });
}

async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch { return false; }
}

async function kirimTagihan(nama) {
  const s = cari(nama);
  const pesan = pesanTagihan(s, h.hariIni);
  const file = new File([keBlob(gambarKartu(s, h.hariIni))], namaFile(s, h.hariIni, 'png'), { type: 'image/png' });
  const tersalin = salin(pesan); // tanpa await agar menu Bagikan tetap boleh dibuka
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: pesan }); roti('Kalau teks tidak ikut, tempel di keterangan gambar.'); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  unduh(file, file.name);
  roti((await tersalin) ? 'Kartu diunduh dan pesan disalin.' : 'Kartu diunduh. Pesan gagal disalin, coba "Salin pesan".');
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('button, a');
  if (!el) return;
  if (el.id === 'tema') {
    const gelap = (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
    document.documentElement.dataset.theme = gelap ? 'light' : 'dark';
    try { localStorage.setItem('tema', document.documentElement.dataset.theme); } catch {}
    el.textContent = gelap ? 'Mode gelap' : 'Mode terang';
  }
  if (el.id === 'buka-lainnya') $('#lainnya').showModal();
  if (el.closest('#lainnya')) $('#lainnya').close();
  if (!h) return;
  if (el.dataset.info) {
    isi.querySelectorAll('.bulan').forEach((b) => b.setAttribute('aria-pressed', b === el));
    $('#info-grafik').textContent = el.dataset.info;
  }
  if (el.dataset.unduh) {
    const s = cari(rute().arg), ext = el.dataset.unduh;
    await siapkanHuruf();
    unduh(keBlob(gambarKartu(s, h.hariIni), ext === 'jpg' ? 'image/jpeg' : 'image/png'), namaFile(s, h.hariIni, ext));
  }
  if (el.dataset.kirim) kirimTagihan(el.dataset.kirim);
  if (el.dataset.salin) roti((await salin(pesanTagihan(cari(el.dataset.salin), h.hariIni))) ? 'Pesan disalin.' : 'Pesan gagal disalin. Izinkan akses papan klip.');
  if (el.id === 'semua') {
    await siapkanHuruf();
    const berkas = [];
    for (const [i, s] of h.siswa.entries()) berkas.push({ nama: `${i + 1}-${namaFile(s, h.hariIni, 'png')}`, data: new Uint8Array(await keBlob(gambarKartu(s, h.hariIni)).arrayBuffer()) });
    unduh(buatZip(berkas), `semua-kartu-${h.hariIni}.zip`);
    roti(`${berkas.length} kartu diunduh dalam satu file ZIP.`);
  }
  if (el.id === 'keluar') { bendahara = false; try { sessionStorage.removeItem('bendahara'); } catch {} gambar(); }
});

document.addEventListener('change', (e) => {
  if (e.target.matches('[data-pilih]') && e.target.value) location.hash = `siswa/${encodeURIComponent(e.target.value)}`;
  if (e.target.dataset.saring) { saring[e.target.dataset.saring] = e.target.value; gambar(); }
});
document.addEventListener('input', (e) => { if (e.target.id === 'cari') { saring.cari = e.target.value; saringNama(); } });
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'form-pin') return;
  e.preventDefault();
  const tombol = e.target.querySelector('button');
  tombol.disabled = true;
  try {
    const r = await fetch('/api/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: $('#pin').value }) });
    const j = await r.json();
    if (!j.ok) return roti(j.pesan || 'Tidak bisa masuk.');
    bendahara = true; try { sessionStorage.setItem('bendahara', '1'); } catch {}
    gambar();
  } catch { roti('Tidak tersambung. Periksa internet lalu coba lagi.'); }
  finally { tombol.disabled = false; }
});

async function muat() {
  const w = $('#waktu');
  try {
    const r = await fetch('/api/data');
    const j = await r.json();
    if (!r.ok) throw new Error(j.galat);
    const { diperbarui, ...badan } = j;
    const baru = JSON.stringify(badan) + hariIniWIB();
    w.classList.remove('galat');
    w.textContent = `Data diambil ${new Date(diperbarui).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB`;
    if (baru !== jejak) {
      jejak = baru; data = j; h = hitung(j);
      // Jangan menimpa isian PIN yang sedang diketik.
      if (!$('#form-pin')) gambar();
    }
  } catch (e) {
    w.classList.add('galat');
    w.textContent = h ? 'Gagal memperbarui. Angka di bawah adalah data terakhir yang berhasil diambil.' : `Data belum bisa dimuat. ${e.message || 'Periksa internet.'}`;
  }
}

$('.menu-atas').innerHTML = MENU.map(([k, t]) => `<a href="#${k}">${t}</a>`).join('');
$('.menu-bawah').innerHTML = '<a href="#beranda">Beranda</a><a href="#iuran">Iuran</a><a href="#kartu">Kartu</a><button type="button" id="buka-lainnya">Lainnya</button>';
$('#lainnya').innerHTML = `<ul class="daftar">${[...MENU.filter(([k]) => !['beranda', 'iuran', 'kartu'].includes(k)), ['bendahara', 'Bendahara']].map(([k, t]) => `<li><a class="tombol" href="#${k}">${t}</a></li>`).join('')}<li><form method="dialog"><button class="tombol utama" style="width:100%">Tutup</button></form></li></ul>`;
addEventListener('hashchange', () => { gambar(); scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) muat(); });
setInterval(() => { if (!document.hidden) muat(); }, 30000);
muat();
