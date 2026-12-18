import assert from 'node:assert/strict';
import test from 'node:test';
import {
    buildAdminStatusWhatsAppMessage,
    buildAdminStatusWhatsAppUrl,
} from '../src/lib/whatsappTemplates.js';

test('buildAdminStatusWhatsAppMessage membuat template sesuai status pesanan', () => {
    const billMsg = buildAdminStatusWhatsAppMessage({
        id: 'ORD-100',
        customerName: 'Nadia',
        status: 'MENUNGGU_BAYAR',
        totalPrice: 24000,
    });
    assert.match(billMsg, /ORD-100/);
    assert.match(billMsg, /24\.000/);

    const codDeliveryMsg = buildAdminStatusWhatsAppMessage({
        id: 'ORD-101',
        customerName: 'Budi',
        status: 'SELESAI_DIANTAR',
        address: 'Jl. Banjarsari',
        paymentMethod: 'COD',
        isPaid: false,
        totalPrice: 18000,
    });
    assert.match(codDeliveryMsg, /COD/);
    assert.match(codDeliveryMsg, /18\.000/);
});

test('buildAdminStatusWhatsAppUrl menghasilkan tautan wa.me yang terenkode', () => {
    const url = buildAdminStatusWhatsAppUrl({
        id: 'ORD-102',
        customerName: 'Sari',
        phone: '081234567890',
        status: 'DIPROSES',
        estimatedFinish: 'Besok (24 Jam)',
    });
    assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
    assert.ok(url.includes('ORD-102'));
});
