# Test Plan & Test Cases
## Chesa Laundry Semarang

**Versi:** 0.1 — Draft  
**Status:** Skenario usulan; sesuaikan dengan fitur dan role yang benar-benar ada.

## 1. Tujuan pengujian

Memastikan alur order, pembayaran, status produksi, akses pengguna, dan laporan berjalan benar tanpa merusak data atau membocorkan informasi.

## 2. Strategi pengujian

| Jenis | Fokus |
|---|---|
| Unit test | Perhitungan harga, validasi, aturan transisi |
| Integration test | Frontend/API/RPC/database |
| Authorization test | RLS, grants, akses antar-role |
| Regression test | Alur lama setelah perubahan |
| UI test | Loading, error, empty state, validasi form |
| UAT | Kesesuaian proses dengan pemilik dan staf |

## 3. Lingkungan dan data uji
- Gunakan project Supabase lokal/staging, bukan database produksi.
- Gunakan akun uji untuk pelanggan A, pelanggan B, staf, dan admin.
- Gunakan order sintetis tanpa nama, nomor telepon, atau alamat pelanggan asli.
- Catat commit hash, versi Node, dan konfigurasi pengujian.
- Jangan menyimpan secret dalam file test atau screenshot.

## 4. Test cases — Order dan transaksi

| ID | Skenario | Langkah ringkas | Hasil yang diharapkan |
|---|---|---|---|
| ORD-01 | Order valid | Buat order dengan input valid | Order tercatat satu kali |
| ORD-02 | Input wajib kosong | Kirim form tanpa field wajib | Validasi menolak dan memberi pesan |
| ORD-03 | Harga dimanipulasi | Ubah total dari browser/request | Server menghitung/validasi total dari sumber tepercaya |
| ORD-04 | Submit ganda | Klik submit dua kali / replay request | Tidak tercipta transaksi ganda yang tidak diinginkan |
| ORD-05 | Order milik orang lain | Pelanggan A mencoba membuka order B | Akses ditolak atau hanya data publik minimum ditampilkan |
| ORD-06 | Perubahan status ilegal | Coba lompat ke status yang tidak diizinkan | Operasi ditolak |

## 5. Test cases — Pembayaran

| ID | Skenario | Langkah ringkas | Hasil yang diharapkan |
|---|---|---|---|
| PAY-01 | Pengajuan pembayaran valid | Pelanggan mengajukan pembayaran order sendiri | Pembayaran terkait dengan order benar |
| PAY-02 | Pengajuan untuk order orang lain | Pelanggan A mengirim order B | Ditolak |
| PAY-03 | Verifikasi oleh pelanggan | Pelanggan memanggil aksi verifikasi admin | Ditolak |
| PAY-04 | Verifikasi ganda | Admin memverifikasi pembayaran dua kali | Status tetap konsisten, tidak ada efek ganda |
| PAY-05 | Order dibatalkan | Ajukan/verifikasi pembayaran untuk order batal | Mengikuti aturan bisnis dan ditolak bila tidak valid |

## 6. Test cases — Produksi dan SLA

| ID | Skenario | Langkah ringkas | Hasil yang diharapkan |
|---|---|---|---|
| SLA-01 | Mulai tahap | Staf memulai tahap aktif | Timestamp mulai tersimpan |
| SLA-02 | Selesaikan tahap | Staf menyelesaikan tahap yang dimulai | Timestamp selesai valid |
| SLA-03 | Selesai sebelum mulai | Kirim timestamp tidak logis | Ditolak |
| SLA-04 | Dua staf memperbarui bersamaan | Update order yang sama dari dua sesi | Konflik ditangani; tidak menimpa diam-diam |
| SLA-05 | Order mendekati tenggat | Masukkan order dengan sisa waktu kecil | Indikator risiko sesuai rumus |
| SLA-06 | Mesin tidak tersedia | Tandai resource tidak aktif | Estimasi/antrean memperhitungkan aturan yang disepakati |
| SLA-07 | Rework | Catat pengerjaan ulang | Riwayat dan KPI rework konsisten |

## 7. Test cases — Security / RLS

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| SEC-01 | Pengguna anonim membaca tabel privat | Ditolak |
| SEC-02 | Pelanggan A membaca data pelanggan B | Ditolak |
| SEC-03 | Pelanggan mengubah role sendiri | Ditolak |
| SEC-04 | Staf menjalankan aksi khusus admin | Ditolak |
| SEC-05 | RPC dipanggil langsung tanpa UI | Otorisasi tetap ditegakkan |
| SEC-06 | Request dengan ID acak/asing | Tidak membocorkan apakah data privat tertentu ada |
| SEC-07 | Secret dicari dalam bundle client | Tidak ada service-role secret atau kredensial privat |

## 8. Test cases — Laporan

- [ ] Total transaksi sesuai sampel order pada periode yang sama.
- [ ] Order batal tidak dihitung sebagai transaksi selesai kecuali definisi bisnis menyatakan demikian.
- [ ] Refund/discount ditangani sesuai definisi omzet.
- [ ] Zona waktu awal/akhir periode benar.
- [ ] Nilai agregat tidak dapat diakses role yang tidak berwenang.
- [ ] KPI on-time memakai definisi SLA yang disetujui.

## 9. Format hasil pengujian

| Test ID | Environment | Commit | Actual result | Pass/Fail | Bukti | Issue |
|---|---|---|---|---|---|---|
| SEC-01 | Staging | | | Not run | | |

Status yang digunakan: `Not run`, `Pass`, `Fail`, `Blocked`.

## 10. Exit criteria
- Semua test kritis dijalankan.
- Tidak ada kegagalan Critical/High yang belum ditangani.
- Regression test untuk alur order dan pembayaran lulus.
- Build berhasil.
- Hasil pengujian dan batasan terdokumentasi.
- UAT disetujui pihak operasional.
