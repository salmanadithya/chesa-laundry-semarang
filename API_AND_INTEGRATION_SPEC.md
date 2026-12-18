# API & Integration Specification — Chesa Laundry

**Versi:** 0.1 (draft) | **Tanggal:** 18 Desember 2026  
**Status:** Konseptual; wajib dicocokkan dengan implementasi Supabase dan kode aktual.

## 1. Tujuan
Mendokumentasikan kontrak integrasi frontend–backend untuk alur order, pembayaran, produksi, dan tracking. Dokumen ini bukan klaim bahwa REST endpoint atau RPC dengan nama tertentu sudah tersedia.

## 2. Prinsip desain
- Semua otorisasi ditegakkan di database/server, bukan hanya UI.
- Client tidak menjadi sumber tepercaya untuk harga, role, status final, atau kepemilikan.
- Operasi yang dapat diulang harus aman terhadap duplikasi.
- Respons error tidak membocorkan data privat.
- Perubahan kontrak API harus terdokumentasi dan diuji regresinya.

## 3. Inventaris kontrak aktual
Lengkapi tabel ini setelah memeriksa source code, SQL migrations, dan Supabase dashboard/export.

| Use case | RPC/endpoint aktual | Pemanggil | Otorisasi | Status |
|---|---|---|---|---|
| Membuat order | Perlu inventarisasi | Pelanggan/staf sesuai alur | Perlu verifikasi | Belum diverifikasi |
| Mengajukan pembayaran | Perlu inventarisasi | Pelanggan | Kepemilikan order | Belum diverifikasi |
| Verifikasi pembayaran | Perlu inventarisasi | Admin/staf berwenang | Role server-side | Belum diverifikasi |
| Update tahap produksi | Perlu inventarisasi | Staf | Role + transisi status | Belum diverifikasi |
| Tracking | Perlu inventarisasi | Pelanggan/publik terbatas | Data minimum | Belum diverifikasi |

## 4. Format request/response yang disarankan
Gunakan kontrak aktual repository jika sudah ada. Untuk operasi baru, pertimbangkan pola berikut:

### Request konseptual
```json
{
  "order_id": "test-order-id",
  "action": "start_stage",
  "stage_id": "wash"
}
```

### Response sukses konseptual
```json
{
  "success": true,
  "data": {
    "order_id": "test-order-id",
    "stage": "wash",
    "started_at": "2026-12-18T10:00:00Z"
  }
}
```

### Response error konseptual
```json
{
  "success": false,
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Tahap produksi tidak dapat diperbarui dari status saat ini."
  }
}
```

Jangan mengirim stack trace, SQL detail, token, atau data pribadi ke client.

## 5. Idempotensi dan konkurensi
Untuk request yang berpotensi terkirim ulang:
- gunakan idempotency key atau constraint yang sesuai;
- pastikan retry tidak membuat pembayaran/order ganda;
- gunakan transaksi database untuk perubahan yang harus atomik;
- pertimbangkan optimistic concurrency/version column bila beberapa staf dapat mengubah order bersamaan;
- tampilkan konflik agar staf dapat memuat ulang data.

## 6. Integrasi eksternal
Inventarisasi layanan yang benar-benar digunakan:
- Supabase;
- layanan peta/geocoding/routing jika aktif;
- payment provider jika ada integrasi langsung;
- layanan notifikasi jika ada.

Untuk setiap integrasi catat tujuan, data yang dikirim, timeout, rate limit, retry policy, fallback, dan pemilik konfigurasi. Hindari mengirim PII yang tidak diperlukan.

## 7. Versioning dan perubahan
- Hindari breaking change pada RPC yang dipakai versi frontend aktif.
- Tambahkan fungsi/kontrak baru sebelum menghapus kontrak lama.
- Dokumentasikan migration dan urutan deployment.
- Sediakan rollback plan.
- Uji pada staging sebelum produksi.

## 8. Checklist review API
- [ ] Authenticated caller diverifikasi.
- [ ] Authorization dilakukan di server/database.
- [ ] Input divalidasi dan dibatasi.
- [ ] Kepemilikan record diverifikasi.
- [ ] Harga/status dihitung atau diverifikasi di sisi tepercaya.
- [ ] Duplicate request ditangani.
- [ ] Error response aman.
- [ ] Logging tidak menyimpan secret/PII berlebihan.
- [ ] Test positif dan negatif tersedia.
