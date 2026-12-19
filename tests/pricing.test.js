import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateOrderEstimate, sanitizeServiceQty } from '../src/lib/pricing.js';

const kiloan = (qty) => ({ category: 'kiloan', qty, price: 6000 });

test('ongkir Rp5.000 hanya dikenakan sekali di bawah batas gratis jemput 3 kg', () => {
    const below = calculateOrderEstimate([kiloan(1.3), kiloan(1.6)]);
    assert.equal(below.totalKiloanKg, 2.9);
    assert.equal(below.deliveryFee, 5000);
    assert.equal(below.grandTotal, 22400);

    const threshold = calculateOrderEstimate([kiloan(1.3), kiloan(1.7)]);
    assert.equal(threshold.isFreePickupEligible, true);
    assert.equal(threshold.deliveryFee, 0);
    assert.equal(threshold.grandTotal, 18000);
});

test('layanan satuan menambah subtotal tanpa menambah berat kiloan', () => {
    const estimate = calculateOrderEstimate([
        { category: 'kiloan', est_qty: 4, actual_qty: 2.5, unit_price: 6000 },
        { category: 'satuan', qty: 2, price: 10000 },
    ]);
    assert.equal(estimate.totalKiloanKg, 2.5);
    assert.equal(estimate.servicesSubtotal, 35000);
    assert.equal(estimate.grandTotal, 40000);
});

test('antar sendiri dan keranjang kosong bebas ongkir', () => {
    assert.equal(calculateOrderEstimate([kiloan(2)], 'DROP_OFF').grandTotal, 12000);
    assert.equal(calculateOrderEstimate([]).grandTotal, 0);
    assert.equal(calculateOrderEstimate([kiloan(-1), kiloan('abc')]).deliveryFee, 0);
});

test('berat dibulatkan satu desimal dan jumlah satuan harus utuh', () => {
    assert.equal(sanitizeServiceQty('2.36', 'kiloan'), 2.4);
    assert.equal(sanitizeServiceQty('2.9', 'satuan'), 2);
    assert.equal(sanitizeServiceQty(Infinity, 'kiloan'), 0);
});
