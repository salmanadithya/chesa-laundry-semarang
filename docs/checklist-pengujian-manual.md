# Checklist Pengujian Manual (UAT) — Pelanggan & Admin

Gunakan daftar periksa ini untuk menguji alur aplikasi secara menyeluruh sebelum presentasi, demo, atau rilis ke Vercel.

## A. Pengujian Alur Pelanggan

| No | Skenario | Langkah Uji | Hasil yang Diharapkan | Status |
| --- | --- | --- | --- | --- |
| 1 | Registrasi & Login Member | Daftar akun dengan No. WA valid, centang persetujuan UU PDP, lalu login kembali | Akun tersimpan; nama, No. WA, alamat, dan titik pin terisi otomatis | [ ] |
| 2 | Pemesanan Jemput & Estimasi | Tambah layanan Kiloan/Satuan ke keranjang, pilih lokasi peta + **Sesi Sore**, lalu submit | Estimasi waktu selesai tampil; order baru berstatus `MENUNGGU_JEMPUT` muncul dengan kode `ORD-...` | [ ] |
| 2a | Batas pemesanan | Buka formulir sebelum batas sesi di zona waktu selain WIB. Biarkan terbuka hingga 11.31 atau 18.31 WIB, lalu coba kirim sesi yang lewat. | Sesi yang lewat dinonaktifkan. Formulir meminta pilihan baru tanpa mengirim pesanan. | [ ] |
| 2b | Tanggal mendatang | Buka formulir setelah 18.30 WIB, pilih besok dan sesi pagi. Gunakan data uji di lingkungan pengujian. | Tanggal paling awal adalah besok. Permintaan mengirim tanggal pilihan dan ID `Pagi`. Jadwal tampil sesuai di konfirmasi dan riwayat. | [ ] |
| 3 | Lacak Pesanan | Masukkan kode order + 4 digit akhir No. WA pada kolom lacak | Kartu pesanan ditemukan dan tampil di daftar pesanan | [ ] |
| 4 | Minta Ubah / Batal Jemput | Klik **Minta Ubah / Batal Jemput** pada order `MENUNGGU_JEMPUT` | Pesan terstruktur terkirim ke thread chat order dan jendela chat terbuka | [ ] |
| 5 | Pembayaran QRIS / COD | Pada order `MENUNGGU_BAYAR`, buka modal pembayaran, pilih QRIS (unggah bukti) atau COD | QRIS berubah ke `MENUNGGU_VERIFIKASI_BAYAR`; COD masuk ke `DIPROSES` | [ ] |
| 6 | Konfirmasi, Reorder & Ulasan | Pada order `SELESAI_DIANTAR` klik **Konfirmasi Cucian Diterima**, lalu coba **Pesan Lagi** dan **Beri Ulasan / Keluhan** | Status menjadi `SELESAI`; keranjang terisi ulang saat Reorder; rating 1–5 tersimpan | [ ] |

## B. Pengujian Alur Pemilik / Admin

| No | Skenario | Langkah Uji | Hasil yang Diharapkan | Status |
| --- | --- | --- | --- | --- |
| 1 | Login Admin | Masuk via halaman login admin dengan akun terdaftar di `admin_users` | Berhasil masuk ke `AdminDashboardView` | [ ] |
| 2 | Rute Jemput & Update Tiba | Klik **Berangkatkan Kurir Sekarang** lalu **Tiba di Outlet** pada salah satu titik | Status berubah `MENUNGGU_JEMPUT` → `DIJEMPUT` → `SIAP_TIMBANG` | [ ] |
| 2a | Penjemputan mendatang | Siapkan satu pesanan untuk hari ini dan satu untuk besok. Berangkatkan kurir hari ini. | Pesanan besok tetap menunggu, tidak menerima pesan keberangkatan dan baru masuk rute setelah tengah malam WIB. | [ ] |
| 3 | Filter & Prioritas Antrean | Uji pencarian nama/kode order, filter **Sesi Pagi / Sore**, dan toggle **Prioritas Kilat/1 Hari** | Antrean penimbangan dan produksi tersaring sesuai kriteria; order Kilat muncul paling atas | [ ] |
| 4 | Timbang, Cek Potong & Kirim WA | Klik **Cek Potong** (cek kode otomatis terisi di `/cek-cucian.html`), isi berat, klik **Kirim Tagihan QRIS**, lalu klik **Kirim WA** | Halaman cek cucian terbuka dengan `?kode=ORD-...`; tagihan terkirim; tautan `wa.me` berisi template pesan yang sesuai | [ ] |
| 5 | Verifikasi Bayar & Produksi | Klik **Valid & Terima Pembayaran**, lanjutkan 5 tahap produksi sampai `SELESAI_DIANTAR`, lalu konfirmasi COD bila tunai | Order lunas tercatat di tab keuangan; status berpindah hingga siap diantar | [ ] |
| 6 | Laporan Keuangan & Ekspor | Tambah pemasukan manual & pengeluaran, ganti filter harian/bulanan/tahunan, lalu klik ekspor Excel | Grafik arus kas dan ringkasan laba bersih terhitung benar serta file Excel terunduh | [ ] |
