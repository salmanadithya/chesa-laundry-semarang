import { rekapCucian } from './rekap.js';
import { bukaCatatan, daftarKode, hapusCatatan, kodePesanan, simpanCatatan } from './catatan.js';

const el = (id) => document.getElementById(id);
const kode = el('kode');
const daftar = el('daftar');
const pesan = el('pesan');
const jenis = ['Atasan', 'Celana', 'Rok dan gaun', 'Jaket', 'Pakaian dalam', 'Kaus kaki', 'Handuk', 'Lainnya'];
let diubah = false;

const baris = jenis.map((nama) => {
    const row = el('item').content.firstElementChild.cloneNode(true);
    const [masuk, kemas] = row.querySelectorAll('input');
    row.querySelector('th').textContent = nama;
    masuk.setAttribute('aria-label', `${nama} masuk`);
    kemas.setAttribute('aria-label', `${nama} dikemas`);
    el('baris').append(row);
    return { jenis: nama, masuk, kemas, beda: row.querySelector('.beda') };
});

function hitung() {
    el('kode-cetak').textContent = kode.value.trim().toUpperCase();
    const data = baris.map(({ jenis, masuk, kemas }) => ({ jenis, masuk: masuk.value, kemas: kemas.value }));
    let hasil;
    try {
        hasil = rekapCucian(data);
    } catch (error) {
        el('masuk').textContent = el('kemas').textContent = '–';
        baris.forEach(({ beda }) => { beda.textContent = '–'; });
        el('hasil').dataset.status = 'periksa';
        el('status').textContent = 'Periksa angka';
        el('info').textContent = error.message;
        return null;
    }

    const menunggu = hasil.masuk > 0 && hasil.kemas === 0;
    hasil.rincian.forEach(({ masuk, selisih }, i) => {
        const { beda } = baris[i];
        if (menunggu || (!masuk && !selisih)) {
            beda.dataset.status = '';
            beda.textContent = '–';
            return;
        }
        beda.dataset.status = selisih ? 'periksa' : 'sesuai';
        if (!selisih) beda.textContent = 'Sesuai';
        else beda.textContent = selisih < 0 ? `Kurang ${-selisih}` : `Lebih ${selisih}`;
    });
    el('masuk').textContent = hasil.masuk;
    el('kemas').textContent = hasil.kemas;
    const status = menunggu ? 'menunggu' : hasil.status;
    el('hasil').dataset.status = status;
    const selisih = [
        hasil.kurang && `Kurang ${hasil.kurang} potong`,
        hasil.lebih && `Lebih ${hasil.lebih} potong`,
    ].filter(Boolean).join(' · ');
    const keterangan = {
        kosong: ['Belum ada hitungan', 'Isi kolom Masuk saat cucian diterima. Lengkapi kolom Kemas sebelum menyerahkan pesanan.'],
        menunggu: ['Menunggu pengepakan', 'Simpan hitungan awal. Saat mengemas, buka kembali catatan ini dan isi kolom Kemas.'],
        periksa: ['Periksa kembali', selisih],
        sesuai: ['Jumlah sesuai', 'Semua jumlah cocok per jenis. Cocokkan juga kode nota dengan label cucian.'],
    };
    const [judul, isi] = keterangan[status];
    el('status').textContent = judul;
    el('info').textContent = isi;
    return hasil;
}

function muatDaftar() {
    try {
        const semua = daftarKode(localStorage);
        daftar.replaceChildren(new Option(`Buka catatan (${semua.length})`, ''));
        semua.forEach((id) => daftar.add(new Option(id, id)));
        daftar.disabled = !semua.length;
    } catch {
        daftar.disabled = el('simpan').disabled = true;
        pesan.textContent = 'Penyimpanan browser diblokir. Anda tetap bisa mencetak lembar pengecekan.';
    }
}

function buka(id) {
    if (diubah && !confirm('Buka lembar lain dan abaikan perubahan yang belum disimpan?')) return;
    const data = id ? bukaCatatan(localStorage, id) : [];
    kode.value = id;
    kode.readOnly = Boolean(id);
    el('hapus').hidden = !id;
    baris.forEach(({ jenis, masuk, kemas }) => {
        const item = data.find((item) => item.jenis === jenis);
        masuk.value = item?.masuk || '';
        kemas.value = item?.kemas || '';
    });
    diubah = false;
    hitung();
    pesan.textContent = id ? `Catatan ${id} dibuka.` : '';
    (id ? baris[0].kemas : kode).focus();
}

document.querySelector('section').addEventListener('input', () => {
    diubah = true;
    pesan.textContent = 'Perubahan belum disimpan.';
    hitung();
});
window.addEventListener('beforeunload', (event) => {
    if (diubah) {
        event.preventDefault();
        event.returnValue = true;
    }
});
daftar.addEventListener('change', () => {
    try {
        if (daftar.value) buka(daftar.value);
    } catch {
        pesan.textContent = 'Catatan tidak bisa dibuka. Periksa kembali kode nota.';
    }
    daftar.value = '';
});
el('baru').onclick = () => buka('');

function siapkanLembar() {
    const hasil = hitung();
    if (!hasil) return false;
    try {
        kode.value = kodePesanan(kode.value);
    } catch (error) {
        pesan.textContent = error.message;
        kode.focus();
        return false;
    }
    if (hasil.status === 'kosong') {
        pesan.textContent = 'Isi jumlah pakaian terlebih dahulu.';
        baris[0].masuk.focus();
        return false;
    }
    return hasil.rincian;
}

el('simpan').onclick = () => {
    const data = siapkanLembar();
    if (!data) return;
    try {
        if (!kode.readOnly && daftarKode(localStorage).includes(kode.value) &&
            !confirm(`Ganti catatan ${kode.value} yang sudah tersimpan?`)) return;
        simpanCatatan(localStorage, kode.value, data);
        diubah = false;
        kode.readOnly = true;
        el('hapus').hidden = false;
        pesan.textContent = `Catatan ${kode.value} tersimpan di perangkat ini.`;
        muatDaftar();
    } catch {
        pesan.textContent = 'Catatan gagal disimpan. Periksa ruang penyimpanan atau cetak lembar ini.';
    }
};
el('hapus').onclick = () => {
    if (!confirm(`Hapus catatan ${kode.value} dari perangkat ini beserta perubahannya?`)) return;
    try {
        hapusCatatan(localStorage, kode.value);
        diubah = false;
        buka('');
        muatDaftar();
        pesan.textContent = 'Catatan dihapus dari perangkat ini.';
    } catch {
        pesan.textContent = 'Catatan gagal dihapus.';
    }
};
el('cetak').onclick = () => {
    if (siapkanLembar()) window.print();
};
muatDaftar();
const queryKode = new URLSearchParams(window.location.search).get('kode');
if (queryKode) {
    try {
        const validKode = kodePesanan(queryKode);
        let tersimpan = [];
        try { tersimpan = daftarKode(localStorage); } catch {}
        if (tersimpan.includes(validKode)) {
            buka(validKode);
        } else {
            kode.value = validKode;
            hitung();
        }
    } catch {
        hitung();
    }
} else {
    hitung();
}
