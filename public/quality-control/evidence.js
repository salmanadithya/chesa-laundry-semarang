import { bukaCatatan, daftarKode, kodePesanan } from '../cek-cucian/catatan.js';
import { rekapCucian } from '../cek-cucian/rekap.js';
import { loadItems } from '../lost-found/records.js';

// Baca hanya data untuk nota ini. Jangan mengubah catatan petugas di halaman lain.
export function readEvidence(storage, orderCode) {
    const code = kodePesanan(orderCode);
    const blockers = [];
    let countText = 'Belum dicatat. Cocokkan langsung dengan nota.';
    let itemText = 'Tidak ada laporan aktif untuk kode ini.';

    try {
        if (daftarKode(storage).includes(code)) {
            const counts = rekapCucian(bukaCatatan(storage, code));
            if (counts.status === 'sesuai') {
                countText = `${counts.masuk} potong sesuai per jenis.`;
            } else {
                countText = counts.kemas === 0
                    ? 'Hitungan kemas belum lengkap.'
                    : `Kurang ${counts.kurang} potong · Lebih ${counts.lebih} potong.`;
                blockers.push('Hitungan Cek Cucian belum sesuai');
            }
        }
    } catch {
        countText = 'Periksa catatan di Cek Cucian.';
        blockers.push('Data Cek Cucian tidak terbaca');
    }

    try {
        const items = loadItems(storage).filter((item) => item.code === code);
        const missing = items.filter((item) => item.status === 'missing').length;
        const found = items.filter((item) => item.status === 'found').length;
        if (missing) blockers.push(`${missing} barang masih hilang`);
        const notices = [];
        if (missing) notices.push(`${missing} barang belum ditemukan.`);
        if (found) notices.push(`Cocokkan ${found} temuan dengan nota sebelum diserahkan.`);
        if (notices.length) itemText = notices.join(' ');
    } catch {
        itemText = 'Periksa catatan di Barang Temuan.';
        blockers.push('Data barang hilang tidak terbaca');
    }
    return { countText, itemText, blockers };
}
