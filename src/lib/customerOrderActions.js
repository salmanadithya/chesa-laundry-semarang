const FEEDBACK_STORAGE_KEY = 'chesa_laundry_feedback_v1';

export const FEEDBACK_CATEGORIES = [
    'Kualitas Cuci & Wangi',
    'Ketepatan Waktu',
    'Kelengkapan Pakaian',
    'Pelayanan Kurir',
    'Keluhan / Saran Lain',
];

/**
 * Pelanggan dapat mengajukan perubahan atau pembatalan penjemputan
 * selama kurir belum berangkat (status masih MENUNGGU_JEMPUT).
 */
export function canRequestPickupChange(order) {
    return order?.status === 'MENUNGGU_JEMPUT';
}

/**
 * Mengonversi item pesanan lama menjadi item keranjang baru untuk fitur Pesan Lagi.
 */
export function buildReorderCartItems(orderItems = [], nowMs = Date.now()) {
    const items = Array.isArray(orderItems) ? orderItems : [];
    const mapped = items
        .filter((item) => Boolean(item?.serviceId))
        .map((item, idx) => ({
            cartId: `cart-reorder-${nowMs}-${idx}`,
            serviceId: item.serviceId,
        }));

    if (mapped.length > 0) return mapped;
    return [{ cartId: `cart-reorder-${nowMs}-0`, serviceId: 'kl-setrika' }];
}

/**
 * Menyusun pesan terstruktur untuk permintaan ubah jadwal atau pembatalan penjemputan.
 */
export function buildPickupChangeRequestMessage({ orderId, reason = '' }) {
    const cleanReason = String(reason || '').trim();
    const detail = cleanReason
        ? `Alasan/perubahan: ${cleanReason}`
        : 'Mohon bantu ubah jadwal atau batalkan penjemputan pesanan ini sebelum kurir berangkat.';
    return `[PERMINTAAN UBAH / BATAL JEMPUT] Pesanan ${orderId}. ${detail}`;
}

/**
 * Menyusun pesan evaluasi layanan & keluhan untuk dikirim ke thread pesanan.
 */
export function formatFeedbackChatMessage({ orderId, rating, category, comment = '' }) {
    const stars = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    const cat = String(category || FEEDBACK_CATEGORIES[0]).trim();
    const cleanComment = String(comment || '').trim();
    const notePart = cleanComment ? ` Catatan: ${cleanComment}` : '';
    return `[ULASAN & EVALUASI] Pesanan ${orderId} · Rating ${stars}/5 (${cat}).${notePart}`;
}

export function loadOrderFeedbackMap(storage) {
    try {
        const raw = storage?.getItem?.(FEEDBACK_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

export function saveOrderFeedback(storage, orderId, feedback) {
    if (!orderId) return {};
    const current = loadOrderFeedbackMap(storage);
    const next = {
        ...current,
        [orderId]: {
            rating: Math.min(5, Math.max(1, Math.round(Number(feedback?.rating) || 5))),
            category: String(feedback?.category || FEEDBACK_CATEGORIES[0]),
            comment: String(feedback?.comment || '').trim(),
            submittedAt: feedback?.submittedAt || new Date().toISOString(),
        },
    };
    try {
        storage?.setItem?.(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    } catch {
        // Abaikan jika penyimpanan lokal diblokir browser
    }
    return next;
}
