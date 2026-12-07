import { OUTLET_CONFIG } from './outletConfig';

export const ORDER_STATUS_META = {
    MENUNGGU_JEMPUT: {
        code: 'MENUNGGU_JEMPUT',
        label: 'Menunggu Penjemputan',
        shortLabel: 'Menunggu Jemput',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
        stepIndex: 1,
    },
    DIJEMPUT: {
        code: 'DIJEMPUT',
        label: 'Kurir Menjemput Cucian',
        shortLabel: 'Dijemput Kurir',
        badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
        stepIndex: 2,
    },
    PROSES_CUCI: {
        code: 'PROSES_CUCI',
        label: 'Sedang Dicuci & Diproses',
        shortLabel: 'Proses Cuci',
        badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        stepIndex: 3,
    },
    SIAP_DIANTAR: {
        code: 'SIAP_DIANTAR',
        label: 'Selesai Dicuci — Siap Diantar',
        shortLabel: 'Siap Diantar',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
        stepIndex: 4,
    },
    DALAM_PERJALANAN: {
        code: 'DALAM_PERJALANAN',
        label: 'Kurir Dalam Perjalanan Mengantar',
        shortLabel: 'Dalam Pengantaran',
        badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
        stepIndex: 5,
    },
    SELESAI: {
        code: 'SELESAI',
        label: 'Selesai & Cucian Diterima',
        shortLabel: 'Selesai',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        stepIndex: 6,
    },
    GAGAL_JEMPUT: {
        code: 'GAGAL_JEMPUT',
        label: 'Gagal Dijemput (Perlu Jadwal Ulang)',
        shortLabel: 'Gagal Jemput',
        badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
        stepIndex: 0,
    },
    DIBATALKAN: {
        code: 'DIBATALKAN',
        label: 'Pesanan Dibatalkan',
        shortLabel: 'Dibatalkan',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
        stepIndex: 0,
    },
};

export function getStatusMeta(status) {
    return (
        ORDER_STATUS_META[status] || {
            code: status || 'MENUNGGU_JEMPUT',
            label: status || 'Menunggu Penjemputan',
            shortLabel: status || 'Menunggu',
            badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
            stepIndex: 1,
        }
    );
}

/**
 * Sanitasi input kuantitas layanan:
 * - Kategori 'satuan': wajib bilangan bulat >= 0
 * - Kategori 'kiloan': desimal 1 angka di belakang koma (step 0.1)
 */
export function sanitizeServiceQty(rawValue, category = 'kiloan') {
    const num = Number(rawValue);
    if (!Number.isFinite(num) || num <= 0) return 0;
    if (category === 'satuan') {
        return Math.floor(num);
    }
    return Math.round(num * 10) / 10;
}

/**
 * Pembulatan berat timbangan ke atas sesuai kebijakan outlet
 */
export function applyWeightRounding(weightKg, step = OUTLET_CONFIG.deliveryRules.weightRoundingStep) {
    const clean = Math.max(0, Number(weightKg) || 0);
    if (clean === 0) return 0;
    if (!step || step <= 0.1) {
        return Math.round(clean * 10) / 10;
    }
    const rounded = Math.ceil(clean / step) * step;
    return Math.round(rounded * 100) / 100;
}

/**
 * Hitung total berat kiloan & biaya antar-jemput
 * @param {Array} items - daftar item keranjang/order
 * @param {'PICKUP' | 'DROP_OFF'} deliveryMode - dijemput kurir atau antar sendiri ke outlet
 */
export function calculateOrderEstimate(items = [], deliveryMode = 'PICKUP') {
    let totalKiloanKg = 0;
    let servicesSubtotal = 0;

    for (const item of items) {
        const qty = sanitizeServiceQty(item.qty ?? item.actual_qty ?? item.est_qty, item.category);
        const price = Number(item.price ?? item.unit_price) || 0;
        if (qty <= 0) continue;

        if (item.category === 'kiloan') {
            totalKiloanKg += qty;
        }
        servicesSubtotal += Math.round(qty * price);
    }

    totalKiloanKg = Math.round(totalKiloanKg * 10) / 10;
    const isFreePickupEligible = totalKiloanKg >= OUTLET_CONFIG.deliveryRules.freePickupMinKg;

    let deliveryFee = 0;
    if (deliveryMode === 'PICKUP' && !isFreePickupEligible && servicesSubtotal > 0) {
        deliveryFee = OUTLET_CONFIG.deliveryRules.belowMinPickupFee;
    }

    return {
        totalKiloanKg,
        servicesSubtotal,
        isFreePickupEligible,
        deliveryFee,
        grandTotal: servicesSubtotal + deliveryFee,
    };
}

/**
 * Validasi tanggal dan sesi jemput terhadap jam operasional (07.00 - 20.00 WIB)
 */
export function validatePickupSchedule(pickupDateStr, sessionId, now = new Date()) {
    if (!pickupDateStr) {
        return { valid: false, message: 'Pilih tanggal penjemputan terlebih dahulu.' };
    }

    const todayStr = now.toISOString().slice(0, 10);
    if (pickupDateStr < todayStr) {
        return { valid: false, message: 'Tanggal penjemputan tidak boleh di masa lalu.' };
    }

    const session = OUTLET_CONFIG.pickupSessions.find((s) => s.id === sessionId);
    if (!session) {
        return { valid: false, message: 'Pilih sesi penjemputan (Pagi atau Sore).' };
    }

    if (pickupDateStr === todayStr) {
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const closeMinutes = OUTLET_CONFIG.operationalHours.closeHour * 60;
        const cutoffMinutes = session.cutoffHour * 60 + session.cutoffMinute;

        if (currentMinutes >= closeMinutes) {
            return {
                valid: false,
                message: 'Jam operasional hari ini (07.00–20.00 WIB) telah berakhir. Silakan pilih tanggal besok.',
            };
        }

        if (currentMinutes > cutoffMinutes) {
            return {
                valid: false,
                message: `Batas waktu pemesanan ${session.label} hari ini sudah lewat. Pilih sesi berikutnya atau tanggal besok.`,
            };
        }
    }

    return { valid: true, message: '' };
}