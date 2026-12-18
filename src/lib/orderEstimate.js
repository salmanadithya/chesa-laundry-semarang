import { OUTLET_CONFIG } from './outletConfig.js';

/**
 * Format estimasi durasi pengerjaan dalam bahasa Indonesia yang ringkas.
 */
export function formatEstimatedDuration(estHours) {
    const hours = Number(estHours) || 48;
    if (hours <= 4) return 'Hari Ini (±4 Jam)';
    if (hours <= 24) return '1 Hari (24 Jam)';
    if (hours <= 48) return '2 Hari (48 Jam)';
    return `${Math.ceil(hours / 24)} Hari (${hours} Jam)`;
}

/**
 * Ringkasan keranjang pelanggan sebelum penimbangan di outlet:
 * - Jumlah layanan terpilih
 * - Estimasi waktu selesai terlama dari item keranjang
 * - Status radius layanan kurir & aturan gratis jemput min. 3 kg
 */
export function summarizeCartSelection(cartItems = [], getServiceFn, distanceKm = 0) {
    const items = Array.isArray(cartItems) ? cartItems : [];
    const services = items.map((item) => getServiceFn(item.serviceId)).filter(Boolean);

    const maxEstHours = services.length > 0
        ? Math.max(...services.map((srv) => Number(srv.estHours) || 24))
        : 0;

    const hasPriorityService = services.some((srv) => (Number(srv.estHours) || 48) <= 24);
    const hasKiloan = services.some((srv) => srv.category === 'kiloan');

    const rules = OUTLET_CONFIG.deliveryRules;
    const numericDistance = Number(distanceKm) || 0;
    const isWithinRadius = numericDistance <= rules.maxRadiusKm;

    return {
        itemCount: items.length,
        maxEstHours,
        estimatedFinishLabel: maxEstHours > 0 ? formatEstimatedDuration(maxEstHours) : '-',
        hasPriorityService,
        hasKiloan,
        freePickupMinKg: rules.freePickupMinKg,
        belowMinPickupFee: rules.belowMinPickupFee,
        maxRadiusKm: rules.maxRadiusKm,
        isWithinRadius,
    };
}
