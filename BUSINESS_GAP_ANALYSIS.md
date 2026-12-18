# Business Gap Analysis — Chesa Laundry Semarang

**Status:** Preliminary / hypothesis to validate  
**Repository:** https://github.com/salmanadithya/chesa-laundry-semarang  
**Prepared:** 18 December 2026  
**Tujuan:** Menghubungkan kebutuhan operasional laundry dengan kemampuan sistem dan menentukan peluang peningkatan yang terukur.

> **Batasan:** Dokumen ini menggunakan konteks analisis bisnis dan fitur yang tercantum dalam repository pada pemeriksaan awal. Status “perlu validasi” berarti fitur/kemampuan belum dibuktikan melalui pengujian end-to-end. Wawancara ulang dengan pemilik dan staf diperlukan sebelum menetapkan kebutuhan final.

## 1. Ringkasan eksekutif

Peluang kontribusi yang diprioritaskan adalah **Production Capacity & SLA Management**: membantu staf/pemilik memperkirakan beban produksi, mengidentifikasi bottleneck, dan menghindari penerimaan pesanan express yang tidak realistis.

Alasan:
- Operasional laundry memiliki tahapan produksi yang saling bergantung.
- Kapasitas mesin dan waktu proses dapat membatasi throughput.
- Estimasi selesai yang hanya berdasarkan jenis layanan belum tentu mencerminkan antrean aktual.
- Informasi kapasitas dapat mendukung keputusan menerima, menjadwalkan, atau membatasi order express.

## 2. Masalah bisnis yang menjadi hipotesis

Konteks wawancara/dokumen proyek sebelumnya menyebut beberapa isu operasional, antara lain pencatatan, antrean, keterlambatan, pembayaran, dan risiko pakaian tertukar. Terdapat pula konteks keterbatasan mesin pengering dan jeda setelah proses setrika uap sebelum pengemasan.

Semua hal tersebut perlu dikonfirmasi ulang:
- Apakah kondisi masih berlaku?
- Seberapa sering terjadi?
- Berapa dampak finansial/operasionalnya?
- Apakah aplikasi saat ini sudah memiliki solusi yang berjalan efektif?

## 3. Peta proses bisnis yang perlu divalidasi

```text
Pelanggan membuat pesanan
        |
        v
Pesanan diterima dan ditimbang
        |
        v
Harga dan jenis layanan dikonfirmasi
        |
        v
Pembayaran / konfirmasi pembayaran
        |
        v
Sortir dan antrean produksi
        |
        v
Cuci -> Keringkan -> Setrika/finishing
        |
        v
Pemeriksaan kualitas dan pengemasan
        |
        v
Siap diambil / dikirim
        |
        v
Pesanan selesai
```

Untuk setiap tahap, catat:
- waktu mulai dan selesai;
- siapa yang bertanggung jawab;
- mesin/sumber daya yang digunakan;
- status yang dicatat dalam aplikasi;
- alasan menunggu atau pengerjaan ulang.

## 4. Gap analysis awal

| Area | Kondisi/fitur yang diketahui dari dokumentasi awal | Risiko atau pertanyaan | Validasi yang dibutuhkan |
|---|---|---|---|
| Order management | Fitur pemesanan telah tercantum | Apakah data order selalu lengkap dan tidak duplikat? | Uji transaksi dan wawancara staf |
| Tracking | Tracking order telah tercantum | Apakah status mencerminkan kondisi produksi nyata? | Telusuri status dan observasi proses |
| Antrean produksi | Alur produksi/antrean telah tercantum | Apakah urutan mempertimbangkan kapasitas mesin? | Observasi antrean harian |
| Estimasi selesai | Estimasi durasi/`estimatedFinish` pernah terlihat | Apakah estimasi memperhitungkan beban kerja aktual? | Bandingkan estimasi vs waktu aktual |
| Pembayaran | QRIS/COD dan verifikasi pembayaran tercantum | Apakah rekonsiliasi dan status pembayaran konsisten? | Cocokkan sampel transaksi |
| Laporan keuangan | Laporan keuangan tercantum | Apakah definisi omzet, biaya, dan laba konsisten? | Telusuri rumus dan cocokkan dengan catatan |
| Pengantaran | Fitur peta/rute tercantum | Apakah rute dan alamat akurat serta efisien? | Uji sampel perjalanan |
| Kualitas layanan | Lembar cek/quality check tercantum | Apakah cacat, komplain, dan rewash dicatat? | Analisis data komplain |
| Retensi pelanggan | Data/akun pelanggan tersedia | Apakah pelanggan kembali dan apa penyebab churn? | Analisis cohort dan wawancara |

## 5. Usulan kontribusi utama: Production Capacity & SLA Management

### 5.1 Tujuan
Menyediakan gambaran beban kerja dan perkiraan penyelesaian yang lebih realistis berdasarkan antrean serta kapasitas sumber daya.

