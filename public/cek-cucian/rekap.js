function jumlah(value) {
    // Kolom yang belum diisi dihitung nol. Jangan bulatkan jumlah potong.
    if (value === '') return 0;
    const angka = Number(value);
    if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(angka)) {
        throw new RangeError('Jumlah pakaian harus berupa bilangan bulat nol atau lebih.');
    }
    return angka;
}

export function rekapCucian(daftar) {
    let masuk = 0;
    let kemas = 0;
    let kurang = 0;
    let lebih = 0;
    const rincian = daftar.map((item) => {
        const awal = jumlah(item.masuk);
        const akhir = jumlah(item.kemas);
        const selisih = akhir - awal;

        masuk += awal;
        kemas += akhir;
        // Kekurangan satu jenis tidak boleh tertutup kelebihan jenis lain.
        kurang += Math.max(0, -selisih);
        lebih += Math.max(0, selisih);
        return { jenis: item.jenis, masuk: awal, kemas: akhir, selisih };
    });

    const status = kurang || lebih ? 'periksa' : masuk ? 'sesuai' : 'kosong';
    return { rincian, masuk, kemas, kurang, lebih, status };
}
