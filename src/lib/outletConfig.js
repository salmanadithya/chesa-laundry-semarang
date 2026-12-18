export const OUTLET_CONFIG = {
    name: 'Chesa Laundry Semarang',
    address: 'Jl. Durian Raya No. 15A, Pedalangan, Kec. Banyumanik, Kota Semarang, Jawa Tengah 50268',
    whatsappNumber: '6281219608267',
    whatsappDisplay: '0812-1960-8267',
    coordinates: {
        lat: -7.0563,
        lng: 110.4317,
    },
    operationalHours: {
        openHour: 7,   // 07:00 WIB
        closeHour: 20, // 20:00 WIB
        label: '07.00 – 20.00 WIB (Setiap Hari)',
    },
    pickupSessions: [
        {
            id: 'Pagi',
            label: 'Sesi Pagi (08.00 – 12.00 WIB)',
            cutoffHour: 11,
            cutoffMinute: 30,
        },
        {
            id: 'Sore',
            label: 'Sesi Sore (13.00 – 19.00 WIB)',
            cutoffHour: 18,
            cutoffMinute: 30,
        },
    ],
    deliveryRules: {
        maxRadiusKm: 5.0,          // Radius maksimal layanan kurir (km)
        freePickupMinKg: 3.0,      // Minimal berat gratis antar-jemput (kg)
        belowMinPickupFee: 5000,   // Ongkos antar-jemput jika pesanan < 3 kg (Rp)
        weightRoundingStep: 0.1,   // 0.1 = sesuai timbangan desimal; ubah ke 0.5 jika dibulatkan per 0.5 kg
    },
    presetLocations: [
        {
            id: 'pedalangan',
            label: 'Area Pedalangan / Jl. Durian Raya',
            streetHint: 'Jl. Durian Raya, Pedalangan, Banyumanik, Semarang',
            lat: -7.0563,
            lng: 110.4317,
        },
        {
            id: 'tembalang_undip',
            label: 'Area Kampus UNDIP Tembalang',
            streetHint: 'Jl. Prof. Soedarto, Tembalang, Semarang',
            lat: -7.0521,
            lng: 110.4398,
        },
        {
            id: 'banyumanik_setiabudi',
            label: 'Area Jl. Setiabudi / Banyumanik',
            streetHint: 'Jl. Setiabudi, Banyumanik, Semarang',
            lat: -7.0645,
            lng: 110.4132,
        },
        {
            id: 'banjarsari',
            label: 'Area Banjarsari / Sirojudin Tembalang',
            streetHint: 'Jl. Banjarsari, Tembalang, Semarang',
            lat: -7.0548,
            lng: 110.4335,
        },
    ],
};

export const MAP_PROVIDER_CONFIG = {
    // Pilihan: 'osm' (gratis, tanpa API key) atau 'google' (wajib isi VITE_GOOGLE_MAPS_API_KEY)
    provider: import.meta.env?.VITE_MAP_PROVIDER || 'osm',
    googleMapsApiKey: import.meta.env?.VITE_GOOGLE_MAPS_API_KEY || '',
    osmTileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    osmAttribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    nominatimBaseUrl:
        import.meta.env?.VITE_NOMINATIM_URL || 'https://nominatim.openstreetmap.org',
    osrmBaseUrl:
        import.meta.env?.VITE_OSRM_URL || 'https://router.project-osrm.org',
};
