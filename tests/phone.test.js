import assert from 'node:assert/strict';
import test from 'node:test';
import {
    buildWhatsAppUrl, formatDisplayPhone, isValidIndonesianPhone, normalizePhoneId,
} from '../src/lib/phone.js';

test('nomor lokal dan internasional mengarah ke kontak WhatsApp yang sama', () => {
    for (const input of ['0812-0000-0123', '81200000123', '+62 812 0000 0123', '6281200000123']) {
        assert.equal(normalizePhoneId(input), '6281200000123');
        assert.equal(isValidIndonesianPhone(input), true);
        assert.equal(formatDisplayPhone(input), '+62 812-0000-0123');
        assert.equal(buildWhatsAppUrl(input), 'https://wa.me/6281200000123');
    }
});

test('nomor kosong, terlalu pendek, terlalu panjang atau bukan HP Indonesia ditolak', () => {
    for (const input of ['', null, '---', '08123', '08120000000000000', '02412345678', '+441234567890']) {
        assert.equal(isValidIndonesianPhone(input), false, String(input));
    }
    assert.equal(buildWhatsAppUrl('', 'Isi pesan'), '#');
});

test('tautan WhatsApp mempertahankan baris baru, emoji, dan tanda baca dalam satu pesan', () => {
    const message = 'Cuci & lipat #12\nJemput jam 8 + 15 menit? 🧺';
    const url = new URL(buildWhatsAppUrl('081200000123', message));
    assert.deepEqual([...url.searchParams], [['text', message]]);
    assert.equal(url.hash, '');
});
