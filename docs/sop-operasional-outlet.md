# SOP Operasional Outlet — Mengatasi Kendala Fisik di Lapangan

Dokumen ini melengkapi sistem web dengan prosedur operasional standar (SOP) untuk kendala fisik yang ditemukan pada hasil wawancara ([Transkrip_20261123_172626.txt](../Transkrip_20261123_172626.txt) dan [RANGKUMAN DAN IDENTIFIKASI MASALAH.txt](../RANGKUMAN%20DAN%20IDENTIFIKASI%20MASALAH.txt)) tanpa perlu mengubah kode aplikasi.

## 1. Pengelolaan 1 Mesin Pengering & Cuaca Hujan (Mencegah Bau Apek)

Karena outlet baru memiliki **1 unit mesin pengering** dan pengeringan masih dipengaruhi cuaca saat musim hujan:
1. **Aturan Prioritas Pengering**:
   - **Prioritas 1**: Pesanan `Cuci Kilat (4 Jam)` dan `Cuci 1 Hari Selesai` langsung masuk mesin pengering setelah cuci.
   - **Prioritas 2**: Bahan tebal (`Bed Cover`, `Selimut`, celana jeans, handuk) saat cuaca mendung/hujan.
   - **Reguler (`48 Jam`)**: Dijemur di area berventilasi saat cuaca cerah, dan hanya masuk mesin pengering jika kelembapan tinggi agar tidak berbau apek.
2. **Pemisahan Pakaian Basah Hujan**:
   - Cucian pelanggan yang dijemput dalam keadaan basah kehujanan langsung ditandai catatan di order dan segera diproses cuci tanpa ditumpuk lama di keranjang tertutup.

## 2. Jeda Pendinginan Setelah Setrika Uap (1–2 Jam)

Sesuai karakteristik setrika uap di outlet, uap panas yang langsung terbungkus plastik dapat menimbulkan embun dan bau apek:
1. Setelah tahap `Gosok` (Setrika / Gosok), gantung atau susun rapi pakaian pada **rak pendinginan berlabel kode order (`ORD-...`)** selama **1–2 jam**.
2. Petugas baru menekan tombol lanjut ke tahap `Packing` di dashboard admin setelah pakaian benar-benar kering dan dingin.

## 3. Pencegahan Pakaian Terselip atau Tertukar

1. Tetap jalankan aturan **1 mesin cuci untuk 1 pelanggan** (tidak mencampur order berbeda).
2. Tempelkan label kode order (`ORD-...`) pada keranjang fisik sejak tiba di outlet untuk ditimbang.
3. Saat menerima dan sebelum mengemas, buka halaman cek cucian dari tombol **Cek Potong** (`/cek-cucian.html?kode=ORD-...`) untuk menghitung jumlah per jenis pakaian ([panduan cek cucian](./cek-cucian.md)).

## 4. Kejelasan Ketentuan Berat Minimum & Ongkos Antar-Jemput

Agar tidak terjadi kesalahpahaman dengan pelanggan saat penjemputan:
- **Berat minimum cucian kiloan**: 2 kg (pesanan 1 potong atau di bawah 2 kg diarahkan ke layanan **Satuan** atau **Express** sesuai kesepakatan di awal).
- **Gratis antar-jemput**: Berlaku untuk pesanan minimal **3 kg** dalam radius **5 km** dari Jl. Durian Raya No. 15A; di bawah 3 kg dikenakan ongkos jemput **Rp 5.000** sesuai konfigurasi outlet.
