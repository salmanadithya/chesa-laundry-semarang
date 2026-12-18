# Chesa Laundry Semarang

Aplikasi web manajemen layanan laundry antar-jemput untuk **Chesa Laundry Semarang** (Jl. Durian Raya No. 15A, Pedalangan, Kec. Banyumanik, Kota Semarang). Aplikasi ini mencakup portal pemesanan pelanggan dan dashboard operasional pemilik outlet.

## Fitur Utama

### Portal Pelanggan
- **Pemesanan Antar-Jemput Online**: Pilih layanan kiloan atau satuan, atur titik lokasi penjemputan melalui peta interaktif (`Leaflet` + OpenStreetMap), serta pilih sesi penjemputan (**Sesi Pagi** / **Sesi Sore**).
- **Akun Member & Lacak Pesanan**: Masuk menggunakan nomor WhatsApp dan PIN opsional, atau lacak pesanan menggunakan kode order (`ORD-...`) dan 4 digit terakhir nomor WhatsApp.
- **Pembayaran QRIS & COD**: Tampilan tagihan hasil penimbangan, QRIS dinamis / poster QRIS outlet, unggah bukti transfer, serta opsi tunai (COD).
- **Pemantauan Progres & Nota Digital**: Pantau 5 tahap produksi (`Cuci`, `Keringkan`, `Jemur`, `Gosok`, `Packing`), lihat nota digital, dan chat langsung dengan admin.

### Dashboard Pemilik / Petugas
- **Optimasi Rute Penjemputan**: Pemetaan titik jemput pelanggan beserta navigasi Google Maps dan rute pulang ke outlet.
- **Penimbangan & Verifikasi Pembayaran**: Input berat/kuantitas per item layanan, unggah foto bukti timbangan, terbitkan tagihan, dan verifikasi bukti transfer QRIS.
- **Antrean Produksi & Pengantaran**: Pembaruan tahap produksi per pesanan hingga siap diantar.
- **Laporan Keuangan & Arus Kas**: Rekap harian/bulanan/tahunan pemasukan online, pemasukan manual outlet, pengeluaran, grafik arus kas, dan ekspor Excel.
- **Lembar Cek Cucian (`/cek-cucian.html`)**: Halaman khusus petugas untuk mencocokkan jumlah pakaian per jenis saat diterima dan saat dikemas ([panduan cek cucian](./docs/cek-cucian.md)).

## Teknologi

- **Frontend**: React 18, Vite 6, Tailwind CSS, Lucide React
- **Peta & Rute**: Leaflet, React Leaflet, Nominatim & OSRM
- **Backend & Storage**: Supabase (`@supabase/supabase-js`)
- **Utilitas**: `qrcode`, `recharts`, `xlsx`
- **Pengujian**: Node.js built-in test runner (`node --test`)

## Struktur Direktori

```text
├── docs/                  # Panduan fitur operasional (cek-cucian.md)
├── public/
│   ├── cek-cucian.html    # Halaman mandiri cek cucian per potong
│   └── cek-cucian/        # Logika & stylesheet lembar cek cucian
├── src/
│   ├── App.jsx            # Portal pelanggan & dashboard admin
│   ├── components/        # Komponen UI bersama (peta, dialog, modal privasi)
│   ├── features/admin/    # Modul login admin & pengaturan zona bahaya
│   ├── hooks/             # Custom React hooks
│   └── lib/               # Utilitas bisnis (tarif, jadwal, rute, QRIS, storage)
├── tests/                 # Unit test (node --test)
└── vercel.json            # Konfigurasi deployment Vercel
```

## Menjalankan Secara Lokal

1. Instal dependensi:
   ```bash
   npm ci
   ```
2. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
3. Jalankan pengujian unit:
   ```bash
   npm test
   ```
4. Buat build produksi:
   ```bash
   npm run build
   ```
