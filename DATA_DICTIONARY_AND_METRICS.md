# Data Dictionary & Metrics Specification
## Chesa Laundry Semarang

**Versi:** 0.1 — Draft konseptual  
**Catatan:** Bukan representasi schema database aktual. Isi dan tipe data wajib dicocokkan dengan migrations/schema Supabase sebelum implementasi.

## 1. Tujuan

Menyamakan definisi data dan KPI agar dashboard, laporan, serta analisis operasional menggunakan rumus yang konsisten.

## 2. Prinsip data
- Gunakan primary key yang stabil dan foreign key yang sesuai.
- Simpan timestamp secara konsisten; tampilkan sesuai zona waktu operasional.
- Simpan nilai uang dalam tipe numerik yang aman untuk perhitungan (hindari floating-point untuk nominal).
- Validasi status melalui aturan yang terpusat.
- Minimalkan data pribadi pada tabel analitik.
- Jangan menimpa riwayat status jika audit trail dibutuhkan.

## 3. Kamus data konseptual

| Nama logis | Definisi | Contoh atribut | Validasi |
|---|---|---|---|
| Customer | Akun pelanggan | customer_id | ID unik; data pribadi dibatasi |
| Laundry order | Satu transaksi layanan | order_id, created_at, service_type | ID unik; total tervalidasi |
| Order item | Rincian layanan/barang | item_id, order_id, quantity, weight | Nilai positif sesuai aturan |
| Payment | Catatan pembayaran | payment_id, order_id, amount, status | Nominal dan status valid |
| Order status event | Riwayat perubahan status | order_id, old_status, new_status, actor_id, changed_at | Transisi sah |
| Production stage event | Waktu proses per tahap | order_id, stage_id, started_at, completed_at | Urutan waktu valid |
| Resource | Mesin/sumber daya | resource_id, capacity, availability | Kapasitas dan status valid |
| Exception | Kendala/rework | reason_code, created_at | Kode alasan terstandar |

## 4. Definisi status yang harus disepakati

Buat pemetaan antara status aktual di kode/database dan istilah operasional. Jangan membuat enum baru sebelum memeriksa status yang telah digunakan.

| Istilah bisnis | Makna | Status teknis aktual |
|---|---|---|
| Diterima | Order telah dibuat/diterima | Perlu dipetakan |
| Menunggu produksi | Belum masuk tahap kerja | Perlu dipetakan |
| Dalam proses | Sedang dikerjakan | Perlu dipetakan |
| Quality check | Pemeriksaan akhir | Perlu dipetakan |
| Siap diambil/dikirim | Produksi selesai | Perlu dipetakan |
| Selesai | Diserahkan kepada pelanggan | Perlu dipetakan |
| Dibatalkan | Order tidak dilanjutkan | Perlu dipetakan |

## 5. KPI dan rumus

### 5.1 On-time completion rate
`jumlah order selesai tepat waktu / jumlah order selesai yang memiliki SLA valid × 100%`

Definisi tepat waktu: `completed_at <= promised_at`. Tetapkan perlakuan untuk order yang dijeda, dibatalkan, atau tenggatnya direvisi.

### 5.2 Average turnaround time
`rata-rata(completed_at - accepted_at)`

Gunakan hanya order yang memenuhi definisi selesai dan memiliki timestamp valid.

### 5.3 Stage waiting time
`stage_started_at - stage_queued_at`

Jika `stage_queued_at` belum dicatat, KPI ini belum dapat dihitung secara andal.

### 5.4 Rework rate
`jumlah order yang mengalami rework / jumlah order yang diproses × 100%`

Tentukan apakah satu order yang di-rework berkali-kali dihitung satu kali atau per kejadian.

### 5.5 Machine utilization
`waktu resource aktif / waktu resource tersedia × 100%`

Perlu definisi jam operasional, downtime terencana, dan downtime tidak terencana.

## 6. Dimensi analisis
- Periode: hari, minggu, bulan.
- Jenis layanan.
- Prioritas reguler/express (jika tersedia).
- Tahap produksi.
- Resource/mesin.
- Status penyelesaian.
- Alasan keterlambatan/rework.

Hindari segmentasi yang dapat mengidentifikasi pelanggan ketika jumlah data sangat kecil.

## 7. Data quality checks
- [ ] `completed_at` tidak lebih awal daripada `accepted_at`.
- [ ] Nilai pembayaran tidak negatif.
- [ ] Order memiliki relasi pelanggan sesuai desain sistem.
- [ ] Pembayaran terkait ke order yang valid.
- [ ] Status berada dalam daftar status yang diizinkan.
- [ ] Timestamp tahap tidak bertentangan.
- [ ] Data duplikat diperiksa menggunakan aturan bisnis, bukan hanya kemiripan nama.
- [ ] Nilai null pada metrik dilaporkan, bukan diam-diam dianggap nol.

## 8. Rekonsiliasi
Ambil sampel transaksi anonim dan cocokkan:
1. detail order;
2. perhitungan total;
3. catatan pembayaran;
4. status akhir;
5. agregasi laporan.

Catat selisih, penyebab, dan tindakan koreksi. Jangan mengubah data produksi untuk kebutuhan uji.
