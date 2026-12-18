# Technical Audit — Chesa Laundry Semarang

**Status:** Preliminary / desk review  
**Repository:** https://github.com/salmanadithya/chesa-laundry-semarang  
**Prepared:** 18 December 2026  
**Purpose:** Menjadi daftar pemeriksaan teknis sebelum perubahan kode dilakukan.

> **Batasan penting:** Dokumen ini adalah baseline audit awal berdasarkan informasi repository dan pemeriksaan yang telah dilakukan pada sesi sebelumnya. Ini bukan hasil audit keamanan menyeluruh. Temuan harus diverifikasi terhadap commit/branch terkini, seluruh source code, SQL migrations, Supabase policies, dan konfigurasi deployment. Jangan menyimpulkan kerentanan hanya dari nama fungsi atau struktur file.

## 1. Ringkasan eksekutif

Area yang perlu diperiksa lebih dahulu:

1. **Keamanan Supabase:** autentikasi, Row Level Security (RLS), grants, dan validasi hak akses pada RPC.
2. **Arsitektur frontend:** pemisahan tanggung jawab dari `src/App.jsx` yang sebelumnya teridentifikasi sangat besar (sekitar 7.107 baris pada snapshot yang diperiksa).
3. **Konsistensi transaksi:** pembuatan pesanan, pengajuan pembayaran, verifikasi pembayaran, dan perubahan status.
4. **Keandalan operasional:** penanganan kegagalan jaringan, retry, duplikasi permintaan, dan konflik perubahan status.
5. **Kualitas pengujian:** cakupan unit/integration test untuk alur bisnis penting.

## 2. Inventaris awal yang perlu diverifikasi

| Komponen | Informasi awal | Verifikasi lanjutan |
|---|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS | Periksa `package.json` dan lockfile |
| Backend/data | Supabase | Periksa schema, migrations, policies, grants |
| Peta/rute | Leaflet, OpenStreetMap, Nominatim, OSRM | Periksa batas pemakaian, error handling, fallback |
| Grafik | Recharts | Periksa sumber data dan definisi metrik |
| Testing | Node.js built-in test runner | Jalankan seluruh test dan identifikasi celah |
| Aplikasi utama | `src/App.jsx` besar pada snapshot sebelumnya | Ukur ulang dan petakan tanggung jawab |

## 3. Daftar pemeriksaan keamanan

### 3.1 Authentication dan authorization
- [ ] Semua halaman/aksi admin memerlukan sesi yang valid.
- [ ] Hak akses diperiksa di server/database, bukan hanya dengan menyembunyikan tombol di UI.
- [ ] Peran pelanggan, staf, dan admin dibedakan secara eksplisit.
- [ ] Perubahan role tidak dapat dilakukan oleh pengguna biasa.
- [ ] Pengguna hanya dapat membaca/mengubah data yang memang menjadi haknya.

### 3.2 Row Level Security (RLS)
- [ ] RLS aktif pada seluruh tabel yang dapat diakses melalui Supabase client.
- [ ] Setiap tabel memiliki policy `SELECT`, `INSERT`, `UPDATE`, dan `DELETE` sesuai kebutuhan.
- [ ] Policy diuji untuk pengguna anonim, pelanggan A, pelanggan B, staf, dan admin.
- [ ] Tidak ada policy permisif seperti `USING (true)` atau `WITH CHECK (true)` tanpa alasan yang terdokumentasi.
- [ ] Relasi kepemilikan pesanan diverifikasi, bukan hanya berdasarkan ID yang dikirim browser.

### 3.3 RPC / database functions
Fungsi yang sebelumnya terlihat dalam alur aplikasi dan perlu ditelusuri:
- `create_laundry_order`
- `customer_submit_payment`
- `admin_verify_payment`
- `admin_update_order_status`
- `track_laundry_order`

Untuk setiap fungsi:
- [ ] Periksa `SECURITY DEFINER` versus `SECURITY INVOKER`.
- [ ] Jika `SECURITY DEFINER` digunakan, tetapkan `search_path` yang aman.
- [ ] Validasi identitas pemanggil dan role di dalam fungsi.
- [ ] Validasi kepemilikan order dan transisi status yang diizinkan.
- [ ] Batasi `EXECUTE` grants hanya untuk role yang diperlukan.
- [ ] Hindari mempercayai `user_id`, harga, total, atau status yang dikirim client.
- [ ] Pastikan operasi multi-langkah berjalan atomik dalam transaksi.
- [ ] Uji pemanggilan langsung dari role yang tidak berhak.

**Catatan:** Nama fungsi di atas bukan bukti adanya kerentanan. Pemeriksaan implementasi SQL dan grants diperlukan sebelum membuat temuan.

### 3.4 Secrets dan konfigurasi
- [ ] Pastikan `.env` tidak dilacak Git.
- [ ] Pastikan tidak ada service-role key, password, token, atau kredensial di source code/client bundle.
- [ ] Bedakan Supabase anon/publishable key dengan service-role secret.
- [ ] Periksa Git history untuk secret yang pernah ter-commit; rotasi jika ditemukan.
- [ ] Validasi environment variables saat aplikasi mulai berjalan.

