import { MAP_PROVIDER_CONFIG, OUTLET_CONFIG } from './outletConfig';

const osrmRouteCache = new Map();

/**
 * Hitung jarak garis lurus (Haversine) dalam satuan kilometer
 */
export function calculateHaversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
}

/**
 * Cek apakah koordinat pelanggan masih dalam radius layanan kurir dari outlet
 */
export function validateServiceRadius(lat, lng) {
    if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
        return { withinRadius: false, distanceKm: null, message: 'Tentukan titik lokasi di peta terlebih dahulu.' };
    }

    const distanceKm = calculateHaversineKm(
        OUTLET_CONFIG.coordinates.lat,
        OUTLET_CONFIG.coordinates.lng,
        lat,
        lng
    );

    const maxKm = OUTLET_CONFIG.deliveryRules.maxRadiusKm;
    if (distanceKm > maxKm) {
        return {
            withinRadius: false,
            distanceKm,
            message: `Lokasi berjarak ${distanceKm} km dari outlet (maksimal layanan kurir ${maxKm} km). Anda tetap dapat memilih opsi Antar Sendiri ke Outlet.`,
        };
    }

    return {
        withinRadius: true,
        distanceKm,
        message: `Dalam jangkauan kurir (${distanceKm} km dari outlet).`,
    };
}

/**
 * Optimasi jarak terdekat (Nearest Neighbor) dari titik awal outlet
 */
function optimizeSingleSessionStops(stops, startCoords = OUTLET_CONFIG.coordinates) {
    const remaining = [...stops];
    const ordered = [];
    let current = { lat: startCoords.lat, lng: startCoords.lng };

    while (remaining.length > 0) {
        let nearestIdx = 0;
        let nearestDist = Infinity;

        for (let i = 0; i < remaining.length; i++) {
            const dist = calculateHaversineKm(
                current.lat,
                current.lng,
                Number(remaining[i].lat),
                Number(remaining[i].lng)
            );
            if (dist < nearestDist) {
                nearestDist = dist;
                nearestIdx = i;
            }
        }

        const [chosen] = remaining.splice(nearestIdx, 1);
        ordered.push({ ...chosen, legDistanceKm: nearestDist });
        current = { lat: Number(chosen.lat), lng: Number(chosen.lng) };
    }

    return ordered;
}

/**
 * Kelompokkan order berdasarkan sesi jemput (Pagi vs Sore), lalu optimasi jarak per kelompok
 */
export function groupAndOptimizeCourierRoutes(orders = []) {
    const validStops = orders.filter(
        (o) =>
            ['MENUNGGU_JEMPUT', 'DIJEMPUT', 'SIAP_DIANTAR', 'DALAM_PERJALANAN'].includes(o.status) &&
            typeof Number(o.lat) === 'number' &&
            typeof Number(o.lng) === 'number' &&
            !Number.isNaN(Number(o.lat)) &&
            !Number.isNaN(Number(o.lng))
    );

    const pagiOrders = validStops.filter((o) => (o.pickup_session || 'Pagi') === 'Pagi');
    const soreOrders = validStops.filter((o) => o.pickup_session === 'Sore');

    return {
        Pagi: optimizeSingleSessionStops(pagiOrders),
        Sore: optimizeSingleSessionStops(soreOrders),
    };
}

/**
 * Ambil geometri jalan dari OSRM dengan memoization berbasis koordinat
 */
export async function fetchMemoizedOsrmPolyline(waypoints = []) {
    if (!Array.isArray(waypoints) || waypoints.length < 2) {
        return null;
    }

    const coordKey = waypoints
        .map((pt) => `${Number(pt.lat).toFixed(5)},${Number(pt.lng).toFixed(5)}`)
        .join(';');

    if (osrmRouteCache.has(coordKey)) {
        return osrmRouteCache.get(coordKey);
    }

    const osrmCoords = waypoints
        .map((pt) => `${Number(pt.lng).toFixed(6)},${Number(pt.lat).toFixed(6)}`)
        .join(';');

    const url = `${MAP_PROVIDER_CONFIG.osrmBaseUrl}/route/v1/driving/${osrmCoords}?overview=full&geometries=geojson`;

    try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const json = await res.json();
        const route = json?.routes?.[0];
        if (!route?.geometry?.coordinates) return null;

        const result = {
            positions: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
            distanceKm: Math.round((route.distance / 1000) * 100) / 100,
            durationMinutes: Math.max(1, Math.round(route.duration / 60)),
        };

        osrmRouteCache.set(coordKey, result);
        return result;
    } catch {
        return null;
    }
}