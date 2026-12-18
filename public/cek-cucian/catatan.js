import { rekapCucian } from './rekap.js';

const awalan = 'chesa:cek-cucian:v1:';

export function kodePesanan(teks) {
    const kode = teks.trim().toUpperCase();
    if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(kode) || kode.length > 48) {
        throw new Error('Isi kode pesanan dari nota, misalnya ORD-8A12BC34.');
    }
    return kode;
}

// Satu kunci per nota agar penyimpanan tidak menimpa pesanan lain di perangkat ini.
export function daftarKode(storage) {
    return Object.keys(storage)
        .filter((key) => key.startsWith(awalan))
        .map((key) => key.slice(awalan.length))
        .sort();
}

export function simpanCatatan(storage, kode, daftar) {
    const key = awalan + kodePesanan(kode);
    const { status, rincian } = rekapCucian(daftar);
    if (status === 'kosong') throw new Error('Isi jumlah pakaian terlebih dahulu.');
    const data = rincian.map(({ jenis, masuk, kemas }) => ({ jenis, masuk, kemas }));
    storage.setItem(key, JSON.stringify(data));
}

export function bukaCatatan(storage, kode) {
    const data = JSON.parse(storage.getItem(awalan + kodePesanan(kode)));
    if (!Array.isArray(data)) throw new Error('Catatan tidak ditemukan atau rusak.');
    return rekapCucian(data).rincian;
}

export function hapusCatatan(storage, kode) {
    storage.removeItem(awalan + kodePesanan(kode));
}
