# Panduan Kontribusi — Chesa Laundry Semarang

Terima kasih sudah ikut berkontribusi pada pengembangan aplikasi web **Chesa Laundry Semarang**. Berikut panduan singkat agar pekerjaan tim tetap rapi dan tidak saling menimpa.

## Persiapan Awal

1. Pastikan Node.js (disarankan v20 atau v22 LTS) dan npm sudah terpasang.
2. Instal dependensi dari lockfile:
   ```bash
   npm ci
   ```
3. Salin `.env.example` menjadi `.env`, lalu isi kredensial Supabase proyek tim (`VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`). **Jangan pernah commit file `.env` atau `.env.local` ke repositori.**

## Alur Perubahan & Pengujian

1. Ambil pembaruan terbaru dari `main` sebelum mulai mengerjakan fitur atau perbaikan.
2. Simpan logika bisnis murni di folder `src/lib/` dan komponen UI terpisah di `src/components/` atau `src/features/` agar mudah diuji dan tidak menumpuk di `src/App.jsx`.
3. Tambahkan atau perbarui unit test di folder `tests/` untuk setiap logika baru.
4. Sebelum melakukan commit/push, wajib pastikan pengujian dan build produksi berjalan bersih:
   ```bash
   npm test
   npm run build
   ```

## Konvensi Pesan Commit

Gunakan awalan yang jelas sesuai jenis perubahan:
- `feat:` untuk penambahan fitur baru (mis. `feat(admin): tambah filter sesi jemput`)
- `fix:` untuk perbaikan bug
- `docs:` untuk dokumentasi (`README.md`, folder `docs/`, `CONTRIBUTING.md`)
- `ci:` atau `chore:` untuk konfigurasi build, CI, atau kebersihan repositori
- `test:` untuk penambahan atau perbaikan pengujian
