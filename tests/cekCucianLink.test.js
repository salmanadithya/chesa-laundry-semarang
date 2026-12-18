import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCekCucianUrl, extractKodeFromSearch } from '../src/lib/cekCucianLink.js';

test('buildCekCucianUrl menyusun URL cek cucian dengan parameter kode', () => {
    assert.equal(buildCekCucianUrl(' ord-123 '), '/cek-cucian.html?kode=ORD-123');
    assert.equal(buildCekCucianUrl(''), '/cek-cucian.html');
});

test('extractKodeFromSearch membaca parameter ?kode secara aman', () => {
    assert.equal(extractKodeFromSearch('?kode=ord-8a12bc34'), 'ORD-8A12BC34');
    assert.equal(extractKodeFromSearch('?lain=1'), '');
    assert.equal(extractKodeFromSearch(''), '');
});
