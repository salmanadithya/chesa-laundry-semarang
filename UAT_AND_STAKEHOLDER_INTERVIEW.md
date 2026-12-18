# User Acceptance Testing & Stakeholder Interview
## Chesa Laundry Semarang

**Versi:** 0.1 (draft) | **Status:** Form kerja untuk validasi bersama pemilik dan staf.

## 1. Tujuan
Memastikan sistem sesuai dengan proses kerja nyata dan bahwa usulan Production Capacity & SLA menyelesaikan masalah yang benar-benar dirasakan pengguna.

## 2. Profil responden
Catat peran, bukan data pribadi yang tidak diperlukan.

| Kode responden | Peran | Tanggal | Pewawancara |
|---|---|---|---|
| R-01 | Pemilik/manager | | |
| R-02 | Staf penerimaan | | |
| R-03 | Staf produksi | | |
| R-04 | Pelanggan (opsional) | | |

## 3. Pertanyaan wawancara pemilik
1. Bagaimana pemilik menentukan estimasi selesai untuk setiap jenis layanan?
2. Apa penyebab paling sering membuat pesanan terlambat?
3. Bagaimana kapasitas mesin dan tenaga kerja diketahui setiap hari?
4. Apakah prioritas express pernah berbenturan dengan antrean reguler?
5. Laporan apa yang paling sering dipakai untuk keputusan?
6. Bagaimana keberhasilan perbaikan akan diukur?

## 4. Pertanyaan wawancara staf
1. Bagaimana staf mengetahui pekerjaan berikutnya?
2. Di tahap mana pekerjaan paling sering menunggu?
3. Apakah waktu mulai/selesai dicatat? Jika ya, di mana?
4. Bagaimana staf menangani rework atau kendala mesin?
5. Informasi apa yang perlu terlihat tanpa membuka terlalu banyak halaman?

## 5. Observasi proses
| Tahap | Aktivitas | Waktu mulai | Waktu selesai | Waktu tunggu | Kendala |
|---|---|---|---|---|---|
| Penerimaan | | | | | |
| Sortir | | | | | |
| Cuci | | | | | |
| Kering | | | | | |
| Setrika/finishing | | | | | |
| Quality check/kemas | | | | | |
| Serah terima | | | | | |

Gunakan ID order anonim. Jangan mengambil foto label yang memuat nama/nomor telepon/alamat tanpa izin.

## 6. Skenario UAT kandidat
- Staf melihat daftar order yang menunggu tahap tertentu.
- Staf memulai tahap dan timestamp tersimpan.
- Staf menyelesaikan tahap dan order berpindah sesuai aturan.
- Admin melihat order berisiko SLA.
- Admin mengubah kapasitas dengan validasi.
- Pelanggan hanya melihat status dan informasi miliknya/yang memang dipublikasikan.

## 7. Form hasil UAT
| ID | Skenario | Hasil yang diharapkan | Hasil aktual | Pass/Fail | Catatan |
|---|---|---|---|---|---|
| UAT-01 | | | | | |

## 8. Persetujuan
| Pihak | Nama/jabatan | Keputusan | Tanggal |
|---|---|---|---|
| Pemilik/representatif | | Setuju / Revisi | |
| Staf perwakilan | | Setuju / Revisi | |
| Maintainer | | Setuju / Revisi | |

## 9. Catatan etika dan privasi
- Jelaskan tujuan pengumpulan data.
- Kumpulkan data minimum.
- Anonimkan contoh transaksi.
- Jangan memasukkan kredensial atau data pribadi ke issue publik GitHub.
- Simpan hasil wawancara hanya pada lokasi yang disetujui pihak terkait.
