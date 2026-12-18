# Risk Register & Decision Log
## Chesa Laundry Semarang

**Versi:** 0.1 — Draft awal  
**Tujuan:** Mencatat risiko proyek, asumsi, keputusan desain, dan tindak lanjut secara transparan.

## 1. Skala penilaian

Gunakan skor kemungkinan (L) dan dampak (I) 1–5. Nilai awal = `L × I`.

| Skor | Interpretasi |
|---|---|
| 1–4 | Rendah |
| 5–9 | Sedang |
| 10–16 | Tinggi |
| 17–25 | Sangat tinggi |

Skor pada daftar berikut adalah perkiraan awal untuk membantu diskusi, bukan hasil audit terverifikasi. Ubah setelah bukti dikumpulkan.

## 2. Risk register

| ID | Risiko | L | I | Skor awal | Mitigasi | Pemilik |
|---|---|---:|---:|---:|---|---|
| R-01 | Policy RLS tidak membatasi akses sesuai kepemilikan | 3 | 5 | 15 | Audit policy dan uji lintas role | Maintainer/backend |
| R-02 | RPC sensitif dapat dipanggil role yang tidak tepat | 3 | 5 | 15 | Audit grants dan validasi authorization di database | Backend |
| R-03 | Request ganda membuat order/pembayaran duplikat | 3 | 4 | 12 | Idempotency dan constraint transaksi | Backend |
| R-04 | Estimasi selesai tidak mencerminkan antrean aktual | 4 | 4 | 16 | Ukur estimasi vs aktual dan kalibrasi | Operasional/product |
| R-05 | Refactoring besar menyebabkan regresi | 3 | 4 | 12 | PR kecil dan regression test | Frontend |
| R-06 | Data historis timestamp tidak lengkap | 4 | 3 | 12 | Mulai pencatatan prospektif; tandai missing | Product/data |
| R-07 | API peta/geocoding tidak tersedia | 3 | 3 | 9 | Timeout, fallback, dan pesan error | Full-stack |
| R-08 | Perubahan schema mengganggu aplikasi aktif | 2 | 5 | 10 | Migration kompatibel dan staging test | Maintainer |
| R-09 | KPI laporan memiliki definisi berbeda | 3 | 4 | 12 | Data dictionary dan rekonsiliasi | Product/finance |

## 3. Format evaluasi risiko

Untuk setiap risiko, dokumentasikan:
- bukti atau skenario;
- aset/proses yang terdampak;
- aktor yang dapat memicu;
- kemungkinan dan dampak;
- kontrol yang sudah ada;
- risiko residual;
- pemilik tindakan;
- target penyelesaian.

## 4. Decision log

| ID | Tanggal | Keputusan | Alasan | Alternatif yang dipertimbangkan | Status |
|---|---|---|---|---|---|
| D-001 | 18-12-2026 | Audit sebelum implementasi fitur | Menghindari duplikasi dan regresi | Langsung menambah fitur | Usulan |
| D-002 | 18-12-2026 | Kandidat fokus: Production Capacity & SLA | Relevan dengan bottleneck operasional | Dashboard generik | Perlu validasi |
| D-003 | | | | | Belum diisi |

## 5. Change log

| Versi | Tanggal | Perubahan | Penulis |
|---|---|---|---|
| 0.1 | 18-12-2026 | Draft awal register risiko dan keputusan | Kontributor |

## 6. Aturan penggunaan
- Jangan menandai risiko sebagai insiden/kerentanan terbukti tanpa bukti.
- Perbarui skor setelah kontrol diverifikasi.
- Catat keputusan yang memengaruhi schema, API, akses, dan proses bisnis.
- Tautkan issue, commit, dan Pull Request yang relevan.
