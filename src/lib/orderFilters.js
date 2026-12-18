import { normalizePickupSession } from './pickupSchedule.js';

const PRIORITY_RANKS = {
    'kl-kilat': 1,
    'kl-1hari': 2,
};

function defaultGetItems(order) {
    if (Array.isArray(order?.items) && order.items.length > 0) return order.items;
    return order?.serviceId ? [{ serviceId: order.serviceId }] : [];
}

/**
 * Mengembalikan tingkat prioritas pengerjaan:
 * 1 = Cuci Kilat (4 Jam), 2 = Cuci 1 Hari, 3 = Reguler/Satuan.
 */
export function getOrderPriorityRank(order, getOrderItemsFn = defaultGetItems) {
    const items = getOrderItemsFn(order);
    let best = 3;
    for (const item of items) {
        const rank = PRIORITY_RANKS[item?.serviceId] || 3;
        if (rank < best) best = rank;
    }
    return best;
}

export function isPriorityOrder(order, getOrderItemsFn = defaultGetItems) {
    return getOrderPriorityRank(order, getOrderItemsFn) < 3;
}

/**
 * Menyaring dan mengurutkan antrean operasional admin berdasarkan:
 * - kata kunci (kode order, nama pelanggan, nomor telepon, alamat)
 * - sesi penjemputan ('ALL' | 'Pagi' | 'Sore')
 * - filter khusus layanan prioritas (Kilat / 1 Hari)
 */
export function filterAndSortAdminOrders(
    orders = [],
    { query = '', sessionFilter = 'ALL', onlyPriority = false } = {},
    getOrderItemsFn = defaultGetItems
) {
    const cleanQuery = String(query || '').trim().toLowerCase();

    const filtered = (Array.isArray(orders) ? orders : []).filter((order) => {
        if (sessionFilter && sessionFilter !== 'ALL') {
            const normSession = normalizePickupSession(order?.pickupSession || '');
            if (normSession !== sessionFilter) return false;
        }
        if (onlyPriority && !isPriorityOrder(order, getOrderItemsFn)) {
            return false;
        }
        if (cleanQuery) {
            const haystack = [
                order?.id,
                order?.customerName,
                order?.phone,
                order?.address,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            if (!haystack.includes(cleanQuery)) return false;
        }
        return true;
    });

    return [...filtered].sort(
        (a, b) => getOrderPriorityRank(a, getOrderItemsFn) - getOrderPriorityRank(b, getOrderItemsFn)
    );
}