### 5.2 Fitur yang diusulkan
1. **Production queue:** daftar order per tahap produksi.
2. **Capacity configuration:** kapasitas mesin dan jam operasional yang dapat dikonfigurasi.
3. **Stage timestamps:** waktu mulai/selesai untuk setiap tahap.
4. **Bottleneck indicator:** menunjukkan tahap dengan antrean atau utilisasi tertinggi.
5. **SLA risk:** menandai order yang berpotensi melewati janji selesai.
6. **Express feasibility:** membantu staf menilai apakah order express masih dapat diterima.
7. **Exception reason:** mencatat kerusakan mesin, rewash, keterlambatan bahan, atau kendala lain.

### 5.3 Batasan MVP
Jangan langsung membangun algoritma penjadwalan kompleks. MVP cukup:
- mencatat waktu aktual setiap tahap;
- menampilkan antrean aktif;
- mengonfigurasi kapasitas dasar;
- menghitung estimasi sederhana;
- memberi peringatan risiko keterlambatan.

Estimasi awal harus diberi label sebagai perkiraan dan tidak boleh otomatis menjanjikan waktu kepada pelanggan sebelum tervalidasi.

## 6. KPI dan definisi pengukuran

| KPI | Definisi | Cara hitung |
|---|---|---|
| On-time completion rate | Persentase order selesai sebelum/sesuai janji | Order tepat waktu / order selesai × 100% |
| Average turnaround time | Rata-rata durasi dari order diterima hingga selesai | Total durasi order selesai / jumlah order selesai |
| Stage waiting time | Lama order menunggu di suatu tahap | Waktu mulai tahap − waktu masuk antrean |
| Rework rate | Persentase order yang perlu pengerjaan ulang | Order rework / order diproses × 100% |
| Express on-time rate | Ketepatan waktu order express | Order express tepat waktu / order express selesai × 100% |
| Machine utilization | Proporsi waktu mesin digunakan dari waktu tersedia | Waktu mesin aktif / waktu tersedia × 100% |

**Catatan pengukuran:** tentukan dahulu kalender operasional, definisi “order selesai”, jeda yang dikecualikan, dan penanganan order yang dibatalkan. Jangan membandingkan KPI sebelum definisinya konsisten.

## 7. Rencana pengumpulan data

Lakukan observasi/wawancara dengan pemilik dan staf. Jangan mengumpulkan nama, nomor telepon, alamat, atau data pelanggan yang tidak diperlukan.

Data minimum yang dibutuhkan:
- ID order yang dianonimkan;
- kategori layanan;
- berat/kategori beban;
- prioritas layanan;
- timestamp masuk dan keluar setiap tahap;
- estimasi selesai yang dijanjikan;
- waktu selesai aktual;
- status rework dan alasan keterlambatan;
- jenis sumber daya/mesin yang digunakan.

Periode awal yang disarankan: 2–4 minggu, atau sampai data cukup untuk melihat pola harian dan variasi layanan.

## 8. Pertanyaan wawancara

### Pemilik
1. Apa definisi pesanan tepat waktu?
2. Layanan apa yang paling sering terlambat?
3. Apakah order express pernah diterima saat kapasitas penuh?
4. Bagaimana kapasitas mesin dan jam kerja ditentukan?
5. Laporan apa yang paling dibutuhkan untuk keputusan harian?

### Staf operasional
1. Tahap mana yang paling sering membuat antrean?
2. Bagaimana staf mengetahui urutan prioritas order?
3. Apakah waktu mulai dan selesai setiap tahap dicatat?
4. Apa penyebab utama rework atau pakaian tertukar?
5. Bagaimana staf menangani mesin rusak atau lonjakan order?

### Pelanggan (opsional)
1. Apakah estimasi selesai mudah dipahami?
2. Informasi status apa yang paling dibutuhkan?
3. Apa alasan utama ketidakpuasan atau tidak kembali menggunakan layanan?

## 9. Prioritas berdasarkan dampak dan usaha

| Inisiatif | Dampak potensial | Usaha | Prioritas awal |
|---|---|---|---|
| Audit akurasi estimasi selesai | Tinggi | Rendah–sedang | P0 |
| Pencatatan timestamp per tahap | Tinggi | Sedang | P1 |
| Dashboard antrean produksi | Tinggi | Sedang | P1 |
| Peringatan risiko SLA | Tinggi | Sedang | P1 |
| Prediksi kapasitas lanjutan | Sedang–tinggi | Tinggi | P2 |
| Analisis retensi pelanggan | Sedang | Sedang | P2 |

## 10. Kriteria keberhasilan

Proyek dianggap memberi nilai jika:
- staf dapat melihat antrean dan status tiap tahap;
- estimasi selesai dibandingkan dengan waktu aktual;
- order berisiko terlambat dapat diidentifikasi lebih awal;
- definisi KPI disepakati pemilik;
- pengukuran sebelum/sesudah dilakukan dengan periode dan definisi yang sama.

Target numerik baru ditentukan setelah baseline diperoleh. Hindari menjanjikan persentase penurunan keterlambatan tanpa data awal.
