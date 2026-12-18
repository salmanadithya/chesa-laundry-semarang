import assert from 'node:assert/strict';
import test from 'node:test';
import { simpanCatatan } from '../public/cek-cucian/catatan.js';
import { saveItem } from '../public/lost-found/records.js';
import { readEvidence } from '../public/quality-control/evidence.js';

function storage() {
    return {
        getItem(key) { return this[key] ?? null; },
        setItem(key, value) { this[key] = value; },
    };
}

test('tanpa catatan lokal, petugas tetap harus mencocokkan nota secara manual', () => {
    const result = readEvidence(storage(), 'ORD-1');
    assert.deepEqual(result.blockers, []);
    assert.match(result.countText, /nota/);
});

test('selisih per jenis tetap terdeteksi walau jumlah total sama', () => {
    const db = storage();
    simpanCatatan(db, 'ORD-1', [
        { jenis: 'Kaos', masuk: 2, kemas: 1 },
        { jenis: 'Jaket', masuk: 1, kemas: 2 },
    ]);
    const result = readEvidence(db, ' ord-1 ');
    assert.equal(result.blockers.length, 1);
    assert.match(result.countText, /Kurang 1 potong · Lebih 1 potong/);
    assert.deepEqual(readEvidence(db, 'ORD-2').blockers, []);
});

test('perubahan hitungan dan status barang langsung tercermin pada pemeriksaan berikutnya', () => {
    const db = storage();
    const row = { jenis: 'Atasan', masuk: 3, kemas: 0 };
    simpanCatatan(db, 'ORD-1', [row]);
    const missing = saveItem(db, { name: 'Kemeja', code: 'ORD-1', status: 'missing', location: '' });
    assert.equal(readEvidence(db, 'ORD-1').blockers.length, 2);
    assert.deepEqual(readEvidence(db, 'ORD-2').blockers, []);

    simpanCatatan(db, 'ORD-1', [{ ...row, kemas: 3 }]);
    assert.equal(readEvidence(db, 'ORD-1').blockers.length, 1);
    const found = saveItem(db, { ...missing, status: 'found', location: 'Rak A' }, missing);
    const result = readEvidence(db, 'ORD-1');
    assert.deepEqual(result.blockers, []);
    assert.match(result.itemText, /1 temuan/);
    saveItem(db, { ...found, status: 'returned' }, found);
    assert.match(readEvidence(db, 'ORD-1').itemText, /Tidak ada laporan/);
});

test('data rusak tidak dianggap sebagai hasil yang bersih dan tidak ditimpa', () => {
    const db = storage();
    const key = 'chesa:cek-cucian:v1:ORD-1';
    db.setItem(key, '{');
    assert.match(readEvidence(db, 'ORD-1').blockers[0], /tidak terbaca/);
    assert.equal(db.getItem(key), '{');
});
