# Changelog — Chesa Laundry Semarang

Seluruh perubahan penting pada repositori ini dicatat secara ringkas di dokumen ini.

## [Belum Dirilis / Pembaruan Terbaru]

### Ditambahkan
- Dokumentasi proyek di root (`README.md`), panduan kolaborasi (`CONTRIBUTING.md`), panduan operasional (`docs/panduan-pengguna-dan-pemilik.md`), dan kontrak Supabase (`docs/integrasi-supabase.md`).
- Template konfigurasi environment (`.env.example`) serta pembaruan `.gitignore`.
- Fitur pelanggan: tombol **Pesan Lagi (Reorder)**, **Minta Ubah / Batal Jemput** saat status `MENUNGGU_JEMPUT`, dan modal **Beri Ulasan / Keluhan** (rating 1–5 bintang) pada pesanan `SELESAI` (`src/lib/customerOrderActions.js`, `src/features/customer/OrderFeedbackModal.jsx`).
- Fitur admin: pencarian order, filter **Sesi Pagi / Sore**, filter & badge **Prioritas Kilat/1 Hari** (`src/lib/orderFilters.js`, `src/features/admin/OrderQueueToolbar.jsx`).
- Fitur admin: template pesan WhatsApp cepat sesuai status pesanan (`src/lib/whatsappTemplates.js`).
- Integrasi halaman mandiri `/cek-cucian.html` dari kartu order admin melalui tombol **Cek Potong** serta dukungan parameter query `?kode=` (`src/lib/cekCucianLink.js`, `public/cek-cucian/halaman.js`).
- Ringkasan estimasi durasi pengerjaan dan aturan gratis jemput min. 3 kg di keranjang pelanggan (`src/lib/orderEstimate.js`).
- Unit test tambahan pada `tests/` untuk seluruh modul helper baru (`node --test`).

### Diperbaiki
- Nilai default jadwal penjemputan pada form pelanggan disesuaikan menjadi `'Sore'` agar cocok dengan ID `PICKUP_SLOTS` (`'Pagi'` / `'Sore'`).
