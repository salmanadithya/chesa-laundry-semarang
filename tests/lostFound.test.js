import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteItem, filterItems, loadItems, saveItem } from '../public/lost-found/records.js';

function storage() {
    return {
        getItem(key) { return this[key] ?? null; },
        setItem(key, value) { this[key] = value; },
        removeItem(key) { delete this[key]; },
    };
}

const report = { name: ' Jaket biru ', code: ' ord-ab12 ', location: '', status: 'missing' };
const found = { ...report, location: 'Rak B2', status: 'found' };

test('laporan yang ditemukan dan dikembalikan tetap satu catatan dengan waktu tiap tahap', () => {
    const db = storage();
    const first = saveItem(db, report, null, 100);
    const match = saveItem(db, found, first, 200);
    const resolved = saveItem(db, { ...match, status: 'returned' }, match, 300);
    assert.deepEqual(loadItems(db), [resolved]);
    assert.equal(resolved.id, first.id);
    assert.equal(resolved.code, 'ORD-AB12');
    assert.equal(resolved.name, 'Jaket biru');
    assert.equal(resolved.createdAt, 100);
    assert.equal(resolved.foundAt, 200);
    assert.equal(resolved.returnedAt, 300);
    const reopened = saveItem(db, found, resolved, 400);
    assert.equal(reopened.foundAt, 200);
    assert.equal(reopened.returnedAt, null);
});

test('temuan tanpa kode pesanan boleh dicatat dan dicari berdasarkan lokasi', () => {
    const db = storage();
    const coat = saveItem(db, report, null, 100);
    const sock = saveItem(db, { ...found, name: 'Kaus kaki', code: '' }, null, 200);
    const items = loadItems(db);
    assert.deepEqual(items, [sock, coat]);
    assert.deepEqual(filterItems(items, 'found', 'rak b2'), [sock]);
    assert.deepEqual(filterItems(items, 'all', ' ORD-ab12 '), [coat]);
    assert.deepEqual(filterItems(items, 'missing', 'kaus'), []);
    assert.deepEqual(filterItems(items, 'all', 'JAKET'), [coat]);
});

test('isian tidak sah dan pengembalian sebelum barang ditemukan ditolak', () => {
    const db = storage();
    const first = saveItem(db, report);
    for (const changes of [
        { name: '  ' }, { code: 'kode?' }, { location: ' ' },
        { status: 'unknown' }, { status: 'returned' },
    ]) {
        assert.throws(() => saveItem(db, { ...found, ...changes }, first));
    }
    assert.deepEqual(loadItems(db), [first]);
});

test('perubahan dari tab lain tidak tertimpa dan penghapusan tidak mengusik data lain', () => {
    const db = storage();
    db.setItem('chesa:cek-cucian:v1:ORD-AB12', 'data cek potong');
    const first = saveItem(db, report);
    const second = saveItem(db, { ...report, name: 'Syal' });
    const latest = saveItem(db, found, first);
    assert.throws(() => saveItem(db, report, first), /sudah berubah/);
    assert.throws(() => deleteItem(db, first), /sudah berubah/);
    deleteItem(db, latest);
    assert.deepEqual(loadItems(db), [second]);
    assert.equal(db.getItem('chesa:cek-cucian:v1:ORD-AB12'), 'data cek potong');
});
