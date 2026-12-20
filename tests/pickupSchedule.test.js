import assert from 'node:assert/strict';
import test from 'node:test';
import {
    firstPickupDate, formatPickupSchedule, getWibTime, normalizePickupSession, splitPickupQueue, validatePickupSchedule,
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
    for (const date of ['', '2026-02-30', '20/12/2026', 'abc', '2026-12-20T00:00:00Z', '12026-12-20']) {
        assert.equal(validatePickupSchedule(date, 'Pagi', now).valid, false);
    }
    for (const id of ['', 'sore', 'Sesi Pagi (08.00 – 12.00 WIB)']) {
        assert.equal(validatePickupSchedule('2026-12-20', id, now).valid, false);
    }
});

test('tanggal awal mengikuti WIB dan maju setelah sesi terakhir ditutup', () => {
    const at = (time) => new Date(`2026-12-31T${time}+07:00`);
    for (const time of ['00:00:00', '11:31:00', '18:30:59']) {
        assert.equal(firstPickupDate(at(time)), '2026-12-31');
    }
    for (const time of ['18:31:00', '20:00:00', '23:59:59']) {
        const now = at(time);
        const tomorrow = firstPickupDate(now);
        assert.equal(tomorrow, '2027-01-01');
        for (const slot of ['Pagi', 'Sore']) {
            assert.equal(validatePickupSchedule('2026-12-31', slot, now).valid, false);
            assert.equal(validatePickupSchedule(tomorrow, slot, now).valid, true);
        }
    }
});

test('jadwal tidak bergeser ke tanggal perangkat di sekitar tengah malam WIB', () => {
    assert.equal(firstPickupDate(new Date('2028-02-28T14:30:00Z')), '2028-02-29');
    assert.equal(firstPickupDate(new Date('2028-02-28T17:00:00Z')), '2028-02-29');
    assert.equal(firstPickupDate(new Date('2028-02-29T14:30:00Z')), '2028-03-01');
});

test('rute kurir menahan pesanan mendatang hingga tanggal jemput tanpa menghilangkan antrean lama', () => {
    const waiting = { status: 'MENUNGGU_JEMPUT' };
    const today = { ...waiting, pickupDate: '2026-12-20' };
    const tomorrow = { ...waiting, pickupDate: '2026-12-21' };
    const later = { ...waiting, pickupDate: '2026-12-23' };
    const onRoute = { status: 'DIJEMPUT', pickupDate: '2026-12-19' };
    const orders = [later, today, tomorrow, onRoute, waiting,
        { ...today, deliveryMode: 'DROP_OFF' }, { ...today, status: 'SIAP_TIMBANG' }];
    assert.deepEqual(splitPickupQueue(orders, '2026-12-20'), {
        ready: [today, onRoute, waiting], upcoming: [tomorrow, later],
    });
    assert.deepEqual(splitPickupQueue(orders, '2026-12-21'), {
        ready: [today, tomorrow, onRoute, waiting], upcoming: [later],
    });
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
