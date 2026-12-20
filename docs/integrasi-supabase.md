# Integrasi Supabase — Tabel, Storage & RPC

Dokumen ini mencatat seluruh kontrak database Supabase yang dipanggil oleh aplikasi frontend (`src/App.jsx`, `src/lib/storage.js`, `src/features/admin/AdminLoginForm.jsx`, dan `src/features/admin/DangerZoneSettings.jsx`).

## 1. Variabel Lingkungan

Konfigurasi klien di `src/lib/supabase.js` membaca variabel berikut:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## 2. Tabel Database yang Diakses

| Tabel | Penggunaan |
| --- | --- |
| `admin_users` | Verifikasi akun operator (`user_id`, `email`, `role = 'admin'`) setelah login Supabase Auth. |
| `chesa_settings` | Menyimpan pengaturan publik aplikasi, termasuk poster QRIS kustom (`id = 'qris'`). |
| `orders` | Data pesanan pelanggan (`order_items` berelasi untuk rincian layanan/berat). |
| `customers` | Profil pelanggan/member yang terdaftar. |
| `messages` | Riwayat percakapan order dan chat web (`CS-...`). |
| `manual_incomes` | Pencatatan pemasukan manual / walk-in outlet. |
| `expenses` | Pencatatan pengeluaran operasional outlet. |

## 3. Supabase Storage

- **Bucket**: `chesa-media` (`src/lib/storage.js`)
- **Fungsi**:
  - `uploadPrivateMedia(file, folder, prefix)`: Mengunggah gambar bukti transfer, foto timbangan, atau poster QRIS (batas ukuran maksimal 5 MB).
  - `getSignedMediaUrl(storedPath, expiresInSeconds)`: Membuat tautan signed URL sementara (default 3600 detik) untuk melihat media privat.

## 4. Daftar RPC (Stored Procedures)

### Portal Pelanggan & Akun Member
- `member_register`: Pendaftaran akun member baru dengan nomor WhatsApp, PIN opsional, lokasi, dan persetujuan UU PDP.
- `member_login`: Login member menggunakan nomor WhatsApp dan PIN.
- `member_update_profile`: Memperbarui nama, alamat, patokan, dan koordinat pelanggan.
- `member_reset_pin`: Mengatur ulang PIN keamanan member.
- `get_member_orders`: Mengambil daftar pesanan milik member.
- `create_laundry_order` menerima item keranjang, tanggal jemput `p_pickup_date` dalam format `YYYY-MM-DD` sesuai WIB, dan ID sesi `p_pickup_session` berupa `Pagi` atau `Sore`. Aplikasi tetap mengenali label sesi lengkap pada pesanan lama.
- `track_laundry_order`: Melacak pesanan menggunakan kode order/nomor WA dan 4 digit terakhir nomor WA.
- `customer_submit_payment`: Mengirim pilihan metode bayar (`QRIS` / `COD`), catatan, dan bukti transfer.
- `customer_confirm_received`: Konfirmasi cucian diterima pelanggan sehingga status menjadi `SELESAI`.

### Chat & Notifikasi
- `get_order_messages`: Memuat pesan pada thread order atau thread chat web.
- `send_chat_message`: Mengirim pesan baru (digunakan oleh chat order, widget chat web, pesan otomatis kurir, permintaan ubah/batal jemput, serta ulasan pelanggan).

### Dashboard Admin / Pemilik
- `admin_issue_bill`: Menyimpan berat/kuantitas aktual per item, total tagihan, dan foto bukti timbangan (`MENUNGGU_BAYAR`).
- `admin_verify_payment`: Memvalidasi atau menolak bukti transfer QRIS serta mengonfirmasi pelunasan COD.
- `admin_update_order_status`: Memperbarui status pesanan (`DIJEMPUT`, `SIAP_TIMBANG`, `DIPROSES`, `SELESAI_DIANTAR`) dan `production_step_index`.
- `admin_reset_operational_data`: Membersihkan data transaksi operasional dengan frasa konfirmasi `RESET CHESA LAUNDRY`.
