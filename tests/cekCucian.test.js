import test from 'node:test';
import assert from 'node:assert/strict';
import { rekapCucian } from '../public/cek-cucian/rekap.js';

test('jumlah total yang sama belum tentu cocok per jenis pakaian', () => {
    const hasil = rekapCucian([
        { jenis: 'Atasan', masuk: 3, kemas: 2 },
        { jenis: 'Celana', masuk: 1, kemas: 2 },
    ]);
    assert.equal(hasil.masuk, hasil.kemas);
    assert.equal(hasil.kurang, 1);
    assert.equal(hasil.lebih, 1);
    assert.deepEqual(hasil.rincian.map((item) => item.selisih), [-1, 1]);
    assert.equal(hasil.status, 'periksa');
});

test('formulir kosong tidak dianggap selesai', () => {
    assert.equal(rekapCucian([]).status, 'kosong');
    assert.equal(rekapCucian([{ jenis: 'Handuk', masuk: '', kemas: '0' }]).status, 'kosong');
});

test('pakaian yang hanya tercatat saat dikemas ditandai sebagai kelebihan', () => {
    const hasil = rekapCucian([{ jenis: 'Rok', masuk: '', kemas: '2' }]);
    assert.equal(hasil.lebih, 2);
    assert.equal(hasil.status, 'periksa');
});

test('cocok jika semua jenis sesuai dan ada cucian masuk', () => {
    const hasil = rekapCucian([
        { jenis: 'Atasan', masuk: '4', kemas: '4' },
        { jenis: 'Handuk', masuk: 2, kemas: 2 },
    ]);
    assert.equal(hasil.status, 'sesuai');
    assert.equal(hasil.kemas, 6);
});

test('jumlah negatif, pecahan, atau bukan angka ditolak pada kedua kolom', () => {
    for (const nilai of [-1, '2.5', '3kg', NaN, Infinity]) {
        assert.throws(() => rekapCucian([{ jenis: 'Kaos', masuk: nilai, kemas: 1 }]), RangeError);
        assert.throws(() => rekapCucian([{ jenis: 'Kaos', masuk: 1, kemas: nilai }]), RangeError);
    }
});
