# Menyambungkan Google Sheet dengan Dashboard

Hasil akhir:
- **Dashboard → Sheet:** 4 tab baru (`Data Ringkasan`, `Data Transaksi`, `Data Rekap`, `Data Mahasiswa`) selalu mengikuti dashboard.
- **Sheet → Dashboard:** isi baris baru di tab `Input Dashboard`, otomatis masuk dashboard.
- Tab lama Anda (Pemasukan, Buku Besar) tidak disentuh. Jadikan arsip.
- Jeda otomatis sekitar 1 menit.

## A. Buat kunci Firebase (sekali saja)
1. Firebase Console → klik roda gigi → **Project settings** → tab **Service accounts**.
2. Klik **Generate new private key** → **Generate key**. File `.json` akan terunduh.
3. Simpan dulu, jangan dibuka ke orang lain.

## B. Pasang skrip di Google Sheet
1. Buka Google Sheet **REKAP UANG KAS** (harus akun pemilik).
2. Menu **Extensions (Ekstensi) → Apps Script**.
3. Hapus semua isi `Code.gs`, tempel seluruh isi file **apps-script/Code.gs**, tekan **Ctrl + S**.
4. Kembali ke tab Sheet, tekan **F5**. Tunggu beberapa detik sampai muncul menu baru **Kas Dashboard**.

## C. Aktifkan
1. Menu **Kas Dashboard → 1. Tempel kunci Firebase**.
   - Kalau muncul permintaan izin: **Continue → pilih akun → Advanced → Go to ... (unsafe) → Allow**. Ini normal untuk skrip buatan sendiri.
   - Buka file `.json` dengan Notepad, **Ctrl + A**, **Ctrl + C**, tempel di kotak, klik OK.
2. Menu **Kas Dashboard → 2. Mulai sinkron otomatis** → izinkan kalau diminta.
3. Tab baru muncul. Selesai.

## D. Keamanan (penting)
- Hapus file `.json` dari folder Downloads setelah ditempel, atau simpan di tempat aman.
- **Jangan upload file kunci ke GitHub.** Folder proyek sudah punya `.gitignore` untuk menjaganya.
- Jangan beri orang lain akses **Editor** di Sheet. Editor Sheet bisa membuka skrip dan membaca kunci. Beri akses **Viewer** saja.

## Cara pakai
- **Input dari Sheet:** tab `Input Dashboard` → isi Tanggal, Tipe, Nama/NIM (pilih dari daftar), Nominal, Keterangan. Kolom Status berubah jadi **Terkirim**. Kalau tertulis **Error: ...**, perbaiki barisnya, nanti dicoba lagi otomatis.
- **Input dari dashboard:** seperti biasa. Muncul di tab `Data ...` dalam ±1 menit.
- **Hapus / koreksi:** lewat dashboard (tombol Hapus). Baris yang sudah "Terkirim" tidak bisa diedit di Sheet.
- Tab `Data ...` hanya untuk dibaca. Isinya ditimpa setiap sinkron, jadi jangan diedit.
- **Sinkron instan:** menu Kas Dashboard → Sinkronkan sekarang.
- **Berhenti:** menu Kas Dashboard → Hentikan sinkron otomatis.

## Masalah umum
- *Menu "Kas Dashboard" tidak muncul:* refresh Sheet (F5), tunggu 10 detik.
- *"Gagal login ke Firebase":* kunci salah tempel. Ulangi menu 1 dengan isi file `.json` lengkap.
- *"Firestore 403":* kunci bukan dari proyek `uang-kas-sains-data-2026`. Buat kunci baru dari proyek yang benar.
- *Data tidak berubah:* menu Sinkronkan sekarang. Kalau tetap tidak, buka Apps Script → **Executions** dan kirim screenshot pesan errornya.
