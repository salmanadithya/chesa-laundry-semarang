import assert from 'node:assert/strict';
import test from 'node:test';
import {
    filterAndSortAdminOrders,
    getOrderPriorityRank,
    isPriorityOrder,
} from '../src/lib/orderFilters.js';

const SAMPLE_ORDERS = [
    {
        id: 'ORD-REG1',
        customerName: 'Budi Santoso',
        phone: '628123456789',
        address: 'Jl. Durian Raya',
        pickupSession: 'Sesi Pagi (08.00 – 12.00 WIB)',
        items: [{ serviceId: 'kl-setrika' }],
    },
    {
        id: 'ORD-EXP1',
        customerName: 'Nadia Putri',
        phone: '628198765432',
        address: 'Jl. Banjarsari Tembalang',
        pickupSession: 'Sore',
        items: [{ serviceId: 'kl-kilat' }],
    },
    {
        id: 'ORD-1HR1',
        customerName: 'Rizky Pratama',
        phone: '628155566677',
        address: 'Jl. Setiabudi',
        pickupSession: 'Pagi',
        items: [{ serviceId: 'kl-1hari' }],
    },
];

test('getOrderPriorityRank dan isPriorityOrder mendeteksi layanan kilat dan 1 hari', () => {
    assert.equal(getOrderPriorityRank(SAMPLE_ORDERS[0]), 3);
    assert.equal(getOrderPriorityRank(SAMPLE_ORDERS[1]), 1);
    assert.equal(getOrderPriorityRank(SAMPLE_ORDERS[2]), 2);
    assert.equal(isPriorityOrder(SAMPLE_ORDERS[0]), false);
    assert.equal(isPriorityOrder(SAMPLE_ORDERS[1]), true);
});

test('filterAndSortAdminOrders mengurutkan prioritas dan menyaring sesi serta query', () => {
    const sorted = filterAndSortAdminOrders(SAMPLE_ORDERS);
    assert.deepEqual(sorted.map((o) => o.id), ['ORD-EXP1', 'ORD-1HR1', 'ORD-REG1']);

    const pagiOnly = filterAndSortAdminOrders(SAMPLE_ORDERS, { sessionFilter: 'Pagi' });
    assert.deepEqual(pagiOnly.map((o) => o.id), ['ORD-1HR1', 'ORD-REG1']);

    const byName = filterAndSortAdminOrders(SAMPLE_ORDERS, { query: 'nadia' });
    assert.deepEqual(byName.map((o) => o.id), ['ORD-EXP1']);

    const priorityOnly = filterAndSortAdminOrders(SAMPLE_ORDERS, { onlyPriority: true });
    assert.deepEqual(priorityOnly.map((o) => o.id), ['ORD-EXP1', 'ORD-1HR1']);
});
