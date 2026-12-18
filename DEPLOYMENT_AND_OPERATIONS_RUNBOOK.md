# Deployment & Operations Runbook — Chesa Laundry

**Versi:** 0.1 (draft) | **Status:** Template; sesuaikan dengan pipeline/deployment aktual.

## 1. Tujuan
Memberikan prosedur standar untuk menyiapkan, menguji, merilis, memantau, dan menangani gangguan aplikasi.

## 2. Informasi environment
Lengkapi tanpa menuliskan nilai secret.

| Environment | URL/identitas non-rahasia | Tujuan | Pemilik |
|---|---|---|---|
| Local | | Pengembangan | Kontributor |
| Staging | | Pengujian | Maintainer |
| Production | | Operasional | Pemilik/maintainer |

## 3. Persiapan rilis
- [ ] PR telah direview dan disetujui.
- [ ] `npm ci` berhasil.
- [ ] `npm test` berhasil.
- [ ] `npm run build` berhasil.
- [ ] Environment variables tersedia di platform deployment (nama saja, bukan nilainya).
- [ ] Migration telah diuji dan disetujui.
- [ ] Tidak ada `.env` atau secret dalam commit.
- [ ] Rencana rollback/forward-fix disepakati.

## 4. Prosedur rilis
1. Catat commit yang akan dirilis.
2. Pastikan branch target sesuai.
3. Jalankan pipeline build/test.
4. Terapkan migration sesuai urutan yang disetujui.
5. Deploy aplikasi melalui mekanisme resmi maintainer.
6. Jalankan smoke test.
7. Catat hasil dan waktu rilis.

## 5. Smoke test
- [ ] Halaman utama dapat dibuka.
- [ ] Login/logout bekerja.
- [ ] Pelanggan uji dapat melihat pesanan miliknya.
- [ ] Order uji dapat dibuat pada staging.
- [ ] Staf/admin dapat melakukan aksi sesuai hak akses.
- [ ] Tracking hanya menampilkan informasi yang diizinkan.
- [ ] Dashboard/laporan tidak menghasilkan error.
- [ ] Peta atau integrasi eksternal memiliki fallback saat gagal.

Jangan membuat transaksi uji di production tanpa prosedur dan persetujuan.

## 6. Incident response ringkas
### Klasifikasi
- **P1:** kebocoran data, akses tidak sah, transaksi rusak luas, layanan inti berhenti.
- **P2:** fitur inti terganggu untuk sebagian pengguna.
- **P3:** gangguan minor dengan workaround.
- **P4:** masalah kosmetik atau permintaan peningkatan.

### Langkah
1. Catat waktu, gejala, environment, dan dampak.
2. Amankan bukti log tanpa menyalin secret/PII.
3. Jika ada indikasi kebocoran, batasi akses dan eskalasi ke maintainer/pemilik segera.
4. Jangan menghapus log atau mengubah data sebagai percobaan tanpa persetujuan.
5. Pulihkan layanan sesuai runbook.
6. Dokumentasikan akar masalah dan tindakan pencegahan.

## 7. Monitoring yang disarankan
- error rate frontend;
- kegagalan RPC/database;
- waktu respons query;
- kegagalan autentikasi yang tidak biasa;
- order gagal/duplikat;
- status pembayaran tidak sinkron;
- error integrasi peta/notifikasi.

## 8. Catatan rilis
| Versi/commit | Tanggal | Perubahan | Test | Catatan/rollback |
|---|---|---|---|---|
| | | | | |
