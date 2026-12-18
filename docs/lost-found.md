# Barang hilang dan temuan

[Buka halaman petugas](https://chesa-laundry-semarang.vercel.app/lost-found.html)

Gunakan lembar ini jika ada [pakaian terselip](../Transkrip_20261123_172626.txt#L225-L226) atau barang yang belum diketahui pemiliknya. Catat satu barang per laporan. Cari ciri barang atau kode pesanan terlebih dahulu supaya satu laporan tidak terdaftar dua kali.

1. Pilih **Hilang** untuk laporan pelanggan atau **Ditemukan** untuk barang yang sudah ada di outlet. Tulis ciri pembeda, misalnya *jaket biru dengan bordir putih*. Isi kode pesanan jika diketahui.
2. Saat barang yang dilaporkan hilang ditemukan, gunakan **Tandai ditemukan** pada laporan awal. Isi lokasi penyimpanan, misalnya *rak B2*, lalu simpan perubahan.
3. Pilih **Ubah** untuk melengkapi kode pesanan. Klik tautan **Cek Cucian** pada kartu barang untuk membandingkan hitungan pakaian dengan nota. Periksa juga ciri fisiknya.
4. Setelah menyerahkan barang kepada pemilik, pilih **Catat pengembalian** dan konfirmasikan. Waktu pengembalian tampil dalam WIB di tab **Dikembalikan**. Gunakan **Batalkan pengembalian** jika salah menandai barang.

Catatan tersimpan di browser pada perangkat yang digunakan. Data tidak dikirim ke Supabase, tidak tersedia di perangkat lain, dan dapat hilang jika data situs dihapus. Hindari nama, alamat, dan nomor telepon pelanggan di kolom isian. Tombol **Hapus** menghapus satu catatan secara permanen setelah konfirmasi.

## Uji singkat

Jalankan `npm run dev`, lalu buka `/lost-found.html` pada alamat Vite. Catat jaket dengan kode contoh `ORD-DEMO1`, muat ulang halaman, lalu ikuti langkah 2–4. Cari kode tersebut dan pastikan hanya satu catatan yang muncul. Hapus data contoh setelah selesai.

Untuk menguji logika penyimpanan, perubahan status, dan pencarian, jalankan `node --test tests/lostFound.test.js`.
