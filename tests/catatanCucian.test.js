import assert from 'node:assert/strict';
import test from 'node:test';
import {
    bukaCatatan, daftarKode, hapusCatatan, simpanCatatan,
} from '../public/cek-cucian/catatan.js';

function penyimpanan() {
    return {
        getItem(key) { return this[key] ?? null; },
        setItem(key, value) { this[key] = value; },
        removeItem(key) { delete this[key]; },
    };
}

test('petugas bisa membuka ulang hitungan awal dan memperbarui hasil kemas', () => {
    const storage = penyimpanan();
    const baris = { jenis: 'Atasan', masuk: 5, kemas: 0 };
    simpanCatatan(storage, ' ord-abc ', [baris]);
    assert.deepEqual(daftarKode(storage), ['ORD-ABC']);
    assert.equal(bukaCatatan(storage, 'ORD-ABC')[0].selisih, -5);
    simpanCatatan(storage, 'ORD-ABC', [{ ...baris, kemas: 5 }]);
    assert.equal(bukaCatatan(storage, 'ord-abc')[0].selisih, 0);
});

test('menghapus satu nota tidak mengubah pesanan lain atau data aplikasi utama', () => {
    const storage = penyimpanan();
    storage.setItem('pengaturan', 'lama');
    const daftar = [{ jenis: 'Handuk', masuk: 1, kemas: 1 }];
    simpanCatatan(storage, 'ORD-A', daftar);
    simpanCatatan(storage, 'ORD-B', daftar);
    hapusCatatan(storage, 'ORD-A');
    assert.deepEqual(daftarKode(storage), ['ORD-B']);
    assert.equal(storage.getItem('pengaturan'), 'lama');
    assert.throws(() => bukaCatatan(storage, 'ORD-A'));
});

test('kode tidak valid, catatan kosong, atau jumlah negatif tidak menimpa data', () => {
    const storage = penyimpanan();
    const daftar = [{ jenis: 'Jaket', masuk: 2, kemas: 1 }];
    simpanCatatan(storage, 'ORD-A', daftar);
    assert.throws(() => simpanCatatan(storage, '', daftar));
    assert.throws(() => simpanCatatan(storage, 'ORD-A', []));
    assert.throws(() => simpanCatatan(storage, 'ORD-A', [{ ...daftar[0], masuk: -1 }]));
    assert.equal(bukaCatatan(storage, 'ORD-A')[0].masuk, 2);
});
