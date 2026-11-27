# Panduan pemasangan Dompet Kas

Tidak perlu `npm install`. XAMPP dan Supabase tidak dipakai.

## 1. Siapkan Google Sheets
1. Unggah file Excel kas ke Google Drive, buka, lalu pilih **File > Simpan sebagai Google Spreadsheet**. Pakai hasil konversinya, bukan file .xlsx.
2. **Jangan ubah** nama sheet: Pemasukan Kas, Pengeluaran Kas, Pinjaman Kas, Keterlambatan, Pelanggaran Buku, Ringkasan Saldo.
3. Jangan ubah judul kolom "Nama Siswa", "Tanggal", "Total Dibayar", dan label "Saldo Kas Tahun Lalu". Urutan kolom di Pengeluaran dan Pinjaman juga jangan diubah.
4. Perbaiki rumus sisa hutang di Pinjaman Kas. Di H5 isi `=IF(F5=TRUE, 0, D5)`, lalu salin ke bawah. (Jika Sheets menolak koma, ganti dengan titik koma.)
5. Cek tanggal "Isian Lem Tembak" (9 November atau 11 September?) dan samakan kategori.
6. Salin **SHEET_ID** dari alamat: `docs.google.com/spreadsheets/d/SHEET_ID/edit`

Siswa baru: tambahkan di Pemasukan Kas, Keterlambatan, dan Pelanggaran Buku dengan nama yang sama persis, dan isi kolom No. Letakkan di atas baris TOTAL, lalu pastikan rumus totalnya ikut mencakup baris baru.

## 2. Buat akses baca (Google Cloud)
1. Buka console.cloud.google.com dengan akun Google pribadi, buat project baru.
2. **APIs & Services > Library**, cari **Google Sheets API**, tekan **Enable**.
3. **IAM & Admin > Service Accounts > Create service account**. Tidak perlu memberi role.
4. Buka akun itu, **Keys > Add key > Create new key > JSON**. Sebuah file terunduh.
5. Di Google Sheets, tekan **Share**, masukkan `client_email` dari file JSON sebagai **Viewer**.

**File JSON itu rahasia.** Jangan dimasukkan ke folder proyek, GitHub, atau chat.

## 3. Coba di laptop (boleh dilewati)
1. Pasang Node.js 22, buka folder `dompetkas` di VS Code.
2. Salin `.env.example` menjadi `.env`, lalu isi. `GOOGLE_PRIVATE_KEY` diisi nilai `private_key` dari JSON, dalam tanda kutip ganda.
3. Di terminal: `node server.js`, lalu buka http://localhost:3000

Tanpa `.env`, web menampilkan **data contoh** (tombol bendahara butuh `BENDAHARA_PIN`).

## 4. Simpan ke GitHub
Di VS Code buka tab **Source Control > Publish to GitHub**, pilih **private repository**.

## 5. Terbitkan di Vercel
1. **Add New > Project**, pilih repo tadi. Nama project: `dompetkas`.
2. Framework Preset: **Other**. Biarkan pengaturan build kosong.
3. Isi **Environment Variables**:

| Nama | Isi |
| --- | --- |
| SHEET_ID | dari langkah 1 |
| GOOGLE_CLIENT_EMAIL | `client_email` dari JSON |
| GOOGLE_PRIVATE_KEY | `private_key` dari JSON, tanpa tanda kutip |
| BENDAHARA_PIN | PIN pilihanmu, minimal 6 angka |

4. Tekan **Deploy**. Jika variabel diubah setelahnya, lakukan **Redeploy**.

Jika `dompetkas.vercel.app` sudah dipakai orang lain, Vercel memberi alamat lain. Kamu bisa menggantinya di **Settings > Domains**.

## 6. Periksa setelah terbit
- Tidak ada tulisan "data contoh".
- Saldo di web sama dengan sheet Ringkasan Saldo.
- Ubah satu centang di Sheets, tunggu sekitar 1 menit, pastikan web ikut berubah.
- Di HP bendahara, coba **Kirim tagihan** ke nomor sendiri.
- Unduh PNG dari HP.
