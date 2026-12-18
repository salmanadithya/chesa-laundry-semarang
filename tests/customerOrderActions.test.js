import assert from 'node:assert/strict';
import test from 'node:test';
import {
    buildPickupChangeRequestMessage,
    buildReorderCartItems,
    canRequestPickupChange,
    formatFeedbackChatMessage,
    loadOrderFeedbackMap,
    saveOrderFeedback,
} from '../src/lib/customerOrderActions.js';

function createMemoryStorage() {
    const store = {};
    return {
        getItem(k) { return store[k] ?? null; },
        setItem(k, v) { store[k] = String(v); },
    };
}

test('canRequestPickupChange hanya mengizinkan status MENUNGGU_JEMPUT', () => {
    assert.equal(canRequestPickupChange({ status: 'MENUNGGU_JEMPUT' }), true);
    assert.equal(canRequestPickupChange({ status: 'DIJEMPUT' }), false);
    assert.equal(canRequestPickupChange({ status: 'SELESAI' }), false);
});

test('buildReorderCartItems menyalin layanan pesanan lama ke keranjang baru', () => {
    const items = buildReorderCartItems(
        [{ serviceId: 'kl-kilat' }, { serviceId: 'st-sprei' }],
        1700000000000
    );
    assert.equal(items.length, 2);
    assert.deepEqual(items.map((i) => i.serviceId), ['kl-kilat', 'st-sprei']);

    const fallback = buildReorderCartItems([], 1700000000000);
    assert.equal(fallback[0].serviceId, 'kl-setrika');
});

test('buildPickupChangeRequestMessage dan formatFeedbackChatMessage memformat pesan terstruktur', () => {
    const cancelMsg = buildPickupChangeRequestMessage({
        orderId: 'ORD-77',
        reason: 'Pindah ke sesi sore',
    });
    assert.match(cancelMsg, /ORD-77/);
    assert.match(cancelMsg, /Pindah ke sesi sore/);

    const fbMsg = formatFeedbackChatMessage({
        orderId: 'ORD-77',
        rating: 5,
        category: 'Ketepatan Waktu',
        comment: 'Cepat dan wangi',
    });
    assert.match(fbMsg, /Rating 5\/5/);
    assert.match(fbMsg, /Ketepatan Waktu/);
    assert.match(fbMsg, /Cepat dan wangi/);
});

test('saveOrderFeedback dan loadOrderFeedbackMap menyimpan ulasan per kode order', () => {
    const storage = createMemoryStorage();
    saveOrderFeedback(storage, 'ORD-88', {
        rating: 4,
        category: 'Kelengkapan Pakaian',
        comment: 'Lengkap semua',
    });
    const map = loadOrderFeedbackMap(storage);
    assert.equal(map['ORD-88'].rating, 4);
    assert.equal(map['ORD-88'].category, 'Kelengkapan Pakaian');
});