## 4. Konsistensi transaksi dan alur bisnis

Uji alur berikut dari awal hingga akhir:

| Alur | Kondisi yang harus dijaga |
|---|---|
| Buat pesanan | Nomor order unik; total dihitung dari data tepercaya |
| Ajukan pembayaran | Pembayaran terkait dengan order yang benar |
| Verifikasi pembayaran | Hanya petugas berwenang; tidak terverifikasi dua kali |
| Ubah status order | Transisi status valid dan tercatat |
| Tracking publik | Informasi yang ditampilkan tidak membocorkan data pribadi |
| Pembatalan/refund | Status pesanan dan pembayaran tetap konsisten |

Kasus uji minimum:
- [ ] Klik submit dua kali / request terkirim ulang.
- [ ] Jaringan terputus setelah server menyimpan transaksi tetapi sebelum client menerima respons.
- [ ] Dua staf mengubah pesanan yang sama secara bersamaan.
- [ ] Pembayaran dikirim untuk order yang sudah dibatalkan.
- [ ] Total harga diubah dari browser sebelum request.
- [ ] Pengguna mencoba mengakses ID order milik pengguna lain.

## 5. Arsitektur dan maintainability

Pada snapshot sebelumnya, `src/App.jsx` tercatat sekitar 7.107 baris. Verifikasi ulang ukuran dan struktur pada branch yang akan dikerjakan.

Rekomendasi bertahap:
1. Petakan komponen dan fungsi berdasarkan domain, jangan langsung memindahkan seluruh file.
2. Pisahkan fungsi murni ke `src/lib/` atau modul domain yang sesuai.
3. Pisahkan UI ke `src/components/` atau `src/features/<domain>/`.
4. Pisahkan akses data/API dari komponen presentasi.
5. Tambahkan test sebelum dan sesudah refactoring.
6. Lakukan refactoring kecil per Pull Request agar perubahan mudah ditinjau.

Contoh struktur target (sesuaikan dengan konvensi repository):

```text
src/
  features/
    orders/
      components/
      services/
      validation/
      tests/
    payments/
      components/
      services/
      tests/
    production/
      components/
      services/
      tests/
  components/
  lib/
  hooks/
```

## 6. Reliability dan integrasi pihak ketiga

- [ ] Tampilkan loading, empty, success, dan error state secara konsisten.
- [ ] Retry hanya untuk operasi yang aman diulang atau memiliki idempotency protection.
- [ ] Tangani timeout dan kegagalan API peta/rute.
- [ ] Sediakan fallback jika geocoding/routing tidak tersedia.
- [ ] Hindari mengirim data pribadi pelanggan ke layanan eksternal yang tidak diperlukan.
- [ ] Dokumentasikan batas pemakaian dan ketentuan layanan API pihak ketiga.

## 7. Testing dan quality gates

Jalankan dari root repository:

```bash
npm ci
npm test
npm run build
```

Catat:
- versi Node.js;
- commit hash;
- jumlah test lulus/gagal;
- hasil build;
- warning/error;
- langkah reproduksi setiap bug.

Tambahkan test untuk:
- validasi input pesanan;
- perhitungan harga;
- transisi status;
- akses lintas akun;
- pembayaran duplikat;
- laporan agregat.

## 8. Format pencatatan temuan

| ID | Area | Bukti/lokasi | Risiko | Dampak bisnis | Rekomendasi | Status |
|---|---|---|---|---|---|---|
| T-001 | Security | Isi file/SQL + nomor baris | Belum dinilai | Belum dinilai | Belum ditetapkan | Perlu verifikasi |
| T-002 | Architecture | `src/App.jsx` | Maintainability | Perubahan rawan regresi | Modularisasi bertahap | Perlu verifikasi |
| T-003 | Reliability | Alur transaksi | Belum dinilai | Pesanan/pembayaran tidak sinkron | Uji idempotensi dan transaksi | Perlu verifikasi |

Gunakan skala:
- **Critical:** risiko eksploitasi/kerusakan data serius dan segera.
- **High:** dampak besar pada keamanan atau transaksi inti.
- **Medium:** gangguan terbatas atau risiko operasional yang dapat dimitigasi.
- **Low:** kualitas, dokumentasi, atau perbaikan minor.

Jangan menetapkan severity tanpa bukti, skenario dampak, dan penilaian kemungkinan.

## 9. Kriteria selesai

Audit teknis dianggap selesai jika:
- semua tabel dan RPC yang relevan telah diinventarisasi;
- hasil pengujian RLS dan authorization terdokumentasi;
- seluruh temuan memiliki bukti reproduksi atau bukti kode;
- risiko dan rekomendasi disetujui sebelum implementasi;
- baseline `npm test` dan `npm run build` tercatat.
