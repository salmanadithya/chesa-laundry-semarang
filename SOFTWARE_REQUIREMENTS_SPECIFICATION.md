# Software Requirements Specification (SRS)
## Chesa Laundry Semarang

**Versi:** 0.1 — Draft untuk validasi  
**Tanggal:** 18 Desember 2026  
**Status:** Usulan kebutuhan, belum disetujui pemilik/maintainer

## 1. Tujuan

Dokumen ini mendefinisikan kebutuhan kandidat untuk peningkatan modul operasional produksi dan SLA Chesa Laundry. Dokumen menjadi dasar diskusi, desain, implementasi, dan pengujian. Dokumen ini tidak menyatakan bahwa fitur yang disebut belum tersedia; kondisi aktual harus diperiksa terlebih dahulu.

## 2. Ruang lingkup

### Termasuk dalam kandidat MVP
- Melihat antrean order per tahap produksi.
- Mencatat waktu masuk, mulai, dan selesai pada tahap produksi.
- Mengelola kapasitas dasar mesin/tahap kerja.
- Mengidentifikasi order yang berisiko melewati estimasi selesai.
- Menyediakan ringkasan KPI operasional.

### Tidak termasuk dalam MVP
- Prediksi berbasis machine learning.
- Integrasi IoT dengan mesin.
- Penjadwalan otomatis tanpa persetujuan petugas.
- Mengubah janji waktu pelanggan secara otomatis.
- Menggantikan alur pembayaran atau pemesanan yang sudah berjalan.

## 3. Aktor dan peran

| Aktor | Kebutuhan |
|---|---|
| Admin/pemilik | Mengatur kapasitas, melihat semua antrean dan KPI |
| Staf operasional | Melihat antrean dan memperbarui tahapan sesuai wewenang |
| Pelanggan | Melihat status pesanan yang memang boleh diakses |
| Sistem | Menghitung indikator dan menyimpan timestamp secara konsisten |

Peran aktual harus diselaraskan dengan sistem autentikasi dan authorization yang sudah ada.

## 4. Asumsi dan dependensi
- Aplikasi sudah memiliki data order dan status dasar.
- Database menggunakan Supabase, tetapi skema aktual harus diverifikasi.
- Pemilik dapat memberikan aturan tahap produksi dan kapasitas.
- Timestamp disimpan dalam format konsisten dan ditampilkan sesuai zona waktu operasional.
- Data historis mungkin belum lengkap; fitur tidak boleh mengarang timestamp yang hilang.

## 5. Kebutuhan fungsional

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
|---|---|---|---|
| FR-01 | Sistem menampilkan order aktif per tahap | Must | Staf berwenang melihat order yang sesuai |
| FR-02 | Staf dapat memulai tahap produksi | Must | Timestamp mulai tersimpan dan tervalidasi |
| FR-03 | Staf dapat menyelesaikan tahap produksi | Must | Timestamp selesai tidak lebih awal dari waktu mulai |
| FR-04 | Sistem mencatat perpindahan tahap | Must | Perubahan status tercatat dan dapat ditelusuri |
| FR-05 | Admin dapat mengatur kapasitas dasar | Should | Hanya role berwenang yang dapat mengubah |
| FR-06 | Sistem menandai order berisiko terlambat | Should | Alasan risiko ditampilkan dan rumus terdokumentasi |
| FR-07 | Sistem menampilkan KPI operasional | Should | Angka dapat direkonsiliasi dengan sampel order |
| FR-08 | Sistem mencatat alasan pengecualian/rework | Could | Alasan dapat dipilih/ditulis sesuai aturan |

## 6. Kebutuhan nonfungsional

- **Security:** seluruh operasi sensitif divalidasi di server/database; RLS dan grants diuji.
- **Privacy:** data yang ditampilkan mengikuti prinsip least privilege.
- **Reliability:** request berulang tidak membuat pencatatan ganda.
- **Usability:** staf dapat memperbarui status dengan alur sederhana dan pesan kesalahan yang jelas.
- **Performance:** daftar antrean memakai query terukur dan pagination bila diperlukan.
- **Auditability:** perubahan penting memiliki jejak siapa, kapan, dan apa yang berubah.
- **Maintainability:** logika domain dipisahkan dari komponen UI dan memiliki test.

## 7. Aturan bisnis yang harus disepakati

1. Daftar tahapan produksi yang berlaku untuk setiap jenis layanan.
2. Apakah urutan tahap selalu sama atau dapat berbeda.
3. Definisi kapasitas mesin: kilogram per siklus, jumlah siklus, atau slot waktu.
4. Jam operasional dan hari libur.
5. Penanganan order express dan prioritas antrean.
6. Definisi mulai/selesai SLA.
7. Penanganan rewash, pembatalan, kerusakan mesin, dan jeda proses.
8. Siapa yang boleh mengoreksi timestamp dan bagaimana koreksi dicatat.

## 8. Kebutuhan data kandidat

| Entitas/logis | Atribut kandidat | Catatan |
|---|---|---|
| Production stage | stage_id, name, sequence | Daftar tahap yang disepakati |
| Order stage event | order_id, stage_id, started_at, completed_at, actor_id | Perlu kebijakan audit |
| Capacity resource | resource_id, type, capacity_value, active_schedule | Kapasitas harus dapat dikonfigurasi |
| SLA snapshot | order_id, promised_at, estimate_version | Hindari perubahan janji tanpa jejak |
| Exception | order_id, reason_code, note, created_at | Batasi data pribadi dalam catatan |

Ini adalah model konseptual, bukan usulan migration final. Periksa schema yang sudah ada sebelum menambah tabel/kolom.

## 9. Pertanyaan terbuka
- Apakah data tahap produksi sudah tersedia?
- Apakah status saat ini cukup granular?
- Apakah kapasitas mesin dicatat?
- Apakah estimasi selesai dihitung di frontend, RPC, atau database?
- Apakah pemilik menginginkan peringatan internal saja atau informasi kepada pelanggan?

## 10. Persetujuan
| Pihak | Nama | Tanggal | Status |
|---|---|---|---|
| Pemilik/representatif laundry | | | Belum disetujui |
| Maintainer repository | | | Belum disetujui |
| Kontributor | | | Draft |
