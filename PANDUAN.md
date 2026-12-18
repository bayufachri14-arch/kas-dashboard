# PANDUAN (versi mudah)

Total waktu sekitar 15 menit. Ikuti urut, jangan ada yang dilewati.

## A. Buat Firebase (database gratis)
1. Buka https://console.firebase.google.com lalu login dengan Gmail Anda (ini akan jadi Gmail **admin**).
2. Klik **Create a project** → beri nama `kas-sains-data` → Continue sampai selesai (Google Analytics boleh dimatikan).
3. Menu kiri **Build → Firestore Database → Create database** → pilih lokasi `asia-southeast2 (Jakarta)` → pilih **Production mode** → Enable.
4. Menu kiri **Build → Authentication → Get started → Google → Enable** → isi support email → Save.

## B. Ambil konfigurasi
1. Klik ikon roda gigi → **Project settings**.
2. Scroll ke **Your apps** → klik ikon **`</>`** (Web) → beri nama bebas → Register app.
3. Akan muncul kode `firebaseConfig`. Salin 4 nilai (`apiKey`, `authDomain`, `projectId`, `appId`) ke file **firebase-config.js**.
4. Di file yang sama, ganti `emailanda@gmail.com` dengan Gmail admin Anda.

## C. Pasang aturan keamanan
1. Firestore Database → tab **Rules**.
2. Hapus isinya, tempel seluruh isi file **firestore.rules**.
3. Ganti `emailanda@gmail.com` (huruf kecil semua) dengan Gmail admin yang sama, lalu klik **Publish**.

## D. Coba di komputer
1. Buka folder di VS Code → install ekstensi **Live Server**.
2. Klik kanan `index.html` → **Open with Live Server**.
3. Firebase → Authentication → Settings → **Authorized domains** → Add domain: `localhost`.
4. Klik **Masuk dengan Google** memakai Gmail admin.
5. Di panel **Kelola** klik **Impor rekap lama (Sep–Feb)**. Semua data dari PDF masuk otomatis (88 transaksi, 42 mahasiswa).

## E. Upload ke GitHub
1. Buat akun di https://github.com → **New repository** → nama `kas-dashboard`, Public.
2. Di VS Code buka Terminal, ketik:
```
git init
git add .
git commit -m "Dashboard kas"
git branch -M main
git remote add origin https://github.com/USERNAME/kas-dashboard.git
git push -u origin main
```
3. Di GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
4. Tunggu 1–2 menit. Link Anda: `https://USERNAME.github.io/kas-dashboard/`
5. Firebase → Authentication → Authorized domains → Add domain: `USERNAME.github.io`.

## F. Bagikan
- **Pelihat:** kirim link saja, tanpa login.
- **Editor:** login sebagai admin → panel **Kelola → Editor** → isi Gmail teman → Tambah. Setelah login dengan Gmail itu, form input muncul.

## Masalah umum
- *Muncul "Firebase belum diatur"*: `firebase-config.js` belum diisi.
- *"Anda tidak punya akses editor"*: Gmail belum didaftarkan, atau aturan di langkah C belum di-Publish.
- *Tidak bisa login di link GitHub*: domain `USERNAME.github.io` belum ditambahkan (E5).
