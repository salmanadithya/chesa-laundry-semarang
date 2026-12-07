import { MAP_PROVIDER_CONFIG } from './outletConfig';

const reverseCache = new Map();
const searchCache = new Map();
let activeController = null;

/**
 * Reverse geocode koordinat menjadi saran alamat jalan/kelurahan (tanpa nomor rumah fiktif)
 */
export async function reverseGeocodeSuggestion(lat, lng) {
    const key = `${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`;
    if (reverseCache.has(key)) {
        return reverseCache.get(key);
    }

    if (activeController) {
        activeController.abort();
    }
    activeController = new AbortController();

    const url = `${MAP_PROVIDER_CONFIG.nominatimBaseUrl}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`;

    try {
        const res = await fetch(url, {
            signal: activeController.signal,
            headers: {
                'Accept-Language': 'id',
            },
        });
        if (!res.ok) return null;
        const data = await res.json();
        const addr = data?.address || {};

        // Susun hanya nama jalan, kelurahan, kecamatan, kota (tanpa nomor rumah rekaan)
        const parts = [
            addr.road || addr.pedestrian || addr.neighbourhood || addr.suburb,
            addr.village || addr.suburb,
            addr.city_district || addr.district,
            addr.city || addr.town || 'Semarang',
        ].filter(Boolean);

        const uniqueParts = [...new Set(parts)];
        const formatted = uniqueParts.length > 0 ? uniqueParts.join(', ') : data.display_name || '';

        if (formatted) {
            reverseCache.set(key, formatted);
        }
        return formatted;
    } catch (err) {
        if (err.name === 'AbortError') return null;
        return null;
    }
}

/**
 * Pencarian alamat sekitar Semarang dengan cache & pembatalan request lama
 */
export async function searchAddressSemarang(queryText) {
    const q = String(queryText || '').trim();
    if (q.length < 3) return [];

    const cacheKey = q.toLowerCase();
    if (searchCache.has(cacheKey)) {
        return searchCache.get(cacheKey);
    }

    if (activeController) {
        activeController.abort();
    }
    activeController = new AbortController();

    const boundedQuery = `${q}, Semarang, Jawa Tengah`;
    const url = `${MAP_PROVIDER_CONFIG.nominatimBaseUrl}/search?format=jsonv2&q=${encodeURIComponent(
        boundedQuery
    )}&limit=5&addressdetails=1`;

    try {
        const res = await fetch(url, {
            signal: activeController.signal,
            headers: {
                'Accept-Language': 'id',
            },
        });
        if (!res.ok) return [];
        const results = await res.json();
        const mapped = (results || []).map((item) => ({
            displayName: item.display_name,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
        }));
        searchCache.set(cacheKey, mapped);
        return mapped;
    } catch {
        return [];
    }
}