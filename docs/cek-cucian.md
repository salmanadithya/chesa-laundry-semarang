# Cek cucian saat menerima dan mengemas pesanan

[Buka Cek Cucian](https://chesa-laundry-semarang.vercel.app/cek-cucian.html)

Dalam [wawancara dengan pengelola](../Transkrip_20261123_172626.txt#L153-L158), pakaian masih bisa tertukar meskipun setiap mesin hanya dipakai untuk satu pelanggan. Pengelola juga menyebut [pakaian yang terselip](../Transkrip_20261123_172626.txt#L225-L226). Lembar ini membantu petugas memeriksa jumlah **per jenis pakaian** sebelum menyerahkan pesanan.

## Cara pakai

1. Saat menerima cucian, salin kode dari nota. Isi kolom **Masuk** per potong. Sepasang kaus kaki dihitung dua potong.
2. Klik **Simpan di perangkat**. Jika perlu, pilih **Cetak lembar pengecekan** untuk menyertakan lembar kerja pada keranjang.
3. Saat mengemas, pilih kode yang sama dari **Buka catatan** di browser dan perangkat yang sama. Hitung ulang pakaian dan isi kolom **Kemas**. Kolom kosong dihitung nol.
4. Jika muncul **Periksa kembali**, cocokkan isi keranjang, mesin, dan area lipat dengan nota. Perbarui hitungan setelah pakaian ditemukan.
5. Jika muncul **Jumlah sesuai**, cocokkan juga label dengan nota. Pertukaran dua pakaian sejenis dengan jumlah yang sama tidak akan terdeteksi. Simpan kembali hasil pemeriksaan atau cetak untuk diparaf.

## Contoh demonstrasi

Gunakan kode contoh `ORD-DEMO1`.

| Jenis | Masuk | Kemas | Hasil |
| --- | ---: | ---: | --- |
| Atasan | 3 | 2 | Kurang 1 |
| Celana | 1 | 2 | Lebih 1 |
| **Total** | **4** | **4** | **Periksa kembali** |

Ubah kolom **Kemas** menjadi 3 atasan dan 1 celana. Status berubah menjadi **Jumlah sesuai**. Gunakan **Hapus catatan ini** untuk membersihkan data contoh.

## Penyimpanan dan pengujian

Catatan tersimpan di `localStorage` setelah tombol simpan ditekan. Catatan tidak tersinkron ke Supabase dan bisa hilang jika data situs dibersihkan. Gunakan kode nota saja, tanpa data pribadi pelanggan.

Untuk menjalankan dari repositori, gunakan `npm ci` lalu `npm run dev`. Buka jalur `/cek-cucian.html` pada alamat yang ditampilkan Vite. Jalankan `npm test` untuk menguji perhitungan dan penyimpanan, lalu `npm run build` untuk membuat versi produksi.
