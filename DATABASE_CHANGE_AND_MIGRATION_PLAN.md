# Database Change & Migration Plan — Chesa Laundry

**Versi:** 0.1 (template) | **Status:** Draft sebelum pemeriksaan schema aktual.

## 1. Tujuan
Menjamin setiap perubahan database Supabase direncanakan, dapat diuji, dapat ditinjau, dan memiliki strategi pemulihan.

## 2. Sebelum mengubah database
- [ ] Periksa seluruh migration yang sudah ada.
- [ ] Ekspor/identifikasi schema aktual dan relasi.
- [ ] Cari fungsi, trigger, view, grants, dan RLS policies terkait.
- [ ] Cari pemanggil objek database dari frontend.
- [ ] Pastikan maintainer menyetujui perubahan.
- [ ] Buat backup sesuai kebijakan pemilik sebelum perubahan produksi.

## 3. Template proposal perubahan
| Item | Isi |
|---|---|
| Tujuan perubahan | |
| Masalah yang diselesaikan | |
| Tabel/fungsi/policy terdampak | |
| Dampak ke frontend | |
| Dampak ke data lama | |
| Risiko keamanan | |
| Strategi deployment | |
| Strategi rollback | |

## 4. Prinsip migration
1. Migration harus tersimpan di version control.
2. Jangan mengedit migration lama yang sudah diterapkan pada environment bersama; buat migration baru.
3. Gunakan perubahan kompatibel jika frontend dan backend tidak dirilis bersamaan.
4. Hindari operasi destruktif tanpa persetujuan dan backup.
5. Tambahkan constraint/index setelah memahami volume dan pola query.
6. Review grants dan RLS setiap kali tabel/fungsi baru ditambahkan.

## 5. Pola deployment aman
1. Buat branch dan migration.
2. Terapkan pada database lokal/staging.
3. Jalankan test schema, RPC, RLS, dan alur aplikasi.
4. Deploy perubahan yang kompatibel.
5. Deploy frontend yang memakai perubahan.
6. Verifikasi log dan transaksi uji.
7. Hapus objek lama hanya setelah tidak lagi digunakan dan disetujui.

## 6. Rollback
Rollback tidak selalu berarti menjalankan SQL kebalikan. Untuk perubahan data, tentukan:
- apakah data dapat dipulihkan;
- apakah perlu backup/restore;
- apakah frontend versi lama tetap kompatibel;
- apakah migration forward-fix lebih aman daripada rollback;
- siapa yang berwenang mengambil keputusan.

## 7. Checklist pasca-deployment
- [ ] Aplikasi dapat login.
- [ ] Order dapat dibuat.
- [ ] Pembayaran dapat diajukan/diverifikasi sesuai role.
- [ ] Status produksi dapat diperbarui.
- [ ] Tracking tidak membocorkan data.
- [ ] Laporan utama konsisten.
- [ ] Tidak ada error database baru.
- [ ] RLS/grants sesuai rancangan.
