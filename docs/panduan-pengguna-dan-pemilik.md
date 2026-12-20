# Panduan Penggunaan Aplikasi — Pelanggan & Pemilik Outlet

Dokumen ini merangkum alur operasional harian aplikasi **Chesa Laundry Semarang** untuk kedua peran utama: **Pelanggan** dan **Pemilik / Petugas Outlet**.

---

## 1. Alur Pelanggan

1. **Masuk / Daftar Member (Opsional)**
   - Pelanggan dapat masuk atau mendaftar menggunakan **Nomor WhatsApp** (dan PIN 4 digit opsional) agar alamat, titik peta, dan riwayat pesanan tersimpan otomatis.
   - Pelanggan baru wajib menyetujui **Kebijakan Privasi (UU PDP)** sebelum data disimpan.
2. **Pesan Antar-Jemput Cucian**
   - Pilih layanan kategori **Kiloan** atau **Satuan** ke dalam keranjang.
   - Tentukan titik lokasi penjemputan melalui pencarian alamat, GPS perangkat, tempel koordinat Google Maps, atau geser pin di peta Leaflet.
   - Pilih tanggal penjemputan dan **Sesi Pagi (08.00–12.00 WIB)** atau **Sesi Sore (13.00–19.00 WIB)**. Untuk hari yang sama, pesan paling lambat pukul **11.30 WIB** untuk sesi pagi atau **18.30 WIB** untuk sesi sore. Setelah kedua sesi ditutup, formulir baru menawarkan tanggal besok.
   - Periksa tanggal dan sesi sebelum mengirim. Jika sesi ditutup saat formulir masih terbuka, pilih sesi atau tanggal lain.
   - Aturan layanan kurir: gratis antar-jemput minimal **3 kg** (kurang dari 3 kg dikenakan ongkos Rp 5.000) dalam radius maksimal **5 km** dari outlet (Jl. Durian Raya No. 15A, Pedalangan, Banyumanik).
3. **Lacak Pesanan & Pembayaran**
   - Gunakan kode order (`ORD-...`) dan **4 digit terakhir nomor WhatsApp** untuk melacak pesanan jika membuka dari perangkat baru.
   - Setelah admin menimbang di outlet dan menerbitkan tagihan, pilih pembayaran **QRIS** (unggah bukti transfer / nama pengirim) atau **Tunai / COD**.
4. **Pantau Produksi, Nota Digital, Reorder & Evaluasi**
   - Pantau 5 tahap produksi: `Cuci` → `Keringkan` → `Jemur` → `Gosok` → `Packing`.
   - Selama status masih `MENUNGGU_JEMPUT`, pelanggan dapat mengirim permintaan ubah jadwal atau batal jemput lewat tombol **Minta Ubah / Batal Jemput**.
   - Setelah cucian diterima dan berstatus `SELESAI`, pelanggan dapat melihat **Nota Digital**, mengklik **Pesan Lagi** untuk mengulang pesanan sebelumnya, atau mengirim rating & keluhan melalui **Beri Ulasan / Keluhan**.

---

## 2. Alur Pemilik & Petugas Outlet

1. **Login Dashboard Admin**
   - Masuk melalui halaman admin menggunakan email dan kata sandi akun yang terdaftar pada tabel `admin_users`.
2. **Optimasi Rute Penjemputan**
   - Di tab **Operasional Jemput & Cucian**, buka **Penjemputan mendatang** untuk melihat pesanan setelah hari ini. Pesanan tersebut masuk rute pada tanggal jemput sesuai WIB.
   - Periksa rute aktif dan buka navigasi **Google Maps**. Klik **Berangkatkan Kurir Sekarang** untuk memberangkatkan seluruh pesanan yang menunggu di rute aktif, lalu klik **Tiba di Outlet** per pesanan.
3. **Pencarian, Filter Sesi & Prioritas**
   - Gunakan toolbar filter untuk mencari berdasarkan kode order, nama pelanggan, nomor WA, atau alamat, serta memfilter **Sesi Pagi / Sesi Sore** atau mengaktifkan filter **Prioritas Kilat/1 Hari**.
4. **Penimbangan, Cek Potong & Verifikasi Bayar**
   - Masukkan berat/kuantitas aktual per item pada order `SIAP_TIMBANG` (opsional unggah foto timbangan) lalu klik **Kirim Tagihan QRIS**.
   - Gunakan tombol **Cek Potong** untuk membuka `/cek-cucian.html?kode=ORD-...` agar petugas bisa mencatat jumlah potong pakaian masuk dan kemas ([lihat panduan cek cucian](./cek-cucian.md)).
   - Gunakan tombol **Kirim WA** untuk mengirim pembaruan status cepat ke WhatsApp pelanggan.
   - Untuk pembayaran QRIS, periksa bukti foto lalu klik **Valid & Terima Pembayaran** atau **Tolak**.
5. **Produksi, Pengantaran & Keuangan**
   - Perbarui progres 5 tahap produksi hingga status `SELESAI_DIANTAR`, gunakan **Navigasi Antar**, dan konfirmasi pelunasan COD jika metode bayarnya tunai.
   - Pantau arus kas di tab **Laporan & Grafik Pemasukan** (harian/bulanan/tahunan), catat pemasukan manual atau pengeluaran outlet, dan unduh laporan Excel.
