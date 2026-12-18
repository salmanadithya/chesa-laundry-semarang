import assert from 'node:assert/strict';
import test from 'node:test';
import { simpanCatatan } from '../public/cek-cucian/catatan.js';
import { checks } from '../public/quality-control/checklist.js';
import { clearHistory, historyFor, orderCodes, saveInspection } from '../public/quality-control/history.js';

function storage() {
    return {
        getItem(key) { return this[key] ?? null; },
        setItem(key, value) { this[key] = value; },
        removeItem(key) { delete this[key]; },
    };
}

const answers = Object.fromEntries(checks.map(({ id }) => [id, 'pass']));
const form = { code: ' ord-qc1 ', answers };

test('pemeriksaan ulang tersimpan terpisah tanpa mengganti temuan awal', () => {
    const db = storage();
    const first = saveInspection(db, {
        ...form, answers: { ...answers, dry: 'fail' }, note: ' Bagian kerah lembap. ',
    });
    const second = saveInspection(db, form, first.id);
    assert.deepEqual(historyFor(db, 'ORD-QC1'), [second, first]);
    assert.equal(first.status, 'hold');
    assert.equal(first.note, 'Bagian kerah lembap.');
    assert.equal(second.status, 'pass');
    assert.deepEqual(orderCodes(db), ['ORD-QC1']);
});

test('bukti disimpan sesuai kondisi pada saat pemeriksaan', () => {
    const db = storage();
    const row = { jenis: 'Jaket', masuk: 2, kemas: 1 };
    simpanCatatan(db, form.code, [row]);
    const first = saveInspection(db, form);
    simpanCatatan(db, form.code, [{ ...row, kemas: 2 }]);
    const second = saveInspection(db, form, first.id);
    assert.equal(first.status, 'hold');
    assert.equal(second.status, 'pass');
    assert.match(historyFor(db, form.code)[1].evidence.countText, /Kurang 1/);
});

test('kode atau pemeriksaan tidak lengkap tidak masuk riwayat', () => {
    const db = storage();
    assert.throws(() => saveInspection(db, { ...form, code: ' ' }));
    assert.throws(() => saveInspection(db, { ...form, answers: { clean: 'fail' } }), /Lengkapi/);
    assert.throws(() => saveInspection(db, { ...form, note: 'a'.repeat(281) }), /280/);
    assert.deepEqual(orderCodes(db), []);
});

test('tab lama tidak menimpa riwayat dan hapus hanya berlaku untuk QC satu nota', () => {
    const db = storage();
    const first = saveInspection(db, form);
    const second = saveInspection(db, form, first.id);
    const other = saveInspection(db, { ...form, code: 'ORD-2' });
    simpanCatatan(db, form.code, [{ jenis: 'Atasan', masuk: 1, kemas: 1 }]);
    assert.throws(() => saveInspection(db, form, first.id), /tab lain/);
    assert.throws(() => clearHistory(db, form.code, first.id), /tab lain/);
    clearHistory(db, form.code, second.id);
    assert.deepEqual(historyFor(db, form.code), []);
    assert.deepEqual(historyFor(db, 'ORD-2'), [other]);
    assert.deepEqual(orderCodes(db), ['ORD-2', 'ORD-QC1']);
});
