import assert from 'node:assert/strict';
import test from 'node:test';
import {
    formatPickupSchedule, getWibTime, normalizePickupSession, validatePickupSchedule,
} from '../src/lib/pickupSchedule.js';

test('ID dan label lama menampilkan tanggal serta sesi yang sama', () => {
    for (const raw of ['Sore', 'sore', 'Sesi Sore (13.00 – 19.00 WIB)']) {
        const pickupSession = normalizePickupSession(raw);
        assert.equal(pickupSession, 'Sore');
        const label = formatPickupSchedule({ pickupDate: '2026-12-19', pickupSession });
        assert.equal(label, '19 Des 2026 · Sesi Sore (13.00 – 19.00 WIB)');
    }
    assert.equal(normalizePickupSession(''), '');
    assert.equal(normalizePickupSession('Khusus'), 'Khusus');
});

test('tanggal berganti pada tengah malam WIB, bukan tengah malam UTC', () => {
    const midnight = new Date('2026-12-31T17:00:00Z');
    assert.deepEqual(getWibTime(midnight), { date: '2027-01-01', minutes: 0 });
    assert.equal(validatePickupSchedule('2026-12-31', 'Sore', midnight).valid, false);
    assert.equal(validatePickupSchedule('2027-01-01', 'Pagi', midnight).valid, true);
});

test('tanggal harus valid dan sesi harus memakai ID dari konfigurasi outlet', () => {
    const now = new Date('2026-01-01T01:00:00Z');
    for (const date of ['', '2026-02-30', '20/12/2026', 'abc']) {
        assert.equal(validatePickupSchedule(date, 'Pagi', now).valid, false);
    }
    for (const id of ['', 'sore', 'Sesi Pagi (08.00 – 12.00 WIB)']) {
        assert.equal(validatePickupSchedule('2026-12-20', id, now).valid, false);
    }
});

for (const [session, cutoff, expired] of [
    ['Pagi', '11:30:59', '11:31:00'],
    ['Sore', '18:30:59', '18:31:00'],
]) {
    test(`sesi ${session} ditutup setelah menit batas pemesanan WIB`, () => {
        const date = '2026-12-18';
        const at = (time) => new Date(`${date}T${time}+07:00`);
        assert.equal(validatePickupSchedule(date, session, at(cutoff)).valid, true);
        assert.equal(validatePickupSchedule(date, session, at(expired)).valid, false);
        assert.equal(validatePickupSchedule('2026-12-19', session, at('20:00:00')).valid, true);
    });
}
