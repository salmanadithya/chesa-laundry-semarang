import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    Shirt,
    MapPin,
    Truck,
    Scale,
    QrCode,
    CheckCircle2,
    Clock,
    Bell,
    User,
    ShieldCheck,
    Navigation,
    Sparkles,
    AlertCircle,
    Package,
    ArrowRight,
    Phone,
    Check,
    ChevronRight,
    Award,
    ExternalLink,
    RotateCcw,
    Copy,
    Lock,
    Crosshair,
    FileText,
    Printer,
    Share2,
    LogOut,
    Search,
    Loader2,
    Navigation2,
    ShoppingCart,
    Plus,
    Trash2,
    CalendarClock,
    Wifi,
    MessageCircle,
    Send,
    TrendingUp,
    TrendingDown,
    Wallet,
    Users,
    Database,
    LogIn,
    UserPlus,
    KeyRound,
    Info,
    Camera,
    Image as ImageIcon,
    Download,
    Banknote,
    Receipt
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend
} from 'recharts';
import { createClient } from '@supabase/supabase-js';

// ==========================================
// INISIALISASI CLOUD DATABASE (SUPABASE)
// ==========================================
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase =
    supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

// ==========================================
// KONSTANTA MASTER DATA, OUTLET & HELPER
// ==========================================
const STORAGE_KEY = 'chesa_laundry_sim_orders_v5';
const MY_ORDERS_KEY = 'chesa_laundry_my_order_ids_v2';
const CUSTOMER_ACCOUNT_KEY = 'chesa_laundry_customer_account_v2';
const ADMIN_AUTH_KEY = 'chesa_laundry_admin_auth_v3';
const DEFAULT_ADMIN_PIN = '30112026';

const OUTLET_INFO = {
    name: 'Chesa Laundry',
    landmark: 'Outlet Pusat Pedalangan, Banyumanik',
    shortAddress: 'Jl. Durian Raya No. 15A, Pedalangan, Banyumanik',
    address:
        'Jl. Durian Raya No. 15A, Pedalangan, Kec. Banyumanik, Kota Semarang, Jawa Tengah 50268',
    plusCode: 'WCMH+MR9, Pedalangan, Banyumanik, Semarang',
    operatingHours: 'Senin - Minggu • 07.00 - 20.00 WIB',
    phoneDisplay: '0812-1960-8267',
    phoneRaw: '081219608267',
    whatsappNumber: '6281219608267',
    lat: -7.068338,
    lng: 110.429588,
    googleMapsUrl: 'https://maps.app.goo.gl/yVFWmAhY4v74tYrDA'
};

const CHESA_QRIS_BASE_WITHOUT_CRC =
    '00020101021126610014COM.GO-JEK.WWW01189360091432862749240210G2862749240303UMI51440014ID.CO.QRIS.WWW0215ID10232862749240303UMI5204721653033605802ID5919CHESA LAUNDRY - SMRG6008SEMARANG61055026862070703A01';

function computeQrisCrc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
        crc ^= str.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
            if ((crc & 0x8000) !== 0) {
                crc = ((crc << 1) ^ 0x1021) & 0xffff;
            } else {
                crc = (crc << 1) & 0xffff;
            }
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

function buildDynamicQrisPayload(amount = 0) {
    const numericAmount = Math.round(Number(amount) || 0);
    if (numericAmount <= 0) {
        const raw = `${CHESA_QRIS_BASE_WITHOUT_CRC}6304`;
        return `${raw}${computeQrisCrc16(raw)}`;
    }
    const baseDynamic = CHESA_QRIS_BASE_WITHOUT_CRC.replace('010211', '010212');
    const amtStr = String(numericAmount);
    const tag54 = `54${String(amtStr.length).padStart(2, '0')}${amtStr}`;
    const idx58 = baseDynamic.indexOf('5802ID');
    const withAmount =
        idx58 !== -1
            ? `${baseDynamic.slice(0, idx58)}${tag54}${baseDynamic.slice(idx58)}`
            : `${baseDynamic}${tag54}`;
    const raw = `${withAmount}6304`;
    return `${raw}${computeQrisCrc16(raw)}`;
}

const CHESA_QRIS_PAYLOAD = buildDynamicQrisPayload(0);

async function sha256Hex(plainText) {
    const text = String(plainText || '');
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
        const data = new TextEncoder().encode(text);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hashBuffer))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
    }
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
}

function generateSafeId(prefix) {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    }
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;
}

function compressImageDataUrl(file, maxWidth = 800, quality = 0.65) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const scale = img.width > maxWidth ? maxWidth / img.width : 1;
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(ev.target?.result || '');
                    return;
                }
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => resolve('');
            img.src = ev.target?.result || '';
        };
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
    });
}

const EXPENSE_CATEGORIES = [
    'Deterjen & Parfum',
    'Gas LPG & Listrik',
    'Plastik & Packaging',
    'BBM & Operasional Kurir',
    'Perawatan Mesin & Lainnya'
];

const QUICK_PRESET_LOCATIONS = [
    {
        id: 'preset-durian',
        label: 'Jl. Durian Raya (Pedalangan)',
        defaultAddress: 'Jl. Durian Raya No. 42, Pedalangan, Banyumanik, Semarang',
        lat: -7.0672,
        lng: 110.4285
    },
    {
        id: 'preset-banjarsari',
        label: 'Jl. Banjarsari Raya (Tembalang)',
        defaultAddress: 'Jl. Banjarsari Raya No. 24, Tembalang, Semarang',
        lat: -7.0558,
        lng: 110.4412
    },
    {
        id: 'preset-tirto',
        label: 'Jl. Tirto Agung (Pedalangan)',
        defaultAddress: 'Jl. Tirto Agung No. 45, Pedalangan, Banyumanik, Semarang',
        lat: -7.0552,
        lng: 110.4315
    },
    {
        id: 'preset-jatimulyo',
        label: 'Jl. Jatimulyo (Pedalangan)',
        defaultAddress: 'Jl. Jatimulyo No. 11, Pedalangan, Banyumanik, Semarang',
        lat: -7.0604,
        lng: 110.4282
    }
];

const SERVICE_CATALOG = {
    kiloan: [
        { id: 'kl-lipat', name: 'Cuci Kering Lipat', price: 4000, unit: 'kg', estHours: 48 },
        { id: 'kl-basah', name: 'Cuci Basah', price: 3000, unit: 'kg', estHours: 24 },
        { id: 'kl-setrika', name: 'Cuci Setrika', price: 6000, unit: 'kg', estHours: 48, badge: 'Terlaris' },
        { id: 'kl-setrika-saja', name: 'Setrika Saja', price: 4000, unit: 'kg', estHours: 24 },
        { id: 'kl-kilat', name: 'Cuci Kilat (4 Jam)', price: 10000, unit: 'kg', estHours: 4, badge: 'Express' },
        { id: 'kl-1hari', name: 'Cuci 1 Hari Selesai', price: 8000, unit: 'kg', estHours: 24 }
    ],
    satuan: [
        { id: 'st-sprei', name: 'Sprei', price: 10000, unit: 'pcs', estHours: 48, badge: 'Baru' },
        { id: 'st-bedcover', name: 'Bed Cover', price: 15000, unit: 'pcs', estHours: 72 },
        { id: 'st-selimut', name: 'Selimut', price: 8000, unit: 'set', estHours: 48 },
        { id: 'st-sepatu', name: 'Sepatu', price: 20000, unit: 'pasang', estHours: 72 },
        { id: 'st-karpet', name: 'Karpet', price: 15000, unit: 'pcs', estHours: 72 },
        { id: 'st-boneka', name: 'Boneka', price: 10000, unit: 'pcs', estHours: 48 }
    ]
};

const PICKUP_SLOTS = [
    {
        id: 'pagi',
        label: 'Sesi Pagi (07.00 - 09.00 WIB)',
        shortLabel: 'Pagi • 07.00 - 09.00 WIB',
        desc: 'Cocok sebelum berangkat kuliah/kerja'
    },
    {
        id: 'sore',
        label: 'Sesi Sore (17.00 - 19.00 WIB)',
        shortLabel: 'Sore • 17.00 - 19.00 WIB',
        desc: 'Cocok sepulang aktivitas sore/malam'
    }
];

const PRODUCTION_STAGES = [
    { key: 'Cuci', label: 'Pencucian' },
    { key: 'Keringkan', label: 'Pengeringan Mesin' },
    { key: 'Jemur', label: 'Penjemuran' },
    { key: 'Gosok', label: 'Setrika / Gosok' },
    { key: 'Packing', label: 'Packing Rapi' }
];

function getTodayDateISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

const INITIAL_CUSTOMERS = [];
const INITIAL_ORDERS = [];
const INITIAL_MANUAL_INCOMES = [];
const INITIAL_EXPENSES = [];
const INITIAL_CHATS = {};

function getOrderItemsNormalized(order) {
    if (Array.isArray(order.items) && order.items.length > 0) {
        return order.items;
    }
    return [
        {
            itemId: `${order.id}-legacy`,
            serviceId: order.serviceId || 'kl-setrika',
            weightOrQty: order.weightOrQty || 0,
            subtotal: order.totalPrice || 0
        }
    ];
}

function getServiceById(id) {
    const allServices = [...SERVICE_CATALOG.kiloan, ...SERVICE_CATALOG.satuan];
    return allServices.find((s) => s.id === id) || SERVICE_CATALOG.kiloan[2];
}

function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount || 0);
}

function calcHaversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return +(R * c * 1.25).toFixed(1);
}

function optimizePickupRoute(pickupOrders) {
    if (!pickupOrders || pickupOrders.length === 0) return [];
    const remaining = [...pickupOrders];
    const ordered = [];
    let currLat = OUTLET_INFO.lat;
    let currLng = OUTLET_INFO.lng;

    while (remaining.length > 0) {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < remaining.length; i++) {
            const d = calcHaversineKm(currLat, currLng, remaining[i].lat, remaining[i].lng);
            if (d < bestDist) {
                bestDist = d;
                bestIdx = i;
            }
        }
        const chosen = remaining.splice(bestIdx, 1)[0];
        const legKm = Math.max(0.3, bestDist);
        const legEta = Math.max(2, Math.round(legKm * 3.5));
        ordered.push({ ...chosen, legKm, legEta });
        currLat = chosen.lat;
        currLng = chosen.lng;
    }
    return ordered;
}

async function fetchRoadRouteGeometry(waypoints) {
    if (!waypoints || waypoints.length < 2) return null;
    try {
        const coordStr = waypoints.map((w) => `${w.lng},${w.lat}`).join(';');
        const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        const data = await res.json();
        if (data && data.code === 'Ok' && data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
            const distanceKm = Math.max(0.2, +(route.distance / 1000).toFixed(1));
            const durationMin = Math.max(2, Math.round(route.duration / 60));
            return { coordinates, distanceKm, durationMin };
        }
    } catch (err) {
        return null;
    }
    return null;
}

function getStatusBadgeConfig(status) {
    switch (status) {
        case 'MENUNGGU_JEMPUT':
            return {
                label: 'Menunggu Jemput',
                color: 'bg-amber-50 text-amber-800 border-amber-200',
                dot: 'bg-amber-500'
            };
        case 'DIJEMPUT':
            return {
                label: 'Kurir Menuju Lokasi',
                color: 'bg-sky-50 text-sky-800 border-sky-200',
                dot: 'bg-sky-500 animate-ping'
            };
        case 'SIAP_TIMBANG':
            return {
                label: 'Sedang Ditimbang',
                color: 'bg-indigo-50 text-indigo-800 border-indigo-200',
                dot: 'bg-indigo-500'
            };
        case 'MENUNGGU_BAYAR':
            return {
                label: 'Tagihan Siap (QRIS / COD)',
                color: 'bg-rose-50 text-rose-800 border-rose-200',
                dot: 'bg-rose-500 animate-pulse'
            };
        case 'MENUNGGU_VERIFIKASI_BAYAR':
            return {
                label: 'Verifikasi Bukti Transfer',
                color: 'bg-amber-50 text-amber-900 border-amber-300',
                dot: 'bg-amber-500 animate-pulse'
            };
        case 'DIPROSES':
            return {
                label: 'Sedang Dicuci',
                color: 'bg-sky-50 text-sky-800 border-sky-200',
                dot: 'bg-sky-600'
            };
        case 'SELESAI_DIANTAR':
            return {
                label: 'Selesai & Diantar',
                color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                dot: 'bg-emerald-500'
            };
        case 'SELESAI':
            return {
                label: 'Selesai',
                color: 'bg-slate-100 text-slate-700 border-slate-200',
                dot: 'bg-slate-500'
            };
        default:
            return {
                label: status,
                color: 'bg-slate-100 text-slate-700 border-slate-200',
                dot: 'bg-slate-400'
            };
    }
}

// ==========================================
// KOMPONEN LOGO RESMI CHESA LAUNDRY (SVG PRESISI)
// ==========================================
function ChesaLaundryLogo({ className = 'w-10 h-10' }) {
    return (
        <svg
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            aria-label="Logo Chesa Laundry"
        >
            <rect x="2" y="2" width="116" height="116" rx="28" fill="#FFFFFF" />
            <rect x="2" y="2" width="116" height="116" rx="28" stroke="#E2E8F0" strokeWidth="2.5" />
            <path
                d="M91.5 34.5C84.2 24.4 72.3 18 59 18C35.8 18 17 36.8 17 60C17 83.2 35.8 102 59 102C72.4 102 84.4 95.5 91.7 85.2C93.8 82.2 93.1 78.1 90.1 76.1L82.4 71C79.7 69.2 76.1 69.9 74.1 72.5C70.6 77.1 65.1 80 59 80C48 80 39 71 39 60C39 49 48 40 59 40C65.2 40 70.7 42.9 74.2 47.6C76.2 50.2 79.8 50.9 82.5 49.1L90.2 43.9C93.2 41.8 93.8 37.6 91.5 34.5Z"
                fill="#0056C1"
            />
            <rect x="38" y="24.5" width="17" height="5.5" rx="2.75" fill="#FFFFFF" />
            <circle cx="71.5" cy="27.25" r="3" fill="#FFFFFF" />
            <circle cx="80.5" cy="27.25" r="3" fill="#FFFFFF" />
            <circle cx="59" cy="60" r="22.5" fill="#FFFFFF" stroke="#0056C1" strokeWidth="3.5" />
            <g>
                <clipPath id="chesaDrumClip">
                    <circle cx="59" cy="60" r="19" />
                </clipPath>
                <g clipPath="url(#chesaDrumClip)">
                    <path
                        d="M37 62C43 57 51 57.5 58 61.5C65 65.5 73 65 81 59.5V82H37V62Z"
                        fill="#00B4FF"
                    />
                    <path
                        d="M43 68.5C47 64.5 53 63.5 58.5 65"
                        stroke="#FFFFFF"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                    />
                    <circle cx="67.5" cy="48.5" r="3.1" fill="#00B4FF" />
                    <circle cx="60.5" cy="53" r="3.6" fill="#00B4FF" />
                    <circle cx="70.5" cy="56.5" r="2.5" fill="#00B4FF" />
                </g>
            </g>
        </svg>
    );
}

// ==========================================
// LOADER LEAFLET & FALLBACK PETA LOKAL
// ==========================================
function useLeafletLoader() {
    const [status, setStatus] = useState(() => (window.L ? 'ready' : 'loading'));

    useEffect(() => {
        if (window.L) {
            setStatus('ready');
            return;
        }

        let isMounted = true;

        if (!document.getElementById('leaflet-css-cdn')) {
            const link = document.createElement('link');
            link.id = 'leaflet-css-cdn';
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            document.head.appendChild(link);
        }

        const existingScript = document.getElementById('leaflet-js-cdn');
        if (existingScript) {
            const checkTimer = setInterval(() => {
                if (window.L && isMounted) {
                    clearInterval(checkTimer);
                    setStatus('ready');
                }
            }, 200);
            return () => {
                isMounted = false;
                clearInterval(checkTimer);
            };
        }

        const script = document.createElement('script');
        script.id = 'leaflet-js-cdn';
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.async = true;
        script.onload = () => {
            if (isMounted) setStatus('ready');
        };
        script.onerror = () => {
            if (isMounted) setStatus('fallback');
        };
        document.body.appendChild(script);

        const fallbackTimer = setTimeout(() => {
            if (!window.L && isMounted) setStatus('fallback');
        }, 6000);

        return () => {
            isMounted = false;
            clearTimeout(fallbackTimer);
        };
    }, []);

    return status;
}

function FallbackLocalMap({ selectedLat, selectedLng, onSelectCoords }) {
    const mapBounds = {
        minLat: -7.0715,
        maxLat: -7.0485,
        minLng: 110.4180,
        maxLng: 110.4460
    };

    const toPercent = (lat, lng) => {
        const x = ((lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng)) * 100;
        const y = ((mapBounds.maxLat - lat) / (mapBounds.maxLat - mapBounds.minLat)) * 100;
        return {
            x: Math.min(94, Math.max(6, x)),
            y: Math.min(92, Math.max(8, y))
        };
    };

    const handleBoardClick = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = (e.clientX - rect.left) / rect.width;
        const clickY = (e.clientY - rect.top) / rect.height;
        const lat = +(mapBounds.maxLat - clickY * (mapBounds.maxLat - mapBounds.minLat)).toFixed(6);
        const lng = +(mapBounds.minLng + clickX * (mapBounds.maxLng - mapBounds.minLng)).toFixed(6);
        onSelectCoords(lat, lng);
    };

    const outletPos = toPercent(OUTLET_INFO.lat, OUTLET_INFO.lng);
    const custPos = toPercent(selectedLat, selectedLng);

    return (
        <div className="rounded-xl overflow-hidden border-2 border-sky-200 bg-slate-100">
            <div
                onClick={handleBoardClick}
                className="relative w-full h-64 bg-gradient-to-br from-sky-50 via-slate-100 to-emerald-50 cursor-crosshair select-none overflow-hidden"
            >
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    <line
                        x1={`${outletPos.x}%`}
                        y1={`${outletPos.y}%`}
                        x2={`${custPos.x}%`}
                        y2={`${custPos.y}%`}
                        stroke="#0284c7"
                        strokeWidth="3"
                        strokeDasharray="6 6"
                    />
                </svg>

                <div
                    style={{ left: `${outletPos.x}%`, top: `${outletPos.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 bg-slate-900 text-amber-300 border border-amber-300 px-2 py-1 rounded-lg text-[10px] font-extrabold shadow-md whitespace-nowrap"
                >
                    🧺 Chesa Laundry (Jl. Durian Raya 15A)
                </div>

                <div
                    style={{ left: `${custPos.x}%`, top: `${custPos.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
                >
                    <span className="bg-rose-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow">
                        📍 Titik Anda
                    </span>
                    <div className="w-2.5 h-2.5 bg-rose-600 rotate-45 -mt-1" />
                </div>
            </div>
            <div className="bg-slate-800 text-white text-[11px] px-3 py-1.5 flex items-center justify-between">
                <span>Klik area peta skema di atas untuk memindahkan pin</span>
                <span className="font-mono text-amber-300">
                    {selectedLat.toFixed(5)}, {selectedLng.toFixed(5)}
                </span>
            </div>
        </div>
    );
}

// ==========================================
// KOMPONEN PETA INTERAKTIF PELANGGAN
// ==========================================
function CustomerInteractiveMap({
    selectedLat,
    selectedLng,
    onSelectCoords,
    onReverseGeocodeResult,
    onRoadMetricsChange,
    onGpsClick,
    gpsLoading
}) {
    const leafletStatus = useLeafletLoader();
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const tileLayerRef = useRef(null);
    const routeLayerRef = useRef(null);
    const isProgrammaticMoveRef = useRef(false);
    const reverseTimeoutRef = useRef(null);
    const [isDraggingMap, setIsDraggingMap] = useState(false);
    const [mapStyle, setMapStyle] = useState('roadmap');
    const [detectedPlaceName, setDetectedPlaceName] = useState('Jl. Banjarsari Raya, Tembalang');

    const onSelectCoordsRef = useRef(onSelectCoords);
    const onReverseGeocodeRef = useRef(onReverseGeocodeResult);
    const onRoadMetricsRef = useRef(onRoadMetricsChange);

    useEffect(() => {
        onSelectCoordsRef.current = onSelectCoords;
        onReverseGeocodeRef.current = onReverseGeocodeResult;
        onRoadMetricsRef.current = onRoadMetricsChange;
    }, [onSelectCoords, onReverseGeocodeResult, onRoadMetricsChange]);

    const triggerReverseGeocode = (lat, lng, fromManualDrag = false) => {
        if (reverseTimeoutRef.current) clearTimeout(reverseTimeoutRef.current);
        reverseTimeoutRef.current = setTimeout(async () => {
            try {
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
                    { headers: { 'Accept-Language': 'id' } }
                );
                const data = await res.json();
                if (data && data.display_name) {
                    const parts = data.display_name.split(',').map((s) => s.trim());
                    const shortTitle = parts.slice(0, 2).join(', ');
                    const cleanAddress = parts.slice(0, 4).join(', ');
                    setDetectedPlaceName(shortTitle || 'Titik Terpilih di Peta');
                    onReverseGeocodeRef.current?.(cleanAddress, fromManualDrag);
                }
            } catch (err) {
                setDetectedPlaceName(`Koordinat ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
            }
        }, 450);
    };

    const drawRoadRouteToOutlet = async (destLat, destLng) => {
        if (!mapInstanceRef.current || !routeLayerRef.current || !window.L) return;
        const L = window.L;
        routeLayerRef.current.clearLayers();

        const roadData = await fetchRoadRouteGeometry([
            { lat: OUTLET_INFO.lat, lng: OUTLET_INFO.lng },
            { lat: destLat, lng: destLng }
        ]);

        if (roadData && roadData.coordinates.length > 0) {
            L.polyline(roadData.coordinates, {
                color: '#174ea6',
                weight: 7,
                opacity: 0.45,
                lineJoin: 'round'
            }).addTo(routeLayerRef.current);

            L.polyline(roadData.coordinates, {
                color: '#1a73e8',
                weight: 4.5,
                opacity: 0.95,
                lineJoin: 'round'
            }).addTo(routeLayerRef.current);

            onRoadMetricsRef.current?.({
                distanceKm: roadData.distanceKm,
                durationMin: roadData.durationMin
            });
        } else {
            L.polyline(
                [
                    [OUTLET_INFO.lat, OUTLET_INFO.lng],
                    [destLat, destLng]
                ],
                { color: '#1a73e8', weight: 4, dashArray: '6, 6' }
            ).addTo(routeLayerRef.current);
            const fallbackKm = calcHaversineKm(OUTLET_INFO.lat, OUTLET_INFO.lng, destLat, destLng);
            onRoadMetricsRef.current?.({
                distanceKm: fallbackKm,
                durationMin: Math.max(3, Math.round(fallbackKm * 3.5))
            });
        }
    };

    useEffect(() => {
        if (leafletStatus !== 'ready' || !mapContainerRef.current || mapInstanceRef.current) return;

        const L = window.L;
        const map = L.map(mapContainerRef.current, {
            center: [selectedLat, selectedLng],
            zoom: 17,
            zoomControl: false,
            attributionControl: false
        });

        const googleLayer = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
        }).addTo(map);
        tileLayerRef.current = googleLayer;

        routeLayerRef.current = L.layerGroup().addTo(map);

        const outletIcon = L.divIcon({
            className: 'custom-outlet-pin',
            html: `<div style="background:#0f172a;color:#fcd34d;border:2px solid #fcd34d;padding:4px 9px;border-radius:12px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.35);">
        🧺 Chesa Laundry (Jl. Durian Raya 15A)
      </div>`,
            iconSize: [215, 28],
            iconAnchor: [107, 14]
        });

        L.marker([OUTLET_INFO.lat, OUTLET_INFO.lng], { icon: outletIcon })
            .addTo(map)
            .bindPopup(
                `<b>${OUTLET_INFO.name}</b><br/>${OUTLET_INFO.landmark}<br/><small>${OUTLET_INFO.address}</small>`
            );

        map.on('movestart', () => {
            if (!isProgrammaticMoveRef.current) {
                setIsDraggingMap(true);
            }
        });

        map.on('moveend', () => {
            setIsDraggingMap(false);
            if (isProgrammaticMoveRef.current) {
                isProgrammaticMoveRef.current = false;
                return;
            }
            const center = map.getCenter();
            const newLat = +center.lat.toFixed(6);
            const newLng = +center.lng.toFixed(6);
            onSelectCoordsRef.current?.(newLat, newLng);
            triggerReverseGeocode(newLat, newLng, true);
            drawRoadRouteToOutlet(newLat, newLng);
        });

        mapInstanceRef.current = map;
        drawRoadRouteToOutlet(selectedLat, selectedLng);

        const fixTileSize = () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.invalidateSize({ animate: false });
            }
        };

        const t1 = setTimeout(fixTileSize, 150);
        const t2 = setTimeout(fixTileSize, 600);

        let resizeObserver = null;
        if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
            resizeObserver = new ResizeObserver(() => fixTileSize());
            resizeObserver.observe(mapContainerRef.current);
        }

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            if (reverseTimeoutRef.current) clearTimeout(reverseTimeoutRef.current);
            if (resizeObserver) resizeObserver.disconnect();
            map.remove();
            mapInstanceRef.current = null;
            tileLayerRef.current = null;
            routeLayerRef.current = null;
        };
    }, [leafletStatus]);

    useEffect(() => {
        if (!tileLayerRef.current) return;
        const lyrsCode = mapStyle === 'hybrid' ? 'y' : 'm';
        tileLayerRef.current.setUrl(`https://mt1.google.com/vt/lyrs=${lyrsCode}&x={x}&y={y}&z={z}`);
    }, [mapStyle]);

    useEffect(() => {
        if (mapInstanceRef.current) {
            const currentCenter = mapInstanceRef.current.getCenter();
            const distDiff = Math.hypot(currentCenter.lat - selectedLat, currentCenter.lng - selectedLng);
            if (distDiff > 0.0001) {
                isProgrammaticMoveRef.current = true;
                mapInstanceRef.current.invalidateSize({ animate: false });
                mapInstanceRef.current.flyTo([selectedLat, selectedLng], 17, { duration: 0.65 });
                triggerReverseGeocode(selectedLat, selectedLng, false);
                drawRoadRouteToOutlet(selectedLat, selectedLng);
            }
        }
    }, [selectedLat, selectedLng]);

    if (leafletStatus === 'fallback') {
        return (
            <FallbackLocalMap
                selectedLat={selectedLat}
                selectedLng={selectedLng}
                onSelectCoords={onSelectCoords}
            />
        );
    }

    if (leafletStatus === 'loading') {
        return (
            <div className="w-full h-80 rounded-2xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-sky-600" />
                <span>Memuat Tampilan Google Maps...</span>
            </div>
        );
    }

    return (
        <div className="relative rounded-2xl overflow-hidden border-2 border-slate-300 shadow-md select-none">
            <div
                ref={mapContainerRef}
                style={{ touchAction: 'none' }}
                className="w-full h-80 sm:h-96 z-10 cursor-grab active:cursor-grabbing"
            />

            <div className="absolute top-3 left-3 z-20 flex bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden text-[11px] font-extrabold">
                <button
                    type="button"
                    onClick={() => setMapStyle('roadmap')}
                    className={`px-3 py-1.5 transition-colors ${mapStyle === 'roadmap' ? 'bg-sky-600 text-white' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                >
                    Peta
                </button>
                <button
                    type="button"
                    onClick={() => setMapStyle('hybrid')}
                    className={`px-3 py-1.5 border-l border-slate-200 transition-colors ${mapStyle === 'hybrid' ? 'bg-sky-600 text-white' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                >
                    Satelit
                </button>
            </div>

            <div className="absolute bottom-3 right-3 z-20 flex flex-col gap-2">
                {onGpsClick && (
                    <button
                        type="button"
                        onClick={onGpsClick}
                        disabled={gpsLoading}
                        title="Pusatkan ke Lokasi GPS Saya"
                        className="w-10 h-10 rounded-full bg-white hover:bg-slate-50 text-sky-600 shadow-lg border border-slate-200 flex items-center justify-center transition-transform active:scale-95"
                    >
                        <Crosshair className={`w-5 h-5 ${gpsLoading ? 'animate-spin' : ''}`} />
                    </button>
                )}

                <div className="flex flex-col bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => mapInstanceRef.current?.zoomIn()}
                        title="Perbesar Peta"
                        className="w-10 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 font-extrabold text-lg border-b border-slate-200"
                    >
                        +
                    </button>
                    <button
                        type="button"
                        onClick={() => mapInstanceRef.current?.zoomOut()}
                        title="Perkecil Peta"
                        className="w-10 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-100 font-extrabold text-lg"
                    >
                        −
                    </button>
                </div>
            </div>

            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <div className="relative flex flex-col items-center -mt-10">
                    <div
                        className={`mb-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold shadow-lg border transition-all max-w-[240px] truncate ${isDraggingMap
                                ? 'bg-slate-900/95 text-amber-300 border-amber-400 scale-95'
                                : 'bg-white text-slate-900 border-slate-200'
                            }`}
                    >
                        {isDraggingMap ? 'Lepas untuk mengunci titik...' : `📍 ${detectedPlaceName}`}
                    </div>

                    <div
                        className={`transition-transform duration-150 ${isDraggingMap ? '-translate-y-3 scale-110' : 'translate-y-0'
                            }`}
                    >
                        <div className="w-9 h-9 rounded-full bg-rose-600 border-[3px] border-white shadow-xl flex items-center justify-center text-white">
                            <MapPin className="w-5 h-5 fill-white text-rose-600" />
                        </div>
                        <div className="w-1 h-2.5 bg-rose-700 mx-auto -mt-0.5 rounded-b-full" />
                    </div>

                    <div
                        className={`rounded-full bg-slate-900/50 transition-all duration-150 ${isDraggingMap ? 'w-3 h-1.5 opacity-40 mt-1' : 'w-2 h-1 opacity-85 -mt-0.5'
                            }`}
                    />
                </div>
            </div>

            <div className="bg-slate-900 text-white text-[11px] px-3.5 py-2 flex flex-wrap items-center justify-between gap-1.5 z-20 relative">
                <span>Tahan & geser peta di atas hingga pin merah tepat di depan rumah/kos</span>
                <a
                    href={`https://www.google.com/maps/search/?api=1&query=${selectedLat},${selectedLng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-300 hover:underline font-bold flex items-center gap-1"
                >
                    <span>Buka App Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                </a>
            </div>
        </div>
    );
}

// ==========================================
// KOMPONEN PETA RUTE ADMIN
// ==========================================
function AdminRouteInteractiveMap({ optimizedRoute, deliveryOrders }) {
    const leafletStatus = useLeafletLoader();
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const layerGroupRef = useRef(null);

    useEffect(() => {
        if (leafletStatus !== 'ready' || !mapContainerRef.current || mapInstanceRef.current) return;

        const L = window.L;
        const map = L.map(mapContainerRef.current, {
            center: [OUTLET_INFO.lat, OUTLET_INFO.lng],
            zoom: 15,
            zoomControl: true
        });

        L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
            attribution: '&copy; Google Maps',
            maxZoom: 20,
            subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
        }).addTo(map);

        layerGroupRef.current = L.layerGroup().addTo(map);
        mapInstanceRef.current = map;

        const fixTileSize = () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.invalidateSize({ animate: false });
            }
        };
        const t1 = setTimeout(fixTileSize, 150);
        const t2 = setTimeout(fixTileSize, 600);

        let resizeObserver = null;
        if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
            resizeObserver = new ResizeObserver(() => fixTileSize());
            resizeObserver.observe(mapContainerRef.current);
        }

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            if (resizeObserver) resizeObserver.disconnect();
            map.remove();
            mapInstanceRef.current = null;
            layerGroupRef.current = null;
        };
    }, [leafletStatus]);

    useEffect(() => {
        if (leafletStatus !== 'ready' || !mapInstanceRef.current || !layerGroupRef.current) return;

        let isCancelled = false;
        const L = window.L;
        const group = layerGroupRef.current;
        group.clearLayers();
        mapInstanceRef.current.invalidateSize({ animate: false });

        const boundsPoints = [[OUTLET_INFO.lat, OUTLET_INFO.lng]];

        const depotIcon = L.divIcon({
            className: 'admin-depot-marker',
            html: `<div style="background:#0f172a;color:#fcd34d;border:2px solid #fcd34d;padding:5px 9px;border-radius:12px;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.35);">
        🧺 DEPOT: Chesa Laundry (Jl. Durian Raya 15A)
      </div>`,
            iconSize: [230, 30],
            iconAnchor: [115, 15]
        });

        L.marker([OUTLET_INFO.lat, OUTLET_INFO.lng], { icon: depotIcon })
            .addTo(group)
            .bindPopup(
                `<b>${OUTLET_INFO.name}</b><br/>${OUTLET_INFO.landmark}<br/><small>${OUTLET_INFO.address}</small>`
            );

        if (optimizedRoute.length > 0) {
            const outboundWaypoints = [{ lat: OUTLET_INFO.lat, lng: OUTLET_INFO.lng }];

            optimizedRoute.forEach((ord, idx) => {
                outboundWaypoints.push({ lat: ord.lat, lng: ord.lng });
                boundsPoints.push([ord.lat, ord.lng]);

                const stopIcon = L.divIcon({
                    className: 'admin-stop-marker',
                    html: `<div style="background:#e11d48;color:white;border:2px solid white;width:28px;height:28px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;box-shadow:0 3px 10px rgba(0,0,0,0.35);">
            ${idx + 1}
          </div>`,
                    iconSize: [28, 28],
                    iconAnchor: [14, 14]
                });

                L.marker([ord.lat, ord.lng], { icon: stopIcon })
                    .addTo(group)
                    .bindPopup(
                        `<b>Jemput #${idx + 1}: ${ord.customerName}</b><br/>${ord.address}<br/><b>Jarak segmen:</b> +${ord.legKm} km (±${ord.legEta} mnt)`
                    );
            });

            const lastStop = optimizedRoute[optimizedRoute.length - 1];

            (async () => {
                const outboundRoad = await fetchRoadRouteGeometry(outboundWaypoints);
                const returnRoad = await fetchRoadRouteGeometry([
                    { lat: lastStop.lat, lng: lastStop.lng },
                    { lat: OUTLET_INFO.lat, lng: OUTLET_INFO.lng }
                ]);

                if (isCancelled || !layerGroupRef.current) return;

                L.polyline(
                    outboundRoad?.coordinates || outboundWaypoints.map((w) => [w.lat, w.lng]),
                    { color: '#0284c7', weight: 5, opacity: 0.9, lineJoin: 'round' }
                ).addTo(group);

                L.polyline(
                    returnRoad?.coordinates || [
                        [lastStop.lat, lastStop.lng],
                        [OUTLET_INFO.lat, OUTLET_INFO.lng]
                    ],
                    { color: '#059669', weight: 4, dashArray: '8, 8', opacity: 0.85 }
                ).addTo(group);
            })();
        }

        deliveryOrders.forEach((ord) => {
            boundsPoints.push([ord.lat, ord.lng]);
            const delivIcon = L.divIcon({
                className: 'admin-deliv-marker',
                html: `<div style="background:#059669;color:white;border:2px solid white;padding:3px 7px;border-radius:9999px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,0.3);">
          🚚 Antar: ${ord.customerName}
        </div>`,
                iconSize: [120, 24],
                iconAnchor: [60, 12]
            });

            L.marker([ord.lat, ord.lng], { icon: delivIcon })
                .addTo(group)
                .bindPopup(`<b>Pengantaran Selesai: ${ord.customerName}</b><br/>${ord.address}`);
        });

        if (boundsPoints.length > 1) {
            mapInstanceRef.current.fitBounds(boundsPoints, { padding: [45, 45], maxZoom: 16 });
        } else {
            mapInstanceRef.current.setView([OUTLET_INFO.lat, OUTLET_INFO.lng], 15);
        }

        return () => {
            isCancelled = true;
        };
    }, [leafletStatus, optimizedRoute, deliveryOrders]);

    if (leafletStatus === 'fallback') {
        return (
            <div className="w-full h-80 lg:h-full min-h-[340px] bg-slate-100 p-4 flex flex-col justify-between">
                <div className="text-xs text-slate-600">
                    <p className="font-bold text-slate-800">Mode Peta Ringan Aktif</p>
                    <p>Gunakan tombol "Navigasi Rute Penjemputan (Google Maps)" di atas untuk membuka navigasi belokan demi belokan secara langsung.</p>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
                    <p className="font-bold text-slate-900">Titik Awal: {OUTLET_INFO.name}</p>
                    <p className="text-slate-500">{OUTLET_INFO.address}</p>
                </div>
            </div>
        );
    }

    if (leafletStatus === 'loading') {
        return (
            <div className="w-full h-80 bg-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                <span>Memuat Peta Rute Operasional Chesa Laundry...</span>
            </div>
        );
    }

    return <div ref={mapContainerRef} className="w-full h-80 lg:h-full min-h-[340px] z-10" />;
}

// ==========================================
// FORMATTER TEKS PESAN CHAT (*TEBAL* & LINK)
// ==========================================
function renderFormattedChatMessage(text) {
    if (!text) return '';
    const str = String(text);
    const tokenRegex = /(https?:\/\/[^\s<]+|\*[^*\n]+\*)/g;
    const parts = str.split(tokenRegex);

    return parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('http://') || part.startsWith('https://')) {
            return (
                <a
                    key={idx}
                    href={part}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-semibold break-all hover:opacity-80"
                >
                    {part}
                </a>
            );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
                <strong key={idx} className="font-extrabold">
                    {part.slice(1, -1)}
                </strong>
            );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
}

// ==========================================
// KOMPONEN MODAL LIVE CHAT IN-APP
// ==========================================
function OrderChatModal({ order, viewerRole, viewerName, messages, onSendMessage, onClose }) {
    const [draft, setDraft] = useState('');
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length]);

    const quickReplies =
        viewerRole === 'admin'
            ? [
                'Halo Kak, kurir Chesa Laundry segera meluncur ke titik lokasi jemput ya.',
                'Cucian sudah sampai di outlet Jl. Durian Raya 15A & sudah ditimbang.',
                'Cucian sudah selesai rapi dan siap kami antar ke lokasi Kakak.'
            ]
            : [
                'Halo Admin, posisi saya sudah sesuai pin merah di peta ya.',
                'Tolong hubungi via telepon/WA saat kurir sudah sampai depan gerbang.',
                'Apakah cucian saya sudah selesai diproses?'
            ];

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!draft.trim()) return;
        onSendMessage(order.id, viewerRole, viewerName, draft);
        setDraft('');
    };

    const targetPhone = viewerRole === 'admin' ? order.phone : OUTLET_INFO.phoneRaw;
    const targetWa =
        viewerRole === 'admin'
            ? (order.phone || '').replace(/[^0-9]/g, '').replace(/^0/, '62')
            : OUTLET_INFO.whatsappNumber;

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
                <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <MessageCircle className="w-4 h-4 text-amber-300 shrink-0" />
                            <h3 className="text-sm font-extrabold truncate">
                                {viewerRole === 'admin'
                                    ? `Chat Pelanggan: ${order.customerName}`
                                    : 'Chat Admin Chesa Laundry'}
                            </h3>
                        </div>
                        <p className="text-[11px] text-slate-300 truncate">
                            Kode Order: <strong className="text-amber-300">{order.id}</strong> • {targetPhone}
                        </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <a
                            href={`tel:${targetPhone}`}
                            className="p-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white"
                            title="Telepon Langsung"
                        >
                            <Phone className="w-4 h-4" />
                        </a>
                        <a
                            href={`https://wa.me/${targetWa}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold"
                            title="Buka WhatsApp"
                        >
                            WA
                        </a>
                        <button
                            onClick={onClose}
                            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50 min-h-[240px]">
                    <div className="flex flex-col items-start">
                        <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                            Admin Chesa Laundry • Sapaan Awal
                        </span>
                        <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-bl-sm text-xs leading-relaxed shadow-sm bg-white text-slate-800 border border-slate-200 space-y-2">
                            {viewerRole === 'admin' ? (
                                <p>
                                    Halo Admin! Silakan sapa <strong>{order.customerName}</strong> (Kode Order:{' '}
                                    <strong>{order.id}</strong>) untuk koordinasi penjemputan atau pengantaran cucian.
                                </p>
                            ) : (
                                <>
                                    <p>
                                        Hai, Kak <strong>{order.customerName}</strong>! 👋 Selamat datang di{' '}
                                        <strong>Chesa Laundry</strong>! 🧺 Ada yang bisa kami bantu hari ini terkait
                                        pesanan <strong>{order.id}</strong>?
                                    </p>
                                    <p>
                                        Butuh respon lebih cepat? Langsung hubungi WhatsApp kami di{' '}
                                        <strong>{OUTLET_INFO.phoneDisplay}</strong>.
                                    </p>
                                    <p className="text-[11px] text-slate-600">
                                        📍 Jl. Durian Raya No. 15A, Pedalangan.
                                        <br />
                                        Yuk, percayakan urusan pakaian bersih dan wangi kepada Chesa Laundry! ✨
                                    </p>
                                    <p className="font-extrabold text-sky-800">
                                        Chesa Laundry, solusi praktis untuk pakaian bersih setiap hari!
                                    </p>
                                </>
                            )}
                        </div>
                    </div>

                    {messages.length === 0 ? (
                        <div className="text-center py-4 space-y-1">
                            <p className="text-[11px] text-slate-400">
                                Ketik pesan di kolom bawah atau pilih salah satu sapaan / balasan cepat.
                            </p>
                        </div>
                    ) : (
                        messages.map((msg) => {
                            const isMine = msg.senderRole === viewerRole;
                            return (
                                <div
                                    key={msg.id}
                                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                                >
                                    <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                                        {msg.senderName} • {msg.timeStr}
                                    </span>
                                    <div
                                        className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs whitespace-pre-line break-words leading-relaxed shadow-sm ${isMine
                                                ? 'bg-sky-600 text-white rounded-br-sm'
                                                : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                                            }`}
                                    >
                                        {renderFormattedChatMessage(msg.text)}
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={bottomRef} />
                </div>

                <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
                    {quickReplies.map((qr, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => onSendMessage(order.id, viewerRole, viewerName, qr)}
                            className="px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-bold whitespace-nowrap shrink-0"
                        >
                            {qr}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-slate-200 flex gap-2">
                    <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Tulis pesan koordinasi..."
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center gap-1"
                    >
                        <Send className="w-3.5 h-3.5" />
                        <span>Kirim</span>
                    </button>
                </form>
            </div>
        </div>
    );
}

// ==========================================
// WIDGET LIVE CHAT WEBSITE MENGAMBANG (PELANGGAN)
// ==========================================
function FloatingWebsiteChatWidget({
    customerAccount,
    guestThreadId,
    messages,
    onSendMessage
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [guestName, setGuestName] = useState('');
    const [draft, setDraft] = useState('');
    const bottomRef = useRef(null);

    const threadId = customerAccount?.normalizedPhone
        ? `CS-${customerAccount.normalizedPhone}`
        : guestThreadId;
    const senderDisplayName =
        customerAccount?.customerName || guestName.trim() || 'Pengunjung Website';

    useEffect(() => {
        if (isOpen) {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [isOpen, messages.length]);

    const handleSend = (e) => {
        e.preventDefault();
        if (!draft.trim()) return;
        onSendMessage(threadId, 'customer', senderDisplayName, draft);
        setDraft('');
    };

    const quickQuestions = [
        'Daftar Harga Kiloan & Satuan',
        'Syarat Gratis Jemput 3 Kg',
        'Cek Status Pesanan Saya',
        'Lokasi Outlet & Jam Buka',
        'Hubungi Admin Manusia'
    ];

    return (
        <div className="fixed bottom-16 lg:bottom-6 right-4 z-40">
            {isOpen ? (
                <div className="w-[330px] sm:w-[360px] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[78vh]">
                    <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 flex items-center justify-center shrink-0">
                                <MessageCircle className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <h4 className="text-xs font-extrabold text-amber-300 truncate">
                                    Live Chat Chesa Laundry
                                </h4>
                                <p className="text-[10px] text-slate-300 truncate">
                                    Admin Online • Telp/WA: {OUTLET_INFO.phoneDisplay}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <a
                                href={`tel:${OUTLET_INFO.phoneRaw}`}
                                className="p-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white"
                                title={`Telepon ${OUTLET_INFO.phoneDisplay}`}
                            >
                                <Phone className="w-3.5 h-3.5" />
                            </a>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center"
                            >
                                ✕
                            </button>
                        </div>
                    </div>

                    {!customerAccount && (
                        <div className="px-3 py-2 bg-amber-50 border-b border-amber-200">
                            <input
                                type="text"
                                placeholder="Nama Anda (opsional sebelum chat)..."
                                value={guestName}
                                onChange={(e) => setGuestName(e.target.value)}
                                className="w-full px-2.5 py-1 rounded-lg border border-amber-300 bg-white text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500"
                            />
                        </div>
                    )}

                    <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-slate-50 min-h-[220px] max-h-[300px]">
                        <div className="flex flex-col items-start">
                            <span className="text-[9px] text-slate-400 mb-0.5 px-1">
                                Admin Chesa Laundry • Sapaan Awal
                            </span>
                            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm p-3 text-[11px] text-slate-700 shadow-sm leading-relaxed space-y-1.5">
                                <p>
                                    Hai{customerAccount?.customerName ? `, Kak ${customerAccount.customerName}` : ''}! 👋 Selamat datang di{' '}
                                    <strong>Chesa Laundry</strong>! 🧺 Ada yang bisa kami bantu hari ini?
                                </p>
                                <p>
                                    Silakan tulis pesan di bawah ini, atau butuh respon lebih cepat? Langsung hubungi WhatsApp kami di{' '}
                                    <strong>{OUTLET_INFO.phoneDisplay}</strong>.
                                </p>
                                <p className="text-[10px] text-slate-600">
                                    📍 Jl. Durian Raya No. 15A, Pedalangan.
                                    <br />
                                    Yuk, percayakan urusan pakaian bersih dan wangi kepada Chesa Laundry! ✨
                                </p>
                                <p className="font-extrabold text-sky-800">
                                    Chesa Laundry, solusi praktis untuk pakaian bersih setiap hari!
                                </p>
                            </div>
                        </div>

                        {messages.map((msg) => {
                            const isMine = msg.senderRole === 'customer';
                            return (
                                <div
                                    key={msg.id}
                                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                                >
                                    <span className="text-[9px] text-slate-400 mb-0.5 px-1">
                                        {msg.senderName} • {msg.timeStr}
                                    </span>
                                    <div
                                        className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs whitespace-pre-line break-words leading-relaxed shadow-sm ${isMine
                                                ? 'bg-sky-600 text-white rounded-br-sm'
                                                : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                                            }`}
                                    >
                                        {renderFormattedChatMessage(msg.text)}
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={bottomRef} />
                    </div>

                    <div className="px-3 py-1.5 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
                        {quickQuestions.map((q, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => onSendMessage(threadId, 'customer', senderDisplayName, q)}
                                className="px-2.5 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-bold whitespace-nowrap shrink-0"
                            >
                                {q}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleSend} className="p-2.5 bg-white border-t border-slate-200 flex gap-1.5">
                        <input
                            type="text"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            placeholder="Tulis pesan ke Admin Chesa..."
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                        <button
                            type="submit"
                            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center gap-1"
                        >
                            <Send className="w-3.5 h-3.5" />
                        </button>
                    </form>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    className="px-4 py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-amber-300 border-2 border-amber-400/60 shadow-xl flex items-center gap-2 text-xs font-extrabold transition-transform hover:scale-105"
                >
                    <MessageCircle className="w-4 h-4 text-amber-300" />
                    <span>Chat Admin Website</span>
                </button>
            )}
        </div>
    );
}

// ==========================================
// HALAMAN PEMBUKA / LANDING & AUTH PELANGGAN
// ==========================================
function CustomerLandingView({
    onLoginAccount,
    onRegisterAccount,
    onContinueAsGuest,
    triggerToast
}) {
    const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
    const [phoneInput, setPhoneInput] = useState('');
    const [nameInput, setNameInput] = useState('');
    const [pinInput, setPinInput] = useState('');
    const [addressInput, setAddressInput] = useState('');
    const [authError, setAuthError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleAuthSubmit = async (e) => {
        e.preventDefault();
        setAuthError('');

        if (!phoneInput.trim()) {
            setAuthError('Nomor WhatsApp wajib diisi.');
            return;
        }

        setIsSubmitting(true);
        try {
            if (authTab === 'login') {
                const res = await onLoginAccount(phoneInput, pinInput);
                if (!res.ok) {
                    setAuthError(res.message);
                    return;
                }
                triggerToast(
                    `Selamat Datang Kembali, ${res.profile.customerName}!`,
                    'Data profil, alamat penjemputan, dan riwayat cucian Anda berhasil dimuat.'
                );
            } else {
                if (!nameInput.trim()) {
                    setAuthError('Nama Lengkap wajib diisi untuk mendaftar akun member baru.');
                    return;
                }
                const res = await onRegisterAccount({
                    phone: phoneInput,
                    customerName: nameInput,
                    pin: pinInput,
                    address: addressInput
                });
                if (!res.ok) {
                    setAuthError(res.message);
                    return;
                }
                triggerToast(
                    `Pendaftaran Berhasil, ${res.profile.customerName}!`,
                    'Akun member Anda sudah tersimpan ke database Chesa Laundry.'
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const orderSteps = [
        {
            step: '01',
            title: 'Pilih Layanan & Titik Jemput',
            desc: 'Tentukan jenis cucian (Kiloan/Satuan), sesi jemput pagi/sore, dan geser pin merah tepat di depan rumah/kos Anda.'
        },
        {
            step: '02',
            title: 'Kurir Jemput & Timbang di Outlet',
            desc: 'Kurir menjemput cucian sesuai rute terdekat dan menimbang akurat di outlet Jl. Durian Raya No. 15A.'
        },
        {
            step: '03',
            title: 'Bayar Praktis via QRIS / COD',
            desc: 'Tagihan otomatis muncul di halaman pesanan Anda. Scan QRIS resmi atau pilih bayar tunai saat diantar.'
        },
        {
            step: '04',
            title: 'Pantau Progres & Antar Sampai Pintu',
            desc: 'Pantau status Cuci → Keringkan → Jemur → Gosok → Packing hingga cucian wangi diantar ke lokasi Anda.'
        }
    ];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between space-y-6 relative overflow-hidden">
                    <div className="space-y-4 relative z-10">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-extrabold">
                            <Award className="w-4 h-4" />
                            <span>Gratis Antar Jemput Minimal 3 Kg • Area Banyumanik & Tembalang</span>
                        </div>

                        <div className="flex items-center gap-3.5">
                            <ChesaLaundryLogo className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-2xl shadow-lg" />
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                                    Selamat Datang di <span className="text-amber-300">CHESA LAUNDRY</span>
                                </h2>
                                <p className="text-xs sm:text-sm text-sky-200 mt-0.5">
                                    {OUTLET_INFO.address} • {OUTLET_INFO.operatingHours}
                                </p>
                            </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                            Solusi laundry kiloan & satuan bersih, wangi, higienis, dan tepat waktu untuk mahasiswa maupun keluarga di sekitar Pedalangan, Tembalang, dan Banyumanik.
                        </p>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                            <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                                <span className="text-[10px] text-sky-200 block">Cuci Kering Lipat</span>
                                <span className="text-sm font-extrabold text-amber-300">Rp 4.000 / kg</span>
                            </div>
                            <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                                <span className="text-[10px] text-sky-200 block">Cuci Setrika (Terlaris)</span>
                                <span className="text-sm font-extrabold text-amber-300">Rp 6.000 / kg</span>
                            </div>
                            <div className="p-3 rounded-2xl bg-white/10 border border-white/15 col-span-2 sm:col-span-1">
                                <span className="text-[10px] text-sky-200 block">Cuci Kilat (4 Jam)</span>
                                <span className="text-sm font-extrabold text-amber-300">Rp 10.000 / kg</span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 relative z-10">
                        <div className="flex flex-wrap items-center gap-2">
                            <a
                                href={`tel:${OUTLET_INFO.phoneRaw}`}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold transition-colors"
                            >
                                <Phone className="w-3.5 h-3.5 text-amber-300" />
                                <span>Telepon ({OUTLET_INFO.phoneDisplay})</span>
                            </a>
                            <a
                                href={`https://wa.me/${OUTLET_INFO.whatsappNumber}?text=${encodeURIComponent(
                                    'Halo Admin Chesa Laundry, saya ingin bertanya tentang layanan jemput cucian.'
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors"
                            >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp Admin</span>
                            </a>
                        </div>

                        <button
                            type="button"
                            onClick={onContinueAsGuest}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-md transition-all"
                        >
                            <span>Langsung Pesan Tanpa Daftar</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-lg p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                        <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
                            <button
                                type="button"
                                onClick={() => {
                                    setAuthTab('login');
                                    setAuthError('');
                                }}
                                className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${authTab === 'login'
                                        ? 'bg-sky-600 text-white shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                <LogIn className="w-3.5 h-3.5" />
                                <span>Masuk Akun</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setAuthTab('register');
                                    setAuthError('');
                                }}
                                className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${authTab === 'register'
                                        ? 'bg-sky-600 text-white shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>Daftar Member Baru</span>
                            </button>
                        </div>

                        <div>
                            <h3 className="text-base font-extrabold text-slate-900">
                                {authTab === 'login'
                                    ? 'Masuk ke Akun Pelanggan'
                                    : 'Daftar Member Chesa Laundry'}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                {authTab === 'login'
                                    ? 'Masukkan nomor WhatsApp yang sudah terdaftar di database untuk memuat alamat & riwayat order Anda.'
                                    : 'Simpan nama, nomor WA, dan alamat Anda sekali saja ke database agar pesanan berikutnya tinggal 1 klik.'}
                            </p>
                        </div>

                        {authError && (
                            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{authError}</span>
                            </div>
                        )}

                        <form onSubmit={handleAuthSubmit} className="space-y-3">
                            {authTab === 'register' && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Nama Lengkap *
                                    </label>
                                    <div className="relative">
                                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                                        <input
                                            type="text"
                                            required
                                            placeholder="Contoh: Nadia Putri"
                                            value={nameInput}
                                            onChange={(e) => setNameInput(e.target.value)}
                                            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                        />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Nomor WhatsApp *
                                </label>
                                <div className="relative">
                                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                                    <input
                                        type="tel"
                                        required
                                        placeholder="Contoh: 081219608267"
                                        value={phoneInput}
                                        onChange={(e) => setPhoneInput(e.target.value)}
                                        className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    {authTab === 'login'
                                        ? 'PIN Keamanan (Jika Saat Daftar Mengatur PIN)'
                                        : 'Buat PIN 4 Digit (Opsional)'}
                                </label>
                                <div className="relative">
                                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                                    <input
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={4}
                                        placeholder="••••"
                                        value={pinInput}
                                        onChange={(e) => setPinInput(e.target.value)}
                                        className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs tracking-widest focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>
                            </div>

                            {authTab === 'register' && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Alamat Kos / Rumah Utama (Opsional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Contoh: Jl. Durian Raya No. 20, Pedalangan"
                                        value={addressInput}
                                        onChange={(e) => setAddressInput(e.target.value)}
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Memproses Database...</span>
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>
                                            {authTab === 'login' ? 'Masuk & Mulai Order' : 'Simpan Akun & Mulai Order'}
                                        </span>
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                        <span>Belum punya akun? Klik tab "Daftar Member Baru" di atas.</span>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-600">
                            Panduan Pemesanan Online
                        </span>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                            4 Langkah Mudah Laundry Antar-Jemput
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onContinueAsGuest}
                        className="text-xs font-extrabold text-sky-600 hover:text-sky-700 flex items-center gap-1 self-start sm:self-auto"
                    >
                        <span>Buka Formulir Pemesanan</span>
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {orderSteps.map((item) => (
                        <div
                            key={item.step}
                            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 relative"
                        >
                            <span className="inline-block px-2.5 py-1 rounded-lg bg-sky-600 text-white text-xs font-extrabold">
                                Langkah {item.step}
                            </span>
                            <h4 className="text-sm font-extrabold text-slate-900">{item.title}</h4>
                            <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ==========================================
// ASISTEN VIRTUAL OTOMATIS (CHESA BOT)
// ==========================================
function generateChesaBotReply(messageText, senderName, matchingOrders = []) {
    const text = (messageText || '').toLowerCase().trim();
    const cleanName = (senderName || '').trim();
    const isGenericVisitor =
        !cleanName || cleanName.toLowerCase() === 'pengunjung website';
    const greeting = isGenericVisitor ? 'Halo, Kak!' : `Halo, Kak ${cleanName}!`;

    // 1. Daftar harga / tarif layanan kiloan & satuan
    if (
        ['harga', 'tarif', 'biaya', 'kiloan', 'satuan', 'daftar'].some((kw) =>
            text.includes(kw)
        )
    ) {
        const kiloanList = SERVICE_CATALOG.kiloan
            .map((s) => `• ${s.name}: ${formatRupiah(s.price)}/${s.unit} (Est. ${s.estHours} jam)`)
            .join('\n');
        const satuanList = SERVICE_CATALOG.satuan
            .map((s) => `• ${s.name}: ${formatRupiah(s.price)}/${s.unit} (Est. ${s.estHours} jam)`)
            .join('\n');

        return `${greeting} Berikut daftar tarif resmi Chesa Laundry Semarang:\n\n🧺 *Layanan Kiloan*\n${kiloanList}\n\n🛋️ *Layanan Satuan*\n${satuanList}\n\nSilakan pilih layanan langsung melalui form pemesanan di halaman utama ya, Kak! ✨`;
    }

    // 2. Antar-jemput, kurir, jadwal, ongkir gratis
    if (
        ['jemput', 'antar', 'kurir', 'jadwal', 'ongkir', 'gratis'].some((kw) =>
            text.includes(kw)
        )
    ) {
        const scheduleList = PICKUP_SLOTS.map((slot) => `• ${slot.label}`).join('\n');
        return `${greeting} Chesa Laundry menyediakan layanan *Gratis Antar-Jemput* dengan ketentuan berikut:\n\n✅ *Syarat & Area Layanan*\n• Minimal berat cucian *3 kg* (kiloan) atau setara layanan satuan\n• Area jangkauan: *Pedalangan, Banyumanik, & Tembalang*\n\n🕒 *Jadwal Sesi Penjemputan Kurir*\n${scheduleList}\n\nJika berat cucian di bawah 3 kg, tetap bisa dijemput atau langsung diantar ke outlet kami ya, Kak! 🛵`;
    }

    // 3. Cek status pesanan, progres cucian & tagihan
    if (
        ['status', 'cek', 'pesanan', 'cucian', 'progres', 'tagihan'].some((kw) =>
            text.includes(kw)
        )
    ) {
        const activeOrders = (matchingOrders || []).filter((o) => o.status !== 'SELESAI');
        if (activeOrders.length > 0) {
            const orderSummary = activeOrders
                .slice(0, 5)
                .map((o) => {
                    const statusLabel = getStatusBadgeConfig(o.status).label;
                    const billText =
                        o.totalPrice > 0
                            ? `${formatRupiah(o.totalPrice)}${o.isPaid ? ' (Lunas)' : ''}`
                            : 'Menunggu penimbangan di outlet';
                    return `• *${o.id}* — Status: ${statusLabel} | Tagihan: ${billText}`;
                })
                .join('\n');

            return `${greeting} Berikut status pesanan aktif Kakak saat ini:\n\n📦 *Daftar Pesanan Aktif*\n${orderSummary}\n\nKakak bisa melihat detail progres & QRIS pembayaran langsung pada kartu pesanan di kolom *Status & QRIS*. 🧺`;
        }

        return `${greeting} Saat ini belum ditemukan pesanan aktif yang terhubung dengan sesi chat ini.\n\n🔍 *Cara Cek Status & Tagihan*\n• *Login Member* menggunakan Nomor WhatsApp yang terdaftar\n• Atau gunakan fitur *Lacak Order* dengan memasukkan *Kode Order (ORD-...)* + *4 digit terakhir nomor WhatsApp* Kakak`;
    }

    // 4. Lokasi outlet, alamat, jam buka & Google Maps
    if (
        ['lokasi', 'alamat', 'dimana', 'maps', 'buka', 'jam'].some((kw) =>
            text.includes(kw)
        )
    ) {
        return `${greeting} Berikut informasi outlet pusat Chesa Laundry:\n\n📍 *Alamat Outlet*\n${OUTLET_INFO.address}\n\n🕒 *Jam Operasional*\n${OUTLET_INFO.operatingHours}\n\n🗺️ *Tautan Google Maps*\n${OUTLET_INFO.googleMapsUrl}\n\nKami tunggu kedatangan atau order jemputnya ya, Kak! 😊`;
    }

    // 5. Pembayaran (QRIS, COD, Tunai, Transfer)
    if (
        ['bayar', 'qris', 'cod', 'tunai', 'transfer'].some((kw) =>
            text.includes(kw)
        )
    ) {
        return `${greeting} Alur pembayaran di Chesa Laundry sangat mudah & transparan:\n\n💳 *Tahapan Pembayaran*\n1. Kurir menjemput cucian dan menimbang langsung di outlet.\n2. Setelah ditimbang, nominal tagihan muncul otomatis di menu *Status & QRIS*.\n3. Kakak dapat memilih bayar via *QRIS* (scan lalu unggah bukti bayar di web) atau *Tunai / COD* saat kurir mengantar cucian selesai.\n\nPraktis dan aman ya, Kak! ✨`;
    }

    // 6. Hubungi Admin Manusia / CS / Komplain
    if (
        ['admin', 'manusia', 'operator', 'komplain'].some((kw) => text.includes(kw)) ||
        /\bcs\b/.test(text)
    ) {
        return `${greeting} Baik, pesan Kakak sudah kami tandai untuk dibalas langsung oleh *Admin Chesa Laundry*. 🙏\n\n📞 *Kontak WhatsApp Resmi Outlet*\nNomor WA: *${OUTLET_INFO.phoneDisplay}*\nLink Chat: https://wa.me/${OUTLET_INFO.whatsappNumber}\n\nTerima kasih sudah menghubungi Chesa Laundry! ✨`;
    }

    // 7. Sapaan umum atau pesan di luar kata kunci
    return `${greeting} Selamat datang di *Chesa Laundry Semarang*! 🧺 Saya Chesa Bot, asisten virtual yang siap membantu Kakak.\n\n💬 *Kata Kunci Cepat*\n• *harga* — Daftar tarif kiloan & satuan\n• *jemput* — Syarat gratis jemput 3 kg & jadwal kurir\n• *status* — Cek progres cucian & tagihan\n• *lokasi* — Alamat outlet, jam buka & Google Maps\n• *bayar* — Cara bayar QRIS atau Tunai/COD\n• *admin* — Terhubung dengan Admin manusia`;
}

// ==========================================
// MAIN APP COMPONENT
// ==========================================
export default function App() {
    const detectAdminRoute = () => {
        const params = new URLSearchParams(window.location.search);
        const hash = window.location.hash.toLowerCase();
        return params.get('role') === 'admin' || hash.includes('admin');
    };

    const [isAdminRoute, setIsAdminRoute] = useState(detectAdminRoute);
    const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
        return sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
    });
    const [secretTapCount, setSecretTapCount] = useState(0);
    const [pinInput, setPinInput] = useState('');
    const [pinError, setPinError] = useState('');
    const [isCloudConnected, setIsCloudConnected] = useState(false);
    const [cloudSyncError, setCloudSyncError] = useState('');
    const [adminPinHash, setAdminPinHash] = useState('');

    const [customerAccount, setCustomerAccount] = useState(() => {
        try {
            const saved = sessionStorage.getItem(CUSTOMER_ACCOUNT_KEY);
            if (saved) return JSON.parse(saved);
        } catch (err) {
            console.error('Gagal membaca sesi akun pelanggan:', err);
        }
        return null;
    });

    const [hasEnteredPortal, setHasEnteredPortal] = useState(() => {
        try {
            return Boolean(sessionStorage.getItem(CUSTOMER_ACCOUNT_KEY));
        } catch (err) {
            return false;
        }
    });

    const [guestChatThreadId] = useState(() => {
        const key = 'chesa_guest_chat_session_v1';
        try {
            const existing = sessionStorage.getItem(key);
            if (existing) return existing;
            const created = generateSafeId('CS-GUEST');
            sessionStorage.setItem(key, created);
            return created;
        } catch (e) {
            return generateSafeId('CS-GUEST');
        }
    });

    const [customersList, setCustomersList] = useState(INITIAL_CUSTOMERS);
    const [chatsByOrder, setChatsByOrder] = useState(INITIAL_CHATS);
    const [manualIncomes, setManualIncomes] = useState(INITIAL_MANUAL_INCOMES);
    const [expensesList, setExpensesList] = useState(INITIAL_EXPENSES);
    const [myOrderIds, setMyOrderIds] = useState([]);
    const [orders, setOrders] = useState(INITIAL_ORDERS);
    const [customQrisImage, setCustomQrisImage] = useState('');

    const [toastMessage, setToastMessage] = useState(null);

    // Sinkronisasi Awal & Realtime Lintas Perangkat (Supabase)
    useEffect(() => {
        if (!supabase) return;
        let isMounted = true;

        const loadInitialCloudData = async () => {
            try {
                const [
                    settingsRes,
                    ordersRes,
                    customersRes,
                    chatsRes,
                    incomesRes,
                    expensesRes
                ] = await Promise.all([
                    supabase.from('chesa_settings').select('*'),
                    supabase.from('chesa_orders').select('*'),
                    supabase.from('chesa_customers').select('*'),
                    supabase.from('chesa_chats').select('*'),
                    supabase.from('chesa_manual_incomes').select('*'),
                    supabase.from('chesa_expenses').select('*')
                ]);

                if (!isMounted) return;

                const firstError =
                    settingsRes.error ||
                    ordersRes.error ||
                    customersRes.error ||
                    chatsRes.error ||
                    incomesRes.error ||
                    expensesRes.error;

                if (firstError) {
                    console.error('Supabase initial fetch error:', firstError);
                    setIsCloudConnected(false);
                    setCloudSyncError('Koneksi cloud terganggu. Periksa jaringan internet.');
                    return;
                }

                // 1. Pengaturan QRIS & PIN Pemilik
                const qrisRow = (settingsRes.data || []).find((r) => r.id === 'qris');
                if (qrisRow?.data) {
                    if (typeof qrisRow.data.imageDataUrl === 'string') {
                        setCustomQrisImage(qrisRow.data.imageDataUrl);
                    }
                    if (typeof qrisRow.data.adminPinHash === 'string') {
                        setAdminPinHash(qrisRow.data.adminPinHash);
                    }
                }

                // 2. Pesanan
                const cloudOrders = (ordersRes.data || []).map((row) => ({
                    id: row.id,
                    ...(row.data || {})
                }));
                cloudOrders.sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0));
                setOrders(cloudOrders);

                // 3. Database Pelanggan
                const cloudCusts = (customersRes.data || []).map((row) => ({
                    normalizedPhone: row.id,
                    ...(row.data || {})
                }));
                cloudCusts.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
                setCustomersList(cloudCusts);

                // 4. Live Chat
                const nextChats = {};
                (chatsRes.data || []).forEach((row) => {
                    if (row.data && Array.isArray(row.data.messages)) {
                        nextChats[row.id] = row.data.messages;
                    }
                });
                setChatsByOrder(nextChats);

                // 5. Pemasukan Manual / Walk-in Outlet
                const cloudIncomes = (incomesRes.data || []).map((row) => ({
                    id: row.id,
                    ...(row.data || {})
                }));
                cloudIncomes.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                setManualIncomes(cloudIncomes);

                // 6. Pengeluaran Operasional
                const cloudExpenses = (expensesRes.data || []).map((row) => ({
                    id: row.id,
                    ...(row.data || {})
                }));
                cloudExpenses.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                setExpensesList(cloudExpenses);

                setIsCloudConnected(true);
                setCloudSyncError('');
            } catch (err) {
                if (!isMounted) return;
                console.error('Supabase initial sync error:', err);
                setIsCloudConnected(false);
                setCloudSyncError('Koneksi cloud terganggu. Periksa jaringan internet.');
            }
        };

        loadInitialCloudData();

        const channel = supabase
            .channel('chesa-realtime')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'chesa_orders' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedId = payload.old?.id;
                        if (!deletedId) return;
                        setOrders((prev) => prev.filter((o) => o.id !== deletedId));
                        return;
                    }
                    const row = payload.new;
                    if (!row?.id) return;
                    const item = { id: row.id, ...(row.data || {}) };
                    setOrders((prev) => {
                        const next = [item, ...prev.filter((o) => o.id !== item.id)];
                        next.sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0));
                        return next;
                    });
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'chesa_customers' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedId = payload.old?.id;
                        if (!deletedId) return;
                        setCustomersList((prev) =>
                            prev.filter((c) => c.normalizedPhone !== deletedId)
                        );
                        return;
                    }
                    const row = payload.new;
                    if (!row?.id) return;
                    const item = { normalizedPhone: row.id, ...(row.data || {}) };
                    setCustomersList((prev) => {
                        const next = [
                            item,
                            ...prev.filter((c) => c.normalizedPhone !== item.normalizedPhone)
                        ];
                        next.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
                        return next;
                    });
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'chesa_chats' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedId = payload.old?.id;
                        if (!deletedId) return;
                        setChatsByOrder((prev) => {
                            const copy = { ...prev };
                            delete copy[deletedId];
                            return copy;
                        });
                        return;
                    }
                    const row = payload.new;
                    if (row?.id && row?.data && Array.isArray(row.data.messages)) {
                        setChatsByOrder((prev) => ({
                            ...prev,
                            [row.id]: row.data.messages
                        }));
                    }
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'chesa_manual_incomes' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedId = payload.old?.id;
                        if (!deletedId) return;
                        setManualIncomes((prev) => prev.filter((m) => m.id !== deletedId));
                        return;
                    }
                    const row = payload.new;
                    if (!row?.id) return;
                    const item = { id: row.id, ...(row.data || {}) };
                    setManualIncomes((prev) => {
                        const next = [item, ...prev.filter((m) => m.id !== item.id)];
                        next.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                        return next;
                    });
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'chesa_expenses' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedId = payload.old?.id;
                        if (!deletedId) return;
                        setExpensesList((prev) => prev.filter((e) => e.id !== deletedId));
                        return;
                    }
                    const row = payload.new;
                    if (!row?.id) return;
                    const item = { id: row.id, ...(row.data || {}) };
                    setExpensesList((prev) => {
                        const next = [item, ...prev.filter((e) => e.id !== item.id)];
                        next.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                        return next;
                    });
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'chesa_settings' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        if (payload.old?.id === 'qris') {
                            setCustomQrisImage('');
                            setAdminPinHash('');
                        }
                        return;
                    }
                    const row = payload.new;
                    if (row?.id === 'qris' && row?.data) {
                        if (typeof row.data.imageDataUrl === 'string') {
                            setCustomQrisImage(row.data.imageDataUrl);
                        }
                        if (typeof row.data.adminPinHash === 'string') {
                            setAdminPinHash(row.data.adminPinHash);
                        }
                    }
                }
            )
            .subscribe();

        return () => {
            isMounted = false;
            supabase.removeChannel(channel);
        };
    }, []);

    useEffect(() => {
        const handleRouteChange = () => {
            setIsAdminRoute(detectAdminRoute());
        };
        window.addEventListener('hashchange', handleRouteChange);
        window.addEventListener('popstate', handleRouteChange);
        return () => {
            window.removeEventListener('hashchange', handleRouteChange);
            window.removeEventListener('popstate', handleRouteChange);
        };
    }, []);

    const persistOrders = (updaterOrArray) => {
        setOrders((prev) =>
            typeof updaterOrArray === 'function' ? updaterOrArray(prev) : updaterOrArray
        );
    };

    const syncOrderToCloud = async (orderObj) => {
        if (!supabase) {
            triggerToast('Mode Offline', 'Konfigurasi cloud tidak tersedia di lingkungan ini.');
            return;
        }
        try {
            const { error } = await supabase.from('chesa_orders').upsert({
                id: orderObj.id,
                data: orderObj,
                updated_at: new Date().toISOString()
            });
            if (error) throw error;
        } catch (err) {
            console.error('Gagal sinkronisasi order ke cloud:', err);
            triggerToast('Gagal Menyimpan ke Cloud', 'Periksa koneksi internet Anda lalu coba lagi.');
        }
    };

    const registerMyOrderId = (orderId) => {
        setMyOrderIds((prev) => (prev.includes(orderId) ? prev : [orderId, ...prev]));
    };

    const handleSaveCustomerAccount = async (profileData) => {
        const normalizedPhone = (profileData.phone || '').replace(/[^0-9]/g, '');
        if (!normalizedPhone) return null;

        const existingRecord = customersList.find((c) => c.normalizedPhone === normalizedPhone);
        const pinHash =
            profileData.pin && profileData.pin.trim()
                ? await sha256Hex(profileData.pin.trim())
                : existingRecord?.pinHash || customerAccount?.pinHash || '';

        const accountPayload = {
            phone: profileData.phone.trim(),
            normalizedPhone,
            customerName: profileData.customerName.trim(),
            pinHash,
            address: profileData.address || '',
            landmarkNotes: profileData.landmarkNotes || '',
            lat: profileData.lat ?? -7.068338,
            lng: profileData.lng ?? 110.429588,
            registeredDate: existingRecord?.registeredDate || getTodayDateISO(),
            updatedAt: Date.now()
        };

        setCustomerAccount(accountPayload);
        setHasEnteredPortal(true);
        setCustomersList((prev) => {
            const filtered = prev.filter((c) => c.normalizedPhone !== normalizedPhone);
            return [accountPayload, ...filtered];
        });

        try {
            sessionStorage.setItem(CUSTOMER_ACCOUNT_KEY, JSON.stringify(accountPayload));
        } catch (err) {
            console.error('Gagal menyimpan sesi akun pelanggan:', err);
        }

        if (supabase) {
            try {
                const { error } = await supabase.from('chesa_customers').upsert({
                    id: normalizedPhone,
                    data: accountPayload,
                    updated_at: new Date().toISOString()
                });
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menyimpan profil pelanggan ke cloud:', err);
            }
        }
        return accountPayload;
    };

    const handleRegisterCustomerAccount = async (regData) => {
        const normalizedPhone = (regData.phone || '').replace(/[^0-9]/g, '');
        if (!normalizedPhone || normalizedPhone.length < 9) {
            return { ok: false, message: 'Masukkan Nomor WhatsApp yang valid (minimal 9 digit).' };
        }
        if (!regData.customerName || !regData.customerName.trim()) {
            return { ok: false, message: 'Nama Lengkap wajib diisi untuk mendaftar.' };
        }

        let existingCloud = null;
        if (supabase) {
            try {
                const { data: row, error } = await supabase
                    .from('chesa_customers')
                    .select('id, data')
                    .eq('id', normalizedPhone)
                    .maybeSingle();
                if (!error && row?.data) {
                    existingCloud = { normalizedPhone: row.id, ...row.data };
                }
            } catch (err) {
                console.error('Cek duplikat akun cloud:', err);
            }
        }

        const existingLocal = customersList.find((c) => c.normalizedPhone === normalizedPhone);
        if (existingCloud || existingLocal) {
            return {
                ok: false,
                message: 'Nomor WhatsApp ini sudah terdaftar di database. Silakan pindah ke tab "Masuk Akun".'
            };
        }

        const saved = await handleSaveCustomerAccount(regData);
        return { ok: true, profile: saved };
    };

    const handleLoginCustomerAccount = async (phoneInput, pinInput = '') => {
        const normalizedPhone = (phoneInput || '').replace(/[^0-9]/g, '');
        if (!normalizedPhone) {
            return { ok: false, message: 'Masukkan Nomor WhatsApp yang sudah terdaftar.' };
        }

        let loadedProfile = null;

        if (supabase) {
            try {
                const { data: row, error } = await supabase
                    .from('chesa_customers')
                    .select('id, data')
                    .eq('id', normalizedPhone)
                    .maybeSingle();
                if (!error && row?.data) {
                    loadedProfile = { normalizedPhone: row.id, ...row.data };
                }
            } catch (err) {
                console.error('Gagal memuat akun pelanggan dari cloud:', err);
            }
        }

        if (!loadedProfile) {
            loadedProfile =
                customersList.find((c) => c.normalizedPhone === normalizedPhone) || null;
        }

        if (!loadedProfile) {
            return {
                ok: false,
                message:
                    'Nomor WhatsApp belum terdaftar di database. Silakan klik tab "Daftar Member Baru" terlebih dahulu.'
            };
        }

        if (loadedProfile.pinHash) {
            const inputHash = pinInput.trim() ? await sha256Hex(pinInput.trim()) : '';
            if (inputHash !== loadedProfile.pinHash) {
                return {
                    ok: false,
                    message: 'PIN Keamanan salah. Masukkan 4 digit PIN yang Anda daftarkan.'
                };
            }
        }

        setCustomerAccount(loadedProfile);
        setHasEnteredPortal(true);
        try {
            sessionStorage.setItem(CUSTOMER_ACCOUNT_KEY, JSON.stringify(loadedProfile));
        } catch (err) {
            // abaikan
        }

        const matchingOrderIds = orders
            .filter((o) => (o.phone || '').replace(/[^0-9]/g, '') === normalizedPhone)
            .map((o) => o.id);
        if (matchingOrderIds.length > 0) {
            setMyOrderIds((prev) => Array.from(new Set([...matchingOrderIds, ...prev])));
        }

        return { ok: true, profile: loadedProfile };
    };

    const handleLogoutCustomerAccount = () => {
        setCustomerAccount(null);
        setHasEnteredPortal(false);
        setMyOrderIds([]);
        try {
            sessionStorage.removeItem(CUSTOMER_ACCOUNT_KEY);
        } catch (err) {
            // abaikan
        }
        triggerToast('Keluar dari Akun', 'Kembali ke halaman awal Chesa Laundry.');
    };

    const handleSendChatMessage = async (orderId, senderRole, senderName, text) => {
        const trimmed = (text || '').trim();
        if (!trimmed || !orderId) return;

        const nowTime =
            new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

        const newMsg = {
            id: `MSG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            senderRole,
            senderName: senderName || (senderRole === 'admin' ? 'Admin Chesa Laundry' : 'Pelanggan'),
            text: trimmed,
            timeStr: nowTime,
            timestamp: Date.now()
        };

        const existing = Array.isArray(chatsByOrder[orderId]) ? chatsByOrder[orderId] : [];
        const updatedThread = [...existing, newMsg];

        if (senderRole === 'customer') {
            let matchingOrders = [];
            if (orderId.startsWith('CS-')) {
                const phoneDigits = orderId.startsWith('CS-GUEST')
                    ? ''
                    : orderId.slice(3).replace(/[^0-9]/g, '');
                if (phoneDigits) {
                    matchingOrders = orders.filter(
                        (o) => (o.phone || '').replace(/[^0-9]/g, '') === phoneDigits
                    );
                }
            } else {
                matchingOrders = orders.filter((o) => o.id === orderId);
            }

            const botReplyText = generateChesaBotReply(trimmed, senderName, matchingOrders);
            const botReplyMsg = {
                id: `MSG-BOT-${Date.now() + 1}-${Math.random().toString(36).slice(2, 6)}`,
                senderRole: 'admin',
                senderName: 'Chesa Bot (Asisten Virtual)',
                text: botReplyText,
                timeStr: nowTime,
                timestamp: Date.now() + 1
            };
            updatedThread.push(botReplyMsg);
        }

        setChatsByOrder((prev) => ({ ...prev, [orderId]: updatedThread }));

        if (supabase) {
            try {
                const { error } = await supabase.from('chesa_chats').upsert({
                    id: orderId,
                    data: { messages: updatedThread, updatedAt: Date.now() },
                    updated_at: new Date().toISOString()
                });
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menyimpan pesan chat ke cloud:', err);
            }
        }
    };

    const handleAddManualIncome = async (entryData) => {
        const newEntry = {
            id: generateSafeId('INC'),
            customerName: entryData.customerName.trim() || 'Pelanggan Walk-in Outlet',
            description: entryData.description.trim() || 'Cuci Kiloan / Satuan di Outlet',
            amount: Number(entryData.amount) || 0,
            paymentMethod: entryData.paymentMethod || 'TUNAI',
            dateISO: entryData.dateISO || getTodayDateISO(),
            timestamp: Date.now()
        };

        setManualIncomes((prev) => [newEntry, ...prev]);

        if (supabase) {
            try {
                const { error } = await supabase.from('chesa_manual_incomes').upsert({
                    id: newEntry.id,
                    data: newEntry,
                    updated_at: new Date().toISOString()
                });
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menyimpan pemasukan manual ke cloud:', err);
            }
        }

        triggerToast(
            'Pemasukan Dicatat!',
            `${newEntry.customerName} (${formatRupiah(newEntry.amount)}) masuk ke laporan keuangan.`
        );
    };

    const handleDeleteManualIncome = async (entryId) => {
        setManualIncomes((prev) => prev.filter((item) => item.id !== entryId));

        if (supabase) {
            try {
                const { error } = await supabase
                    .from('chesa_manual_incomes')
                    .delete()
                    .eq('id', entryId);
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menghapus pemasukan manual dari cloud:', err);
            }
        }

        triggerToast('Catatan Dihapus', 'Entri pemasukan manual dihapus dari laporan.');
    };

    const handleAddExpense = async (expenseData) => {
        const newExp = {
            id: generateSafeId('EXP'),
            category: expenseData.category || 'Deterjen & Parfum',
            description: expenseData.description.trim() || 'Belanja Operasional Laundry',
            amount: Number(expenseData.amount) || 0,
            dateISO: expenseData.dateISO || getTodayDateISO(),
            timestamp: Date.now()
        };

        setExpensesList((prev) => [newExp, ...prev]);

        if (supabase) {
            try {
                const { error } = await supabase.from('chesa_expenses').upsert({
                    id: newExp.id,
                    data: newExp,
                    updated_at: new Date().toISOString()
                });
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menyimpan pengeluaran ke cloud:', err);
            }
        }

        triggerToast(
            'Pengeluaran Dicatat!',
            `${newExp.category} (${formatRupiah(newExp.amount)}) dicatat ke pembukuan.`
        );
    };

    const handleDeleteExpense = async (expId) => {
        setExpensesList((prev) => prev.filter((item) => item.id !== expId));

        if (supabase) {
            try {
                const { error } = await supabase
                    .from('chesa_expenses')
                    .delete()
                    .eq('id', expId);
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menghapus pengeluaran dari cloud:', err);
            }
        }

        triggerToast('Pengeluaran Dihapus', 'Entri pengeluaran dihapus dari pembukuan.');
    };

    const switchToAdminMode = () => {
        try {
            window.location.hash = '/admin';
        } catch (err) {
            console.warn('Hash update skipped:', err);
        }
        setIsAdminRoute(true);
    };

    const handleSecretLogoTap = () => {
        setSecretTapCount((prev) => {
            const next = prev + 1;
            if (next >= 5) {
                switchToAdminMode();
                return 0;
            }
            return next;
        });
    };

    const switchToCustomerMode = () => {
        try {
            if (window.location.protocol === 'blob:') {
                window.location.hash = '';
            } else {
                window.history.replaceState(null, '', window.location.pathname || '/');
            }
        } catch (err) {
            try {
                window.location.hash = '';
            } catch (e) {
                // Abaikan
            }
        }
        setIsAdminRoute(false);
    };

    const triggerToast = (title, description) => {
        setToastMessage({ title, description });
        setTimeout(() => {
            setToastMessage(null);
        }, 4500);
    };

    const getCustomerShareUrl = () => window.location.href.split('#')[0];
    const getAdminShareUrl = () => `${window.location.href.split('#')[0]}#/admin`;

    const handleCopyUrl = async (urlText, label) => {
        let copied = false;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(urlText);
                copied = true;
            }
        } catch (err) {
            copied = false;
        }

        if (!copied) {
            try {
                const textArea = document.createElement('textarea');
                textArea.value = urlText;
                textArea.setAttribute('readonly', '');
                textArea.style.position = 'fixed';
                textArea.style.top = '-9999px';
                textArea.style.left = '-9999px';
                document.body.appendChild(textArea);
                textArea.select();
                copied = document.execCommand('copy');
                document.body.removeChild(textArea);
            } catch (fallbackErr) {
                copied = false;
            }
        }

        triggerToast(
            copied ? `${label} Berhasil Disalin!` : `${label} Siap Dibagikan`,
            urlText
        );
    };

    const handleAdminLogin = async (e) => {
        e.preventDefault();
        const cleanPin = pinInput.trim();
        const enteredHash = await sha256Hex(cleanPin);

        const isValid = adminPinHash
            ? enteredHash === adminPinHash
            : cleanPin === DEFAULT_ADMIN_PIN;

        if (isValid) {
            sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
            setIsAdminAuthenticated(true);
            setPinError('');
        } else {
            setPinError('PIN salah. Gunakan PIN pemilik (default: 30112026).');
        }
    };

    const handleChangeAdminPin = async (newPin) => {
        const clean = (newPin || '').trim();
        if (clean.length < 4) {
            triggerToast('PIN Terlalu Pendek', 'Masukkan minimal 4 hingga 8 digit angka.');
            return false;
        }
        const newHash = await sha256Hex(clean);
        setAdminPinHash(newHash);

        if (supabase) {
            try {
                const { data: existingSetting } = await supabase
                    .from('chesa_settings')
                    .select('data')
                    .eq('id', 'qris')
                    .maybeSingle();
                const mergedData = {
                    ...(existingSetting?.data || {
                        imageDataUrl: customQrisImage || ''
                    }),
                    adminPinHash: newHash,
                    updatedAt: Date.now()
                };
                const { error } = await supabase.from('chesa_settings').upsert({
                    id: 'qris',
                    data: mergedData,
                    updated_at: new Date().toISOString()
                });
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menyimpan PIN admin ke cloud:', err);
            }
        }

        triggerToast(
            'PIN Pemilik Diperbarui!',
            'PIN baru telah tersimpan di cloud dan berlaku di semua perangkat.'
        );
        return true;
    };

    const handleSaveCustomQrisImage = async (dataUrl) => {
        setCustomQrisImage(dataUrl);

        if (supabase) {
            try {
                const { data: existingSetting } = await supabase
                    .from('chesa_settings')
                    .select('data')
                    .eq('id', 'qris')
                    .maybeSingle();
                const mergedData = {
                    ...(existingSetting?.data || {
                        adminPinHash: adminPinHash || ''
                    }),
                    imageDataUrl: dataUrl || '',
                    updatedAt: Date.now()
                };
                const { error } = await supabase.from('chesa_settings').upsert({
                    id: 'qris',
                    data: mergedData,
                    updated_at: new Date().toISOString()
                });
                if (error) throw error;
            } catch (err) {
                console.error('Gagal sinkronisasi gambar QRIS ke cloud:', err);
            }
        }

        triggerToast(
            dataUrl ? 'Poster QRIS Resmi Tersimpan!' : 'Poster QRIS Direset',
            dataUrl
                ? 'Gambar QRIS asli outlet Anda akan langsung tampil di layar pembayaran pelanggan.'
                : 'Kembali menggunakan generator QRIS standar.'
        );
    };

    const handleAdminLogout = () => {
        sessionStorage.removeItem(ADMIN_AUTH_KEY);
        setIsAdminAuthenticated(false);
        setPinInput('');
    };

    const handleResetDemo = async () => {
        if (supabase) {
            try {
                await Promise.all([
                    ...orders.map((o) =>
                        supabase.from('chesa_orders').delete().eq('id', o.id)
                    ),
                    ...customersList.map((c) =>
                        supabase.from('chesa_customers').delete().eq('id', c.normalizedPhone)
                    ),
                    ...Object.keys(chatsByOrder).map((threadId) =>
                        supabase.from('chesa_chats').delete().eq('id', threadId)
                    ),
                    ...manualIncomes.map((m) =>
                        supabase.from('chesa_manual_incomes').delete().eq('id', m.id)
                    ),
                    ...expensesList.map((e) =>
                        supabase.from('chesa_expenses').delete().eq('id', e.id)
                    )
                ]);
            } catch (err) {
                console.error('Gagal menghapus data cloud saat reset:', err);
            }
        }

        persistOrders([]);
        setCustomersList([]);
        setChatsByOrder({});
        setManualIncomes([]);
        setExpensesList([]);
        setMyOrderIds([]);
        triggerToast(
            'Semua Data Cloud Dikosongkan (Nihil)',
            'Seluruh pesanan, pelanggan, chat, pemasukan, dan pengeluaran telah direset menjadi 0 di semua perangkat.'
        );
    };

    const handleCreateOrder = (newOrderData) => {
        const newId = generateSafeId('ORD');
        const createdOrder = {
            id: newId,
            ...newOrderData,
            status: 'MENUNGGU_JEMPUT',
            totalPrice: 0,
            isPaid: false,
            paymentMethod: '',
            paymentProofNote: '',
            paymentProofImage: '',
            weighingPhotoUrl: '',
            productionStepIndex: -1,
            createdDateISO: getTodayDateISO(),
            paidDateISO: null,
            createdTimestamp: Date.now(),
            createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
            estimatedFinish: null,
        };

        persistOrders((prev) => [createdOrder, ...prev]);
        syncOrderToCloud(createdOrder);
        registerMyOrderId(newId);
        triggerToast(
            'Pesanan Keranjang Terkirim!',
            `Kode Order ${newId} (${newOrderData.items.length} layanan • ${newOrderData.pickupSlot}) masuk ke rute kurir.`
        );
    };

    const updateOrder = (orderId, updaterFn) => {
        persistOrders((prev) =>
            prev.map((ord) => {
                if (ord.id !== orderId) return ord;
                const updated = updaterFn(ord);
                syncOrderToCloud(updated);
                return updated;
            })
        );
    };

    // ==========================================
    // RENDER MODE 1: PORTAL KHUSUS PELANGGAN
    // ==========================================
    if (!isAdminRoute) {
        const loggedPhoneNorm = (customerAccount?.phone || '').replace(/[^0-9]/g, '');
        const customerOwnOrders = orders.filter(
            (ord) =>
                myOrderIds.includes(ord.id) ||
                (loggedPhoneNorm && (ord.phone || '').replace(/[^0-9]/g, '') === loggedPhoneNorm)
        );

        const activeWebsiteThreadId = customerAccount?.normalizedPhone
            ? `CS-${customerAccount.normalizedPhone}`
            : guestChatThreadId;

        return (
            <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
                <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
                    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2">
                        <div
                            onClick={handleSecretLogoTap}
                            className="flex items-center gap-2.5 min-w-0 cursor-pointer select-none"
                        >
                            <ChesaLaundryLogo className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 shadow-sm rounded-xl" />
                            <div className="min-w-0">
                                <h1 className="text-sm sm:text-lg font-extrabold tracking-tight text-slate-900 truncate">
                                    CHESA <span className="text-sky-600">LAUNDRY</span>
                                </h1>
                                <p className="text-[10px] sm:text-[11px] text-slate-600 flex items-center gap-1 truncate">
                                    <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                    <span className="truncate">
                                        Jl. Durian Raya 15A • <strong>Pedalangan, Banyumanik</strong>
                                    </span>
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                            <span
                                className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border ${isCloudConnected
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                    }`}
                                title="Status sinkronisasi data antar perangkat"
                            >
                                <Wifi className="w-3 h-3" />
                                <span>{isCloudConnected ? 'Online Sync' : 'Menghubungkan...'}</span>
                            </span>
                            {hasEnteredPortal && (
                                <button
                                    onClick={() => setHasEnteredPortal(false)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] sm:text-xs font-bold transition-colors"
                                >
                                    <Info className="w-3.5 h-3.5 text-sky-600" />
                                    <span className="hidden sm:inline">Beranda</span>
                                </button>
                            )}
                            <a
                                href={`tel:${OUTLET_INFO.phoneRaw}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] sm:text-xs font-bold transition-colors"
                                title={`Telepon Outlet (${OUTLET_INFO.phoneDisplay})`}
                            >
                                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="hidden md:inline">{OUTLET_INFO.phoneDisplay}</span>
                            </a>
                            <button
                                onClick={() => handleCopyUrl(getCustomerShareUrl(), 'Link Pemesanan Pelanggan')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] sm:text-xs font-bold transition-colors"
                                title="Salin Link untuk dibagikan"
                            >
                                <Share2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Bagikan</span>
                            </button>
                            <a
                                href={OUTLET_INFO.googleMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] sm:text-xs font-bold"
                            >
                                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                                <span>Lokasi</span>
                            </a>
                        </div>
                    </div>
                </header>

                {toastMessage && (
                    <div className="fixed bottom-5 right-5 z-50 max-w-md w-[calc(100%-2.5rem)] bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 shrink-0">
                            <Bell className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-bold text-amber-300">{toastMessage.title}</h4>
                            <p className="text-xs text-slate-300 mt-0.5 break-all">{toastMessage.description}</p>
                        </div>
                        <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-white text-xs">
                            ✕
                        </button>
                    </div>
                )}

                <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8">
                    {!hasEnteredPortal ? (
                        <CustomerLandingView
                            onLoginAccount={handleLoginCustomerAccount}
                            onRegisterAccount={handleRegisterCustomerAccount}
                            onContinueAsGuest={() => setHasEnteredPortal(true)}
                            triggerToast={triggerToast}
                        />
                    ) : (
                        <CustomerView
                            myOrders={customerOwnOrders}
                            allOrders={orders}
                            customerAccount={customerAccount}
                            chatsByOrder={chatsByOrder}
                            customQrisImage={customQrisImage}
                            onSendChatMessage={handleSendChatMessage}
                            onLoginCustomerAccount={handleLoginCustomerAccount}
                            onRegisterCustomerAccount={handleRegisterCustomerAccount}
                            onSaveCustomerAccount={handleSaveCustomerAccount}
                            onLogoutCustomerAccount={handleLogoutCustomerAccount}
                            onTrackExistingOrder={registerMyOrderId}
                            onCreateOrder={handleCreateOrder}
                            onUpdateOrder={updateOrder}
                            triggerToast={triggerToast}
                        />
                    )}
                </main>

                <FloatingWebsiteChatWidget
                    customerAccount={customerAccount}
                    guestThreadId={guestChatThreadId}
                    messages={chatsByOrder[activeWebsiteThreadId] || []}
                    onSendMessage={handleSendChatMessage}
                />

                <footer className="bg-white border-t border-slate-200 py-5 pb-24 lg:pb-6 mt-4">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
                        <div>
                            <p className="font-bold text-slate-800">
                                Chesa Laundry • {OUTLET_INFO.landmark}
                            </p>
                            <p className="text-[11px]">{OUTLET_INFO.address} • {OUTLET_INFO.operatingHours}</p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            <a
                                href={`tel:${OUTLET_INFO.phoneRaw}`}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold"
                            >
                                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                <span>{OUTLET_INFO.phoneDisplay}</span>
                            </a>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 font-bold">
                                <Award className="w-3.5 h-3.5 text-amber-500" />
                                Free Treatment • Pickup Minimal 3 Kg
                            </span>
                        </div>
                    </div>
                </footer>
            </div>
        );
    }

    // ==========================================
    // RENDER MODE 2: LOGIN PIN DASHBOARD PEMILIK (#/admin)
    // ==========================================
    if (!isAdminAuthenticated) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-5">
                    <div className="flex items-center gap-3">
                        <ChesaLaundryLogo className="w-12 h-12 shrink-0 shadow-md rounded-2xl" />
                        <div>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-600">
                                Akses Terbatas Mitra
                            </span>
                            <h1 className="text-lg font-extrabold text-slate-900">
                                Dashboard Pemilik Chesa Laundry
                            </h1>
                        </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                        Halaman ini dikhususkan untuk pengelola & kurir <strong>Chesa Laundry ({OUTLET_INFO.shortAddress})</strong> untuk mengatur rute penjemputan, penimbangan, status cucian, dan laporan pemasukan.
                    </p>

                    <form onSubmit={handleAdminLogin} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Masukkan PIN Pengelola
                            </label>
                            <input
                                type="password"
                                inputMode="numeric"
                                maxLength={8}
                                placeholder="••••••••"
                                value={pinInput}
                                onChange={(e) => setPinInput(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center text-lg font-extrabold tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                        </div>

                        {pinError && (
                            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold text-center">
                                {pinError}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-extrabold text-sm shadow-md transition-all"
                        >
                            Masuk ke Dashboard Pemilik
                        </button>
                    </form>

                    <div className="pt-2 border-t border-slate-100 text-center">
                        <button
                            type="button"
                            onClick={switchToCustomerMode}
                            className="text-xs font-bold text-sky-600 hover:text-sky-700 underline"
                        >
                            ← Kembali ke Halaman Pemesanan Pelanggan
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ==========================================
    // RENDER MODE 3: DASHBOARD PEMILIK & KURIR (#/admin)
    // ==========================================
    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
            <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 shadow-md">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <ChesaLaundryLogo className="w-10 h-10 shrink-0 shadow-sm rounded-xl" />
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-base sm:text-lg font-extrabold tracking-tight">
                                    ADMIN & KURIR — <span className="text-amber-300">CHESA LAUNDRY</span>
                                </h1>
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full flex items-center gap-1">
                                    <Wifi className="w-3 h-3" />
                                    <span>{isCloudConnected ? 'Cloud Live Sync' : 'Live Sync Aktif'}</span>
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                                Depot Pusat: {OUTLET_INFO.address} • Telp/WA: {OUTLET_INFO.phoneDisplay}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={switchToCustomerMode}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs font-extrabold transition-colors"
                        >
                            <User className="w-3.5 h-3.5 text-sky-600" />
                            <span>Lihat Tampilan Pelanggan</span>
                        </button>

                        <button
                            onClick={() => handleCopyUrl(getCustomerShareUrl(), 'URL Khusus Pelanggan')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold transition-colors"
                        >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Link Pelanggan</span>
                        </button>

                        <button
                            onClick={() => handleCopyUrl(getAdminShareUrl(), 'URL Khusus Pemilik (#/admin)')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors"
                        >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Salin Link Pemilik</span>
                        </button>

                        <button
                            onClick={handleResetDemo}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold"
                            title="Reset semua data"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset</span>
                        </button>

                        <button
                            onClick={handleAdminLogout}
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/50 text-xs font-bold"
                            title="Kunci Dashboard"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </header>

            {toastMessage && (
                <div className="fixed bottom-5 right-5 z-50 max-w-md w-[calc(100%-2.5rem)] bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-400/20 text-amber-300 shrink-0">
                        <Bell className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                        <h4 className="text-sm font-bold text-amber-300">{toastMessage.title}</h4>
                        <p className="text-xs text-slate-300 mt-0.5 break-all">{toastMessage.description}</p>
                    </div>
                    <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-white text-xs">
                        ✕
                    </button>
                </div>
            )}

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <AdminDashboardView
                    orders={orders}
                    customersList={customersList}
                    chatsByOrder={chatsByOrder}
                    manualIncomes={manualIncomes}
                    expensesList={expensesList}
                    customQrisImage={customQrisImage}
                    onSaveCustomQrisImage={handleSaveCustomQrisImage}
                    onChangeAdminPin={handleChangeAdminPin}
                    onSendChatMessage={handleSendChatMessage}
                    onAddManualIncome={handleAddManualIncome}
                    onDeleteManualIncome={handleDeleteManualIncome}
                    onAddExpense={handleAddExpense}
                    onDeleteExpense={handleDeleteExpense}
                    onUpdateOrder={updateOrder}
                    triggerToast={triggerToast}
                />
            </main>
        </div>
    );
}

// ==========================================
// 1. PORTAL PELANGGAN (CUSTOMER VIEW)
// ==========================================
function CustomerView({
    myOrders,
    allOrders,
    customerAccount,
    chatsByOrder,
    customQrisImage,
    onSendChatMessage,
    onLoginCustomerAccount,
    onRegisterCustomerAccount,
    onSaveCustomerAccount,
    onLogoutCustomerAccount,
    onTrackExistingOrder,
    onCreateOrder,
    onUpdateOrder,
    triggerToast
}) {
    const [mobileTab, setMobileTab] = useState('order');
    const [customerName, setCustomerName] = useState(() => customerAccount?.customerName || '');
    const [phone, setPhone] = useState(() => customerAccount?.phone || '');
    const [selectedLat, setSelectedLat] = useState(() => customerAccount?.lat ?? -7.0558);
    const [selectedLng, setSelectedLng] = useState(() => customerAccount?.lng ?? 110.4412);
    const [addressDetail, setAddressDetail] = useState(() => customerAccount?.address || '');
    const [isAddressManuallyEdited, setIsAddressManuallyEdited] = useState(
        () => Boolean(customerAccount?.address)
    );
    const [landmarkNotes, setLandmarkNotes] = useState(() => customerAccount?.landmarkNotes || '');

    const [showAccountModal, setShowAccountModal] = useState(false);
    const [modalAuthMode, setModalAuthMode] = useState('login');
    const [authPhoneInput, setAuthPhoneInput] = useState('');
    const [authNameInput, setAuthNameInput] = useState('');
    const [authPinInput, setAuthPinInput] = useState('');
    const [modalAuthError, setModalAuthError] = useState('');
    const [isLoggingInAccount, setIsLoggingInAccount] = useState(false);

    const [coordInputText, setCoordInputText] = useState('');
    const [showCoordBox, setShowCoordBox] = useState(false);
    const [isSearchingAddress, setIsSearchingAddress] = useState(false);
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [roadMetrics, setRoadMetrics] = useState({ distanceKm: 1.3, durationMin: 4 });

    const [serviceTab, setServiceTab] = useState('kiloan');
    const [cartItems, setCartItems] = useState([
        { cartId: 'cart-init-1', serviceId: 'kl-setrika' }
    ]);
    const [pickupSlotId, setPickupSlotId] = useState('sore');
    const [notes, setNotes] = useState('');
    const [gpsLoading, setGpsLoading] = useState(false);
    const [trackCodeInput, setTrackCodeInput] = useState('');
    const [trackPhoneLast4Input, setTrackPhoneLast4Input] = useState('');

    const [qrisModalOrder, setQrisModalOrder] = useState(null);
    const [paymentMethodChoice, setPaymentMethodChoice] = useState('QRIS');
    const [paymentSenderName, setPaymentSenderName] = useState('');
    const [paymentProofPreview, setPaymentProofPreview] = useState('');
    const [receiptModalOrder, setReceiptModalOrder] = useState(null);
    const [weighingPhotoModalUrl, setWeighingPhotoModalUrl] = useState(null);
    const [chatOrderId, setChatOrderId] = useState(null);
    const [formError, setFormError] = useState('');

    const activeChatOrder = useMemo(
        () => myOrders.find((o) => o.id === chatOrderId) || null,
        [myOrders, chatOrderId]
    );

    const lastLoadedAccountKeyRef = useRef('');

    useEffect(() => {
        if (!customerAccount) {
            lastLoadedAccountKeyRef.current = '';
            return;
        }
        const accountKey = `${customerAccount.normalizedPhone || ''}_${customerAccount.updatedAt || ''}`;
        if (lastLoadedAccountKeyRef.current === accountKey) return;
        lastLoadedAccountKeyRef.current = accountKey;

        if (customerAccount.customerName) setCustomerName(customerAccount.customerName);
        if (customerAccount.phone) setPhone(customerAccount.phone);
        if (customerAccount.address) {
            setAddressDetail(customerAccount.address);
            setIsAddressManuallyEdited(true);
        }
        if (customerAccount.landmarkNotes !== undefined) {
            setLandmarkNotes(customerAccount.landmarkNotes);
        }
        if (typeof customerAccount.lat === 'number' && typeof customerAccount.lng === 'number') {
            setSelectedLat(customerAccount.lat);
            setSelectedLng(customerAccount.lng);
        }
    }, [customerAccount]);

    const handleAccountFormSubmit = async (e) => {
        e.preventDefault();
        setModalAuthError('');
        if (!authPhoneInput.trim()) return;
        setIsLoggingInAccount(true);
        try {
            if (modalAuthMode === 'login') {
                const res = await onLoginCustomerAccount(authPhoneInput, authPinInput);
                if (!res.ok) {
                    setModalAuthError(res.message);
                    return;
                }
                setShowAccountModal(false);
                setAuthPhoneInput('');
                setAuthNameInput('');
                setAuthPinInput('');
                triggerToast(
                    `Selamat Datang, ${res.profile.customerName}!`,
                    'Data alamat, titik peta, dan riwayat cucian Anda sudah otomatis dimuat.'
                );
            } else {
                const res = await onRegisterCustomerAccount({
                    phone: authPhoneInput,
                    customerName: authNameInput,
                    pin: authPinInput,
                    address: addressDetail,
                    landmarkNotes,
                    lat: selectedLat,
                    lng: selectedLng
                });
                if (!res.ok) {
                    setModalAuthError(res.message);
                    return;
                }
                setShowAccountModal(false);
                setAuthPhoneInput('');
                setAuthNameInput('');
                setAuthPinInput('');
                triggerToast(
                    `Akun Member Terdaftar, ${res.profile.customerName}!`,
                    'Identitas & alamat Anda kini tersimpan di database Chesa Laundry.'
                );
            }
        } finally {
            setIsLoggingInAccount(false);
        }
    };

    const handleAddToCart = (serviceId) => {
        setCartItems((prev) => [
            ...prev,
            { cartId: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, serviceId }
        ]);
    };

    const handleRemoveFromCart = (cartId) => {
        setCartItems((prev) => prev.filter((item) => item.cartId !== cartId));
    };

    const handleApplyManualCoords = () => {
        const parts = coordInputText.split(',').map((s) => parseFloat(s.trim()));
        if (
            parts.length === 2 &&
            !isNaN(parts[0]) &&
            !isNaN(parts[1]) &&
            parts[0] >= -90 &&
            parts[0] <= 90 &&
            parts[1] >= -180 &&
            parts[1] <= 180
        ) {
            setSelectedLat(+parts[0].toFixed(6));
            setSelectedLng(+parts[1].toFixed(6));
            triggerToast('Koordinat Diterapkan!', `Pin peta berpindah ke ${parts[0].toFixed(5)}, ${parts[1].toFixed(5)}`);
        } else {
            triggerToast(
                'Format Koordinat Salah',
                'Salin format angka dari Google Maps, contoh: -7.0558, 110.4412'
            );
        }
    };

    const handleUseCurrentGps = () => {
        if (!navigator.geolocation) {
            triggerToast('GPS Tidak Didukung', 'Browser Anda tidak mendukung fitur geolokasi otomatis.');
            return;
        }
        setGpsLoading(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const gpsLat = +pos.coords.latitude.toFixed(6);
                const gpsLng = +pos.coords.longitude.toFixed(6);
                setSelectedLat(gpsLat);
                setSelectedLng(gpsLng);
                if (!addressDetail.trim()) {
                    setAddressDetail(`Titik GPS Pelanggan (${gpsLat.toFixed(5)}, ${gpsLng.toFixed(5)})`);
                }
                setGpsLoading(false);
                triggerToast(
                    'Lokasi GPS Terkunci!',
                    'Pin peta otomatis diarahkan ke titik GPS Anda saat ini.'
                );
            },
            () => {
                setGpsLoading(false);
                triggerToast(
                    'Izin GPS Ditolak Browser',
                    'Silakan ketik alamat manual di kolom atas atau klik langsung di atas peta.'
                );
            },
            { enableHighAccuracy: true, timeout: 8000 }
        );
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!customerName.trim() || !phone.trim() || !addressDetail.trim()) {
            setFormError('Mohon isi Nama Lengkap, Nomor WhatsApp, dan Alamat Lengkap Anda.');
            return;
        }
        if (cartItems.length === 0) {
            setFormError('Keranjang layanan masih kosong. Pilih minimal 1 layanan laundry terlebih dahulu.');
            return;
        }
        setFormError('');

        const combinedFullAddress = landmarkNotes.trim()
            ? `${addressDetail.trim()} (Patokan: ${landmarkNotes.trim()})`
            : addressDetail.trim();

        const selectedSlot = PICKUP_SLOTS.find((s) => s.id === pickupSlotId) || PICKUP_SLOTS[0];
        const orderItemsPayload = cartItems.map((c, idx) => ({
            itemId: `itm-${Date.now()}-${idx}`,
            serviceId: c.serviceId,
            weightOrQty: 0,
            subtotal: 0
        }));

        onCreateOrder({
            customerName: customerName.trim(),
            phone: phone.trim(),
            address: combinedFullAddress,
            lat: selectedLat,
            lng: selectedLng,
            distanceKm: roadMetrics.distanceKm,
            pickupSlot: selectedSlot.shortLabel,
            items: orderItemsPayload,
            notes: notes.trim(),
        });

        onSaveCustomerAccount({
            customerName: customerName.trim(),
            phone: phone.trim(),
            address: addressDetail.trim(),
            landmarkNotes: landmarkNotes.trim(),
            lat: selectedLat,
            lng: selectedLng
        });

        setCartItems([{ cartId: `cart-reset-${Date.now()}`, serviceId: 'kl-setrika' }]);
        setNotes('');
        setMobileTab('status');
    };

    const handleSearchAddressOnMap = async () => {
        const query = addressDetail.trim();
        if (!query) {
            triggerToast('Alamat Kosong', 'Ketik nama jalan, kos, atau patokan terlebih dahulu.');
            return;
        }
        setIsSearchingAddress(true);
        try {
            const searchQuery = query.toLowerCase().includes('semarang') ? query : `${query}, Semarang`;
            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=4`
            );
            const results = await res.json();
            if (Array.isArray(results) && results.length > 0) {
                setSearchSuggestions(results);
                const first = results[0];
                setSelectedLat(+parseFloat(first.lat).toFixed(6));
                setSelectedLng(+parseFloat(first.lon).toFixed(6));
                triggerToast(
                    'Lokasi Ditemukan!',
                    'Pin peta dipindahkan. Geser peta bila perlu agar tepat di depan bangunan.'
                );
            } else {
                setSearchSuggestions([]);
                triggerToast(
                    'Jalan Tidak Ditemukan',
                    'Alamat manual tetap tersimpan! Silakan geser pin merah di peta ke area rumah Anda.'
                );
            }
        } catch (err) {
            triggerToast('Pencarian Selesai', 'Silakan geser pin merah di peta secara manual.');
        } finally {
            setIsSearchingAddress(false);
        }
    };

    const handleProofFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const compressedDataUrl = await compressImageDataUrl(file, 800, 0.65);
        if (compressedDataUrl) {
            setPaymentProofPreview(compressedDataUrl);
        }
    };

    const handleConfirmPaymentChoice = (order) => {
        const orderItems = getOrderItemsNormalized(order);
        const maxEstHours = Math.max(
            ...orderItems.map((itm) => getServiceById(itm.serviceId).estHours),
            24
        );
        const estText =
            maxEstHours === 4
                ? 'Hari Ini, +4 Jam dari sekarang'
                : maxEstHours === 24
                    ? 'Besok (24 Jam Selesai)'
                    : maxEstHours === 72
                        ? '3 Hari Kerja (72 Jam)'
                        : '2 Hari Kerja (48 Jam)';

        if (paymentMethodChoice === 'COD') {
            onUpdateOrder(order.id, (prev) => ({
                ...prev,
                isPaid: false,
                paymentMethod: 'COD',
                paymentProofNote: 'Bayar Tunai / COD saat cucian diantar',
                status: 'DIPROSES',
                productionStepIndex: 0,
                estimatedFinish: estText,
            }));

            setQrisModalOrder(null);
            setPaymentSenderName('');
            setPaymentProofPreview('');
            triggerToast(
                'Metode Tunai / COD Dikonfirmasi!',
                `Pesanan ${order.id} langsung dicuci. Pembayaran ${formatRupiah(order.totalPrice)} dilakukan saat cucian diantar kurir.`
            );
            return;
        }

        if (!paymentProofPreview && !paymentSenderName.trim()) {
            triggerToast(
                'Bukti Transfer Diperlukan',
                'Unggah screenshot bukti transfer QRIS atau isi nama pengirim rekening/e-wallet.'
            );
            return;
        }

        const proofNote = paymentSenderName.trim()
            ? `Transfer QRIS a.n. ${paymentSenderName.trim()}`
            : 'Bukti Transfer QRIS Diunggah Pelanggan';

        onUpdateOrder(order.id, (prev) => ({
            ...prev,
            isPaid: false,
            paymentMethod: 'QRIS',
            paymentProofNote: proofNote,
            paymentProofImage: paymentProofPreview || '',
            status: 'MENUNGGU_VERIFIKASI_BAYAR',
            estimatedFinish: estText,
        }));

        setQrisModalOrder(null);
        setPaymentSenderName('');
        setPaymentProofPreview('');
        triggerToast(
            'Bukti Transfer QRIS Terkirim!',
            `Admin Chesa Laundry sedang memverifikasi bukti pembayaran ${order.id} sebelum memulai pencucian.`
        );
    };

    const handleConfirmReceived = (order) => {
        onUpdateOrder(order.id, (prev) => ({
            ...prev,
            status: 'SELESAI',
        }));
        triggerToast(
            'Pesanan Selesai!',
            `Terima kasih telah menggunakan Chesa Laundry (${order.id}).`
        );
    };

    const handleTrackCodeSubmit = (e) => {
        e.preventDefault();
        const query = trackCodeInput.trim().toLowerCase();
        const last4 = trackPhoneLast4Input.replace(/[^0-9]/g, '').slice(-4);
        if (!query) return;
        if (last4.length !== 4) {
            triggerToast(
                'Verifikasi 4 Digit WA',
                'Masukkan 4 digit terakhir nomor WhatsApp pemesan untuk keamanan pelacakan.'
            );
            return;
        }

        const matched = allOrders.filter((ord) => {
            const ordPhone = (ord.phone || '').replace(/[^0-9]/g, '');
            const matchesIdOrPhone =
                ord.id.toLowerCase() === query || ordPhone === query.replace(/[^0-9]/g, '');
            const matchesLast4 = ordPhone.endsWith(last4);
            return matchesIdOrPhone && matchesLast4;
        });

        if (matched.length > 0) {
            matched.forEach((m) => onTrackExistingOrder(m.id));
            setTrackCodeInput('');
            setTrackPhoneLast4Input('');
            triggerToast(
                `${matched.length} Pesanan Terverifikasi!`,
                'Status cucian & tagihan QRIS Anda berhasil dimuat di layar ini.'
            );
        } else {
            triggerToast(
                'Pesanan Tidak Cocok',
                'Kode Order/Nomor WA atau 4 digit terakhir WA tidak sesuai data pesanan.'
            );
        }
    };

    const unpaidOrActiveCount = myOrders.filter((o) => o.status !== 'SELESAI').length;

    return (
        <div className="space-y-4">
            <div className="lg:hidden grid grid-cols-2 gap-1.5 bg-slate-200/80 p-1.5 rounded-2xl">
                <button
                    type="button"
                    onClick={() => setMobileTab('order')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${mobileTab === 'order'
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'text-slate-700 hover:bg-white/60'
                        }`}
                >
                    <ShoppingCart className="w-4 h-4" />
                    <span>1. Pesan Jemput</span>
                </button>
                <button
                    type="button"
                    onClick={() => setMobileTab('status')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${mobileTab === 'status'
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'text-slate-700 hover:bg-white/60'
                        }`}
                >
                    <QrCode className="w-4 h-4" />
                    <span>2. Pesanan & QRIS</span>
                    {unpaidOrActiveCount > 0 && (
                        <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-extrabold ${mobileTab === 'status' ? 'bg-amber-300 text-slate-900' : 'bg-rose-600 text-white'
                            }`}>
                            {unpaidOrActiveCount}
                        </span>
                    )}
                </button>
            </div>

            <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2 grid grid-cols-2 gap-2 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
                <button
                    type="button"
                    onClick={() => {
                        setMobileTab('order');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${mobileTab === 'order' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Pesan Laundry</span>
                </button>
                <button
                    type="button"
                    onClick={() => {
                        setMobileTab('status');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 relative ${mobileTab === 'status' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                >
                    <QrCode className="w-4 h-4" />
                    <span>Status & QRIS</span>
                    {unpaidOrActiveCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-rose-600 text-white font-extrabold">
                            {unpaidOrActiveCount}
                        </span>
                    )}
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className={`${mobileTab === 'order' ? 'block' : 'hidden'} lg:block lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden`}>
                    <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
                        {customerAccount ? (
                            <>
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 flex items-center justify-center font-extrabold text-xs shrink-0">
                                        {(customerAccount.customerName || 'P').charAt(0).toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-xs font-extrabold text-amber-300 truncate">
                                                {customerAccount.customerName}
                                            </span>
                                            <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                                Member Tersimpan
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-slate-300 truncate">
                                            {customerAccount.phone} • Alamat & pin peta terisi otomatis
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onSaveCustomerAccount({
                                                customerName,
                                                phone,
                                                address: addressDetail,
                                                landmarkNotes,
                                                lat: selectedLat,
                                                lng: selectedLng
                                            });
                                            triggerToast(
                                                'Profil & Alamat Diperbarui!',
                                                'Perubahan nama, alamat, dan titik pin Anda telah disimpan ke database.'
                                            );
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold"
                                    >
                                        Simpan Profil
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onLogoutCustomerAccount}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold"
                                    >
                                        Keluar
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-2 min-w-0">
                                    <User className="w-4 h-4 text-amber-300 shrink-0" />
                                    <p className="text-[11px] sm:text-xs text-slate-200">
                                        Masuk atau daftar member dengan <strong>No. WhatsApp</strong> agar riwayat & alamat tersimpan di database.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setModalAuthMode('login');
                                        setModalAuthError('');
                                        setShowAccountModal(true);
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shrink-0 transition-colors"
                                >
                                    Masuk / Daftar
                                </button>
                            </>
                        )}
                    </div>

                    <div className="bg-gradient-to-r from-sky-600 to-teal-600 p-4 sm:p-5 text-white">
                        <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-amber-300" />
                            <span>1. Formulir Jemput Cucian (Gratis Jemput Min. 3 Kg)</span>
                        </h2>
                        <p className="text-xs text-sky-100 mt-1">
                            {customerAccount
                                ? 'Data diri & alamat Anda sudah terisi otomatis. Tinggal pilih layanan & jadwal jemput!'
                                : 'Isi identitas sekali saja—sistem otomatis menyimpan profil Anda ke database untuk pesanan berikutnya.'}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
                        {formError && (
                            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{formError}</span>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Nama Lengkap Pelanggan *
                                </label>
                                <div className="relative">
                                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                    <input
                                        type="text"
                                        placeholder="Contoh: Nadia Putri"
                                        value={customerName}
                                        onChange={(e) => setCustomerName(e.target.value)}
                                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Nomor WhatsApp Aktif *
                                </label>
                                <div className="relative">
                                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                    <input
                                        type="tel"
                                        placeholder="Contoh: 081219608267"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                                    <MapPin className="w-4 h-4 text-rose-500" />
                                    <span>Titik Lokasi Penjemputan Kurir *</span>
                                </label>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={handleUseCurrentGps}
                                        disabled={gpsLoading}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-bold transition-colors"
                                    >
                                        <Crosshair className="w-3.5 h-3.5" />
                                        <span>{gpsLoading ? 'Mencari GPS...' : 'Lokasi Saya (GPS)'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowCoordBox((v) => !v)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-bold transition-colors"
                                    >
                                        <Navigation2 className="w-3 h-3 text-sky-600" />
                                        <span>{showCoordBox ? 'Tutup Koordinat' : 'Tempel Google Maps'}</span>
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <div className="relative flex-1">
                                        <input
                                            type="text"
                                            value={addressDetail}
                                            onChange={(e) => {
                                                setAddressDetail(e.target.value);
                                                setIsAddressManuallyEdited(true);
                                            }}
                                            placeholder="Ketik alamat lengkap / nama kos / nomor rumah..."
                                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                        />

                                        {searchSuggestions.length > 0 && (
                                            <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
                                                {searchSuggestions.map((item, sIdx) => (
                                                    <button
                                                        key={item.place_id || sIdx}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedLat(+parseFloat(item.lat).toFixed(6));
                                                            setSelectedLng(+parseFloat(item.lon).toFixed(6));
                                                            setAddressDetail(item.display_name.split(',').slice(0, 4).join(', '));
                                                            setIsAddressManuallyEdited(true);
                                                            setSearchSuggestions([]);
                                                        }}
                                                        className="w-full text-left px-3 py-2 text-xs hover:bg-sky-50 border-b border-slate-100 last:border-b-0 flex items-start gap-2"
                                                    >
                                                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                                                        <span className="line-clamp-2 text-slate-700">{item.display_name}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleSearchAddressOnMap}
                                        disabled={isSearchingAddress}
                                        className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0"
                                    >
                                        {isSearchingAddress ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <Search className="w-3.5 h-3.5" />
                                        )}
                                        <span>Cari di Peta</span>
                                    </button>
                                </div>

                                <input
                                    type="text"
                                    value={landmarkNotes}
                                    onChange={(e) => setLandmarkNotes(e.target.value)}
                                    placeholder="Patokan rumah/kos (Contoh: Pagar hitam depan warung, lantai 2 kamar 5)"
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                            </div>

                            {showCoordBox && (
                                <div className="p-3 rounded-xl bg-white border border-sky-200 space-y-2">
                                    <span className="text-[11px] font-bold text-slate-700 block">
                                        Tempel Angka Koordinat (Latitude, Longitude) dari Google Maps:
                                    </span>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={coordInputText}
                                            onChange={(e) => setCoordInputText(e.target.value)}
                                            placeholder="Contoh: -7.0558, 110.4412"
                                            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleApplyManualCoords}
                                            className="px-3 py-1.5 rounded-lg bg-slate-900 text-amber-300 text-xs font-bold"
                                        >
                                            Terapkan
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-1">
                                <span className="text-[11px] font-semibold text-slate-500 block">
                                    Atau lompat cepat ke area sekitar outlet:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                    {QUICK_PRESET_LOCATIONS.map((preset) => (
                                        <button
                                            key={preset.id}
                                            type="button"
                                            onClick={() => {
                                                setIsAddressManuallyEdited(true);
                                                setSelectedLat(preset.lat);
                                                setSelectedLng(preset.lng);
                                                setAddressDetail(preset.defaultAddress);
                                                setSearchSuggestions([]);
                                            }}
                                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-sky-50 text-slate-700 border border-slate-200 transition-colors"
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <CustomerInteractiveMap
                                selectedLat={selectedLat}
                                selectedLng={selectedLng}
                                onSelectCoords={(lat, lng) => {
                                    setSelectedLat(lat);
                                    setSelectedLng(lng);
                                }}
                                onReverseGeocodeResult={(autoAddr, fromManualDrag) => {
                                    if (fromManualDrag || !isAddressManuallyEdited || !addressDetail.trim()) {
                                        setAddressDetail(autoAddr);
                                        setIsAddressManuallyEdited(false);
                                    }
                                }}
                                onRoadMetricsChange={(metrics) => setRoadMetrics(metrics)}
                                onGpsClick={handleUseCurrentGps}
                                gpsLoading={gpsLoading}
                            />

                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 px-1">
                                <span>
                                    Jarak jalan raya dari Outlet Jl. Durian Raya No. 15A:{' '}
                                    <strong className="text-sky-700">
                                        {roadMetrics.distanceKm} km (±{roadMetrics.durationMin} menit kurir)
                                    </strong>
                                </span>
                                <span className="font-mono text-slate-500">
                                    Pin: {selectedLat.toFixed(5)}, {selectedLng.toFixed(5)}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <label className="block text-xs font-extrabold text-slate-800">
                                        Pilih & Tambahkan Layanan ke Keranjang *
                                    </label>
                                    <span className="text-[11px] text-slate-500">
                                        Bisa campur beberapa layanan sekaligus (misal: Baju Kiloan + Sprei / Bed Cover)
                                    </span>
                                </div>
                                <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                                    <button
                                        type="button"
                                        onClick={() => setServiceTab('kiloan')}
                                        className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${serviceTab === 'kiloan' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                    >
                                        Cuci Kiloan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setServiceTab('satuan')}
                                        className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${serviceTab === 'satuan' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                    >
                                        Cuci Satuan
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {SERVICE_CATALOG[serviceTab].map((service) => {
                                    const countInCart = cartItems.filter((c) => c.serviceId === service.id).length;
                                    return (
                                        <div
                                            key={service.id}
                                            onClick={() => handleAddToCart(service.id)}
                                            className={`cursor-pointer p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${countInCart > 0
                                                    ? 'bg-sky-50/70 border-sky-400 shadow-sm'
                                                    : 'bg-white border-slate-200 hover:border-sky-300'
                                                }`}
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="text-xs font-extrabold text-slate-900">{service.name}</span>
                                                    {service.badge && (
                                                        <span className="px-1.5 py-0.5 text-[9px] font-bold bg-sky-600 text-white rounded">
                                                            {service.badge}
                                                        </span>
                                                    )}
                                                    {countInCart > 0 && (
                                                        <span className="px-1.5 py-0.5 text-[10px] font-extrabold bg-amber-300 text-amber-950 rounded-full">
                                                            {countInCart}x di keranjang
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[11px] text-slate-500 block mt-0.5">
                                                    {formatRupiah(service.price)}/{service.unit} • ±{service.estHours} Jam
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleAddToCart(service.id);
                                                }}
                                                className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold flex items-center gap-1 shrink-0"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                                <span>Tambah</span>
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="p-4 rounded-2xl bg-amber-50/80 border-2 border-amber-300 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                                        <ShoppingCart className="w-4 h-4 text-amber-700" />
                                        <span>Keranjang Cucian Anda ({cartItems.length} Item Layanan)</span>
                                    </span>
                                    {cartItems.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setCartItems([])}
                                            className="text-[11px] font-bold text-rose-600 hover:underline"
                                        >
                                            Kosongkan
                                        </button>
                                    )}
                                </div>

                                {cartItems.length === 0 ? (
                                    <p className="text-xs text-amber-800 py-2 text-center bg-white/70 rounded-xl border border-dashed border-amber-300">
                                        Keranjang kosong. Klik <strong>"+ Tambah"</strong> pada layanan di atas (bisa pilih lebih dari 1).
                                    </p>
                                ) : (
                                    <div className="space-y-1.5">
                                        {cartItems.map((item, idx) => {
                                            const srv = getServiceById(item.serviceId);
                                            return (
                                                <div
                                                    key={item.cartId}
                                                    className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-amber-200 text-xs"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span className="w-5 h-5 rounded-full bg-amber-200 text-amber-950 font-extrabold text-[10px] flex items-center justify-center">
                                                            {idx + 1}
                                                        </span>
                                                        <div>
                                                            <span className="font-extrabold text-slate-900">{srv.name}</span>
                                                            <span className="text-[11px] text-slate-500 ml-1.5">
                                                                ({formatRupiah(srv.price)}/{srv.unit})
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveFromCart(item.cartId)}
                                                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg"
                                                        title="Hapus item ini"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                                <p className="text-[11px] text-amber-900">
                                    *Setiap item dalam keranjang akan ditimbang/dihitung terpisah oleh admin di outlet agar harganya akurat.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                                <CalendarClock className="w-4 h-4 text-sky-600" />
                                <span>Pilih Jadwal Penjemputan Kurir *</span>
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {PICKUP_SLOTS.map((slot) => {
                                    const active = pickupSlotId === slot.id;
                                    return (
                                        <button
                                            key={slot.id}
                                            type="button"
                                            onClick={() => setPickupSlotId(slot.id)}
                                            className={`p-3 rounded-xl border text-left transition-all ${active
                                                    ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                                                    : 'bg-white text-slate-800 border-slate-200 hover:border-sky-300'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-extrabold">{slot.label}</span>
                                                {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                                            </div>
                                            <span className={`text-[11px] block mt-0.5 ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                                                {slot.desc}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Catatan Khusus Pakaian (Opsional)
                            </label>
                            <input
                                type="text"
                                placeholder="Contoh: Pisahkan baju putih, sprei dimasukkan plastik biru"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                        </div>

                        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <p className="text-[11px] text-slate-500">
                                *Penimbangan dilakukan di outlet Jl. Durian Raya No. 15A agar akurat.
                            </p>
                            <button
                                type="submit"
                                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm shadow-md shadow-sky-200 flex items-center justify-center gap-2 transition-all"
                            >
                                <span>Kirim Pesanan Penjemputan</span>
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </form>
                </div>

                {/* RIGHT COLUMN: STATUS PESANAN PRIBADI PELANGGAN, QRIS & KOMUNIKASI */}
                <div className={`${mobileTab === 'status' ? 'block' : 'hidden'} lg:block lg:col-span-5 space-y-4`}>
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                                <Bell className="w-4 h-4 text-sky-600" />
                                <span>2. Pesanan Saya, Chat & Pembayaran</span>
                            </h3>
                            <span className="text-[11px] font-bold text-slate-500">
                                {myOrders.length} Pesanan Anda
                            </span>
                        </div>

                        <form onSubmit={handleTrackCodeSubmit} className="space-y-2">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="Kode Order (ORD-...) atau No. WA..."
                                    value={trackCodeInput}
                                    onChange={(e) => setTrackCodeInput(e.target.value)}
                                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={4}
                                    placeholder="4 Digit Akhir WA"
                                    value={trackPhoneLast4Input}
                                    onChange={(e) => setTrackPhoneLast4Input(e.target.value)}
                                    className="w-32 px-2.5 py-2 rounded-xl border border-slate-300 text-xs text-center font-bold focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-extrabold"
                            >
                                Verifikasi & Lacak Pesanan Saya
                            </button>
                        </form>
                    </div>

                    {myOrders.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center space-y-2">
                            <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
                                <Shirt className="w-5 h-5" />
                            </div>
                            <h4 className="text-sm font-extrabold text-slate-800">
                                Belum Ada Pesanan Aktif di Perangkat Ini
                            </h4>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Buat pesanan jemput di formulir sebelah kiri, atau masukkan <strong>Kode Order / Nomor WhatsApp</strong> pada kolom lacak di atas untuk memantau cucian Anda.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {myOrders.map((order) => {
                                const orderItems = getOrderItemsNormalized(order);
                                const statusCfg = getStatusBadgeConfig(order.status);
                                const msgCount = (chatsByOrder[order.id] || []).length;

                                return (
                                    <div
                                        key={order.id}
                                        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3.5"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-xs font-extrabold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                                                        {order.id}
                                                    </span>
                                                    <span className="text-[11px] text-slate-400">{order.createdAt}</span>
                                                </div>
                                                <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                                                    {order.customerName}
                                                </h4>
                                                <p className="text-xs text-slate-500 flex items-start gap-1 mt-0.5">
                                                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                                                    <span>{order.address}</span>
                                                </p>
                                            </div>
                                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5 shrink-0 ${statusCfg.color}`}>
                                                <span className={`w-2 h-2 rounded-full ${statusCfg.dot}`} />
                                                {statusCfg.label}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => setChatOrderId(order.id)}
                                                className="py-2 px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                                            >
                                                <MessageCircle className="w-3.5 h-3.5 text-sky-600" />
                                                <span>Chat ({msgCount})</span>
                                            </button>
                                            <a
                                                href={`tel:${OUTLET_INFO.phoneRaw}`}
                                                className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                                            >
                                                <Phone className="w-3.5 h-3.5 text-slate-700" />
                                                <span>Telepon</span>
                                            </a>
                                            <a
                                                href={`https://wa.me/${OUTLET_INFO.whatsappNumber}?text=${encodeURIComponent(
                                                    `Halo Admin Chesa Laundry, saya ${order.customerName} (Kode Order: ${order.id}).`
                                                )}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="py-2 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                                            >
                                                <span>WhatsApp</span>
                                            </a>
                                        </div>

                                        <div className="space-y-1.5 pt-1 border-t border-slate-100">
                                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                                                <span>Rincian Keranjang ({orderItems.length} Layanan):</span>
                                                {order.pickupSlot && (
                                                    <span className="font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">
                                                        🕒 {order.pickupSlot}
                                                    </span>
                                                )}
                                            </div>
                                            {orderItems.map((itm, idx) => {
                                                const srv = getServiceById(itm.serviceId);
                                                return (
                                                    <div
                                                        key={itm.itemId || idx}
                                                        className="flex items-center justify-between text-xs bg-slate-50 px-2.5 py-1.5 rounded-lg"
                                                    >
                                                        <span className="font-bold text-slate-800">
                                                            {idx + 1}. {srv.name}
                                                        </span>
                                                        <span className="text-slate-600 font-semibold">
                                                            {itm.weightOrQty > 0
                                                                ? `${itm.weightOrQty} ${srv.unit} • ${formatRupiah(itm.subtotal)}`
                                                                : `Menunggu timbang (${formatRupiah(srv.price)}/${srv.unit})`}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {order.weighingPhotoUrl && (
                                            <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 text-xs text-indigo-900">
                                                    <Camera className="w-4 h-4 text-indigo-600 shrink-0" />
                                                    <span className="font-bold">Foto Bukti Timbangan Digital Tersedia</span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setWeighingPhotoModalUrl(order.weighingPhotoUrl)}
                                                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-extrabold shrink-0"
                                                >
                                                    Lihat Foto
                                                </button>
                                            </div>
                                        )}

                                        {order.notes && (
                                            <p className="text-[11px] text-slate-500 italic bg-slate-50 px-2.5 py-1.5 rounded-lg">
                                                Catatan: "{order.notes}"
                                            </p>
                                        )}

                                        {order.status === 'MENUNGGU_BAYAR' && !order.isPaid && (
                                            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-rose-900">
                                                        Total Tagihan Hasil Timbangan:
                                                    </span>
                                                    <span className="text-base font-extrabold text-rose-600">
                                                        {formatRupiah(order.totalPrice)}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setPaymentMethodChoice('QRIS');
                                                        setPaymentSenderName('');
                                                        setPaymentProofPreview('');
                                                        setQrisModalOrder(order);
                                                    }}
                                                    className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-all"
                                                >
                                                    <QrCode className="w-4 h-4" />
                                                    <span>Pilih Pembayaran QRIS / COD ({formatRupiah(order.totalPrice)})</span>
                                                </button>
                                            </div>
                                        )}

                                        {order.status === 'MENUNGGU_VERIFIKASI_BAYAR' && (
                                            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-1.5">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-extrabold text-amber-950 flex items-center gap-1.5">
                                                        <Clock className="w-4 h-4 text-amber-600 animate-spin" />
                                                        <span>Menunggu Verifikasi Pembayaran Admin</span>
                                                    </span>
                                                    <span className="font-extrabold text-amber-900">
                                                        {formatRupiah(order.totalPrice)}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-amber-800">
                                                    {order.paymentProofNote || 'Bukti transfer QRIS Anda sudah terkirim.'} Proses pencucian akan segera dimulai setelah admin mengonfirmasi.
                                                </p>
                                            </div>
                                        )}

                                        {(order.status === 'DIPROSES' ||
                                            order.status === 'SELESAI_DIANTAR' ||
                                            order.status === 'SELESAI') && (
                                                <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2.5">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className="font-bold text-sky-900 flex items-center gap-1">
                                                            <Clock className="w-3.5 h-3.5 text-sky-600" />
                                                            <span>Estimasi Selesai:</span>
                                                        </span>
                                                        <span className="font-extrabold text-sky-700">
                                                            {order.estimatedFinish || '48 Jam'}
                                                        </span>
                                                    </div>

                                                    <div className="grid grid-cols-5 gap-1">
                                                        {PRODUCTION_STAGES.map((stage, idx) => {
                                                            const done =
                                                                order.status === 'SELESAI_DIANTAR' ||
                                                                order.status === 'SELESAI' ||
                                                                idx < order.productionStepIndex;
                                                            const active =
                                                                order.status === 'DIPROSES' && idx === order.productionStepIndex;
                                                            return (
                                                                <div
                                                                    key={stage.key}
                                                                    className={`py-1 px-1 rounded text-center text-[10px] font-bold border ${active
                                                                            ? 'bg-sky-600 text-white border-sky-700'
                                                                            : done
                                                                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                                                                : 'bg-white text-slate-400 border-slate-200'
                                                                        }`}
                                                                >
                                                                    {stage.key}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>

                                                    <div className="flex items-center justify-between gap-2 pt-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setReceiptModalOrder(order)}
                                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 hover:text-sky-700 underline"
                                                        >
                                                            <FileText className="w-3.5 h-3.5" />
                                                            <span>Lihat Nota Digital</span>
                                                        </button>

                                                        {order.status === 'SELESAI_DIANTAR' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleConfirmReceived(order)}
                                                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold flex items-center gap-1"
                                                            >
                                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                                <span>Konfirmasi Cucian Diterima</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {activeChatOrder && (
                <OrderChatModal
                    order={activeChatOrder}
                    viewerRole="customer"
                    viewerName={customerAccount?.customerName || activeChatOrder.customerName}
                    messages={chatsByOrder[activeChatOrder.id] || []}
                    onSendMessage={onSendChatMessage}
                    onClose={() => setChatOrderId(null)}
                />
            )}

            {showAccountModal && (
                <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2.5">
                                <ChesaLaundryLogo className="w-10 h-10 shrink-0 rounded-xl" />
                                <div>
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-600">
                                        Database Akun Pelanggan
                                    </span>
                                    <h3 className="text-base font-extrabold text-slate-900">
                                        {modalAuthMode === 'login' ? 'Masuk Akun Member' : 'Daftar Member Baru'}
                                    </h3>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowAccountModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-xs"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                            <button
                                type="button"
                                onClick={() => {
                                    setModalAuthMode('login');
                                    setModalAuthError('');
                                }}
                                className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold ${modalAuthMode === 'login' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
                                    }`}
                            >
                                Masuk
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setModalAuthMode('register');
                                    setModalAuthError('');
                                }}
                                className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold ${modalAuthMode === 'register' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
                                    }`}
                            >
                                Daftar Baru
                            </button>
                        </div>

                        {modalAuthError && (
                            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                                {modalAuthError}
                            </div>
                        )}

                        <form onSubmit={handleAccountFormSubmit} className="space-y-3">
                            {modalAuthMode === 'register' && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Nama Lengkap *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: Nadia Putri"
                                        value={authNameInput}
                                        onChange={(e) => setAuthNameInput(e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Nomor WhatsApp *
                                </label>
                                <input
                                    type="tel"
                                    required
                                    placeholder="Contoh: 081219608267"
                                    value={authPhoneInput}
                                    onChange={(e) => setAuthPhoneInput(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    PIN 4 Digit (Opsional)
                                </label>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={4}
                                    placeholder="••••"
                                    value={authPinInput}
                                    onChange={(e) => setAuthPinInput(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoggingInAccount}
                                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2"
                            >
                                {isLoggingInAccount ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Memproses Database...</span>
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>
                                            {modalAuthMode === 'login'
                                                ? 'Masuk & Sinkronkan Data'
                                                : 'Simpan Akun Baru'}
                                        </span>
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {qrisModalOrder && (
                <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 max-h-[94vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2.5">
                                <ChesaLaundryLogo className="w-10 h-10 shrink-0 rounded-xl" />
                                <div>
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                                        Pembayaran Tagihan Cucian
                                    </span>
                                    <h3 className="text-base font-extrabold text-slate-900">CHESA LAUNDRY - SMRG</h3>
                                    <p className="text-[11px] font-mono text-slate-500">Order {qrisModalOrder.id}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setQrisModalOrder(null)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-xs"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-2.5 rounded-2xl bg-sky-50 border border-sky-200 text-center">
                            <span className="text-[11px] font-bold text-sky-800 block">Nominal Tagihan:</span>
                            <span className="text-2xl font-extrabold text-slate-900">
                                {formatRupiah(qrisModalOrder.totalPrice)}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                            <button
                                type="button"
                                onClick={() => setPaymentMethodChoice('QRIS')}
                                className={`py-2 px-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${paymentMethodChoice === 'QRIS'
                                        ? 'bg-rose-600 text-white shadow-sm'
                                        : 'text-slate-700 hover:bg-white'
                                    }`}
                            >
                                <QrCode className="w-3.5 h-3.5" />
                                <span>Transfer QRIS</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMethodChoice('COD')}
                                className={`py-2 px-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${paymentMethodChoice === 'COD'
                                        ? 'bg-emerald-600 text-white shadow-sm'
                                        : 'text-slate-700 hover:bg-white'
                                    }`}
                            >
                                <Banknote className="w-3.5 h-3.5" />
                                <span>Tunai / COD</span>
                            </button>
                        </div>

                        {paymentMethodChoice === 'QRIS' ? (
                            <div className="space-y-3">
                                {customQrisImage ? (
                                    <div className="w-full p-3 bg-white rounded-2xl border-2 border-slate-300 shadow-sm flex flex-col items-center space-y-2">
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                            Poster QRIS Resmi Outlet
                                        </span>
                                        <img
                                            src={customQrisImage}
                                            alt="Poster QRIS Resmi Chesa Laundry"
                                            className="w-full max-h-[340px] object-contain rounded-xl"
                                        />
                                        <a
                                            href={customQrisImage}
                                            download={`QRIS_Chesa_Laundry_${qrisModalOrder.id}.jpg`}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-[11px] font-extrabold transition-colors"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            <span>Simpan Gambar QRIS ke Galeri HP</span>
                                        </a>
                                    </div>
                                ) : (
                                    <div className="w-full p-3.5 bg-white rounded-2xl border-2 border-slate-300 shadow-sm flex flex-col items-center text-center">
                                        <div className="w-full flex items-center justify-between mb-1.5 pb-1 border-b border-slate-100">
                                            <span className="text-sm font-black tracking-tighter text-slate-900">QRIS</span>
                                            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-extrabold">
                                                GPN • NMID ID1023286274924
                                            </span>
                                        </div>

                                        <p className="text-xs font-extrabold text-slate-900">CHESA LAUNDRY - SMRG</p>
                                        <p className="text-[10px] font-bold text-emerald-700 mb-2">
                                            Nominal Otomatis: {formatRupiah(qrisModalOrder.totalPrice)}
                                        </p>

                                        <div className="w-full max-w-[230px] aspect-square bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-center">
                                            <img
                                                src={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&ecc=M&margin=16&data=${encodeURIComponent(
                                                    buildDynamicQrisPayload(qrisModalOrder.totalPrice)
                                                )}`}
                                                alt="QRIS CHESA LAUNDRY - SMRG"
                                                className="w-full h-full object-contain"
                                            />
                                        </div>
                                    </div>
                                )}

                                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                                    <label className="block text-[11px] font-extrabold text-slate-800">
                                        Konfirmasi Bukti Transfer QRIS:
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Nama Pemilik Rekening / E-Wallet Pengirim..."
                                        value={paymentSenderName}
                                        onChange={(e) => setPaymentSenderName(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                    <label className="cursor-pointer flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-sky-50 border border-dashed border-sky-400 text-sky-700 text-xs font-bold">
                                        <ImageIcon className="w-4 h-4" />
                                        <span>{paymentProofPreview ? 'Ganti Foto Bukti Transfer' : 'Upload Screenshot Bukti Transfer'}</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleProofFileChange}
                                            className="hidden"
                                        />
                                    </label>
                                    {paymentProofPreview && (
                                        <img
                                            src={paymentProofPreview}
                                            alt="Preview Bukti Transfer"
                                            className="w-full max-h-32 object-contain rounded-xl border border-slate-200 bg-white"
                                        />
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-950">
                                <p className="font-extrabold flex items-center gap-1.5">
                                    <Banknote className="w-4 h-4 text-emerald-600" />
                                    <span>Pembayaran Tunai / COD di Tempat</span>
                                </p>
                                <p className="text-[11px] text-emerald-800 leading-relaxed">
                                    Pesanan Anda akan langsung diproses dicuci sekarang. Siapkan uang tunai sebesar{' '}
                                    <strong>{formatRupiah(qrisModalOrder.totalPrice)}</strong> saat kurir mengantar cucian bersih ke alamat Anda.
                                </p>
                            </div>
                        )}

                        <button
                            onClick={() => handleConfirmPaymentChoice(qrisModalOrder)}
                            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md shadow-emerald-200 flex items-center justify-center gap-2 transition-all"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                                {paymentMethodChoice === 'QRIS'
                                    ? 'Kirim Bukti Transfer QRIS'
                                    : 'Konfirmasi Bayar Tunai / COD'}
                            </span>
                        </button>
                    </div>
                </div>
            )}

            {weighingPhotoModalUrl && (
                <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-extrabold text-slate-900">Foto Bukti Timbangan Digital</h3>
                            <button
                                onClick={() => setWeighingPhotoModalUrl(null)}
                                className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 text-xs font-bold"
                            >
                                ✕
                            </button>
                        </div>
                        <img
                            src={weighingPhotoModalUrl}
                            alt="Bukti Timbangan"
                            className="w-full max-h-80 object-contain rounded-2xl border border-slate-200 bg-slate-50"
                        />
                        <button
                            onClick={() => setWeighingPhotoModalUrl(null)}
                            className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                        >
                            Tutup Foto
                        </button>
                    </div>
                </div>
            )}

            {receiptModalOrder && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                        <div className="text-center border-b border-dashed border-slate-300 pb-3 flex flex-col items-center">
                            <ChesaLaundryLogo className="w-12 h-12 mb-1.5 rounded-2xl" />
                            <h3 className="text-base font-extrabold text-slate-900">NOTA DIGITAL CHESA LAUNDRY</h3>
                            <p className="text-[11px] text-slate-500">{OUTLET_INFO.address}</p>
                            <p className="text-[10px] text-slate-400">Telp/WA: {OUTLET_INFO.phoneDisplay}</p>
                        </div>

                        <div className="space-y-1.5 text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-500">No. Order:</span>
                                <span className="font-bold text-slate-900">{receiptModalOrder.id}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Pelanggan:</span>
                                <span className="font-bold text-slate-900">{receiptModalOrder.customerName}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Metode Bayar:</span>
                                <span className="font-bold text-slate-900">
                                    {receiptModalOrder.paymentMethod || 'QRIS'} ({receiptModalOrder.isPaid ? 'LUNAS' : 'TAGIHAN COD'})
                                </span>
                            </div>
                            <div className="pt-1 border-t border-slate-100 space-y-1">
                                <span className="text-slate-500 block font-semibold">Rincian Item Cucian:</span>
                                {getOrderItemsNormalized(receiptModalOrder).map((itm, idx) => {
                                    const srv = getServiceById(itm.serviceId);
                                    return (
                                        <div key={itm.itemId || idx} className="flex justify-between text-slate-800">
                                            <span>
                                                {srv.name} ({itm.weightOrQty} {srv.unit})
                                            </span>
                                            <span className="font-bold">{formatRupiah(itm.subtotal)}</span>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="flex justify-between pt-2 border-t border-dashed border-slate-300 text-sm">
                                <span className="font-extrabold text-slate-800">
                                    {receiptModalOrder.isPaid
                                        ? `TOTAL LUNAS (${receiptModalOrder.paymentMethod || 'QRIS'}):`
                                        : 'TOTAL TAGIHAN (COD):'}
                                </span>
                                <span className={`font-extrabold ${receiptModalOrder.isPaid ? 'text-emerald-600' : 'text-amber-600'}`}>
                                    {formatRupiah(receiptModalOrder.totalPrice)}
                                </span>
                            </div>
                        </div>

                        <div className="flex gap-2 pt-2">
                            <button
                                onClick={() => window.print()}
                                className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Cetak / PDF</span>
                            </button>
                            <button
                                onClick={() => setReceiptModalOrder(null)}
                                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ==========================================
// 2. DASHBOARD PEMILIK LAUNDRY (ADMIN & KURIR)
// ==========================================
function AdminDashboardView({
    orders,
    customersList,
    chatsByOrder,
    manualIncomes,
    expensesList,
    customQrisImage,
    onSaveCustomQrisImage,
    onChangeAdminPin,
    onSendChatMessage,
    onAddManualIncome,
    onDeleteManualIncome,
    onAddExpense,
    onDeleteExpense,
    onUpdateOrder,
    triggerToast
}) {
    const [adminSection, setAdminSection] = useState('operations'); // 'operations' | 'finance' | 'customers' | 'webchat' | 'settings'
    const [newPinDraft, setNewPinDraft] = useState('');
    const [confirmPinDraft, setConfirmPinDraft] = useState('');
    const [weightInputs, setWeightInputs] = useState({});
    const [weighingPhotoInputs, setWeighingPhotoInputs] = useState({});
    const [adminChatOrderId, setAdminChatOrderId] = useState(null);
    const [selectedWebChatThreadId, setSelectedWebChatThreadId] = useState(null);
    const [adminWebChatDraft, setAdminWebChatDraft] = useState('');
    const [previewProofImage, setPreviewProofImage] = useState(null);

    const [reportPeriod, setReportPeriod] = useState('daily');
    const [selectedDay, setSelectedDay] = useState(() => getTodayDateISO());
    const [selectedMonth, setSelectedMonth] = useState(() => getTodayDateISO().slice(0, 7));
    const [selectedYear, setSelectedYear] = useState(() => getTodayDateISO().slice(0, 4));
    const [manualCustName, setManualCustName] = useState('');
    const [manualDesc, setManualDesc] = useState('');
    const [manualAmount, setManualAmount] = useState('');
    const [manualMethod, setManualMethod] = useState('TUNAI');
    const [manualDate, setManualDate] = useState(() => getTodayDateISO());

    const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
    const [expDesc, setExpDesc] = useState('');
    const [expAmount, setExpAmount] = useState('');
    const [expDate, setExpDate] = useState(() => getTodayDateISO());

    const adminActiveChatOrder = useMemo(
        () => orders.find((o) => o.id === adminChatOrderId) || null,
        [orders, adminChatOrderId]
    );

    const allCustomersMerged = useMemo(() => {
        const map = new Map();
        customersList.forEach((c) => {
            if (c.normalizedPhone) {
                map.set(c.normalizedPhone, c);
            }
        });
        orders.forEach((o) => {
            const norm = (o.phone || '').replace(/[^0-9]/g, '');
            if (norm && !map.has(norm)) {
                map.set(norm, {
                    normalizedPhone: norm,
                    phone: o.phone,
                    customerName: o.customerName || 'Pelanggan Order',
                    address: o.address || '',
                    landmarkNotes: '',
                    lat: o.lat,
                    lng: o.lng,
                    registeredDate: o.createdDateISO || getTodayDateISO(),
                    updatedAt: o.createdTimestamp || 0
                });
            }
        });
        return Array.from(map.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }, [customersList, orders]);

    const webChatThreads = useMemo(() => {
        const entries = Object.entries(chatsByOrder || {}).filter(
            ([key, msgs]) => key.startsWith('CS-') && Array.isArray(msgs) && msgs.length > 0
        );
        return entries.map(([threadId, msgs]) => {
            const lastMsg = msgs[msgs.length - 1];
            const firstCustMsg = msgs.find((m) => m.senderRole === 'customer');
            const phonePart = threadId.replace('CS-', '');
            const custRecord = allCustomersMerged.find((c) => c.normalizedPhone === phonePart);
            return {
                threadId,
                customerName: custRecord?.customerName || firstCustMsg?.senderName || 'Pengunjung Website',
                phone: custRecord?.phone || (phonePart === 'GUEST' ? 'Tamu Website' : phonePart),
                messages: msgs,
                lastMessage: lastMsg
            };
        });
    }, [chatsByOrder, allCustomersMerged]);

    const activeWebChatThread = useMemo(() => {
        if (webChatThreads.length === 0) return null;
        return (
            webChatThreads.find((t) => t.threadId === selectedWebChatThreadId) || webChatThreads[0]
        );
    }, [webChatThreads, selectedWebChatThreadId]);

    const allIncomeRecords = useMemo(() => {
        const fromOrders = orders
            .filter((o) => o.isPaid && o.totalPrice > 0)
            .map((o) => {
                const itemsSummary = getOrderItemsNormalized(o)
                    .map((itm) => `${getServiceById(itm.serviceId).name} (${itm.weightOrQty} ${getServiceById(itm.serviceId).unit})`)
                    .join(', ');
                return {
                    id: o.id,
                    source: 'ORDER_ONLINE',
                    customerName: o.customerName,
                    description: itemsSummary || 'Pesanan Antar-Jemput',
                    amount: o.totalPrice,
                    paymentMethod: o.paymentMethod || 'QRIS',
                    dateISO: o.paidDateISO || o.createdDateISO || getTodayDateISO()
                };
            });

        const fromManual = manualIncomes.map((m) => ({
            id: m.id,
            source: 'MANUAL_OUTLET',
            customerName: m.customerName,
            description: m.description,
            amount: m.amount,
            paymentMethod: m.paymentMethod || 'TUNAI',
            dateISO: m.dateISO || getTodayDateISO()
        }));

        return [...fromOrders, ...fromManual].sort((a, b) =>
            (b.dateISO || '').localeCompare(a.dateISO || '')
        );
    }, [orders, manualIncomes]);

    const filteredIncomeRecords = useMemo(() => {
        return allIncomeRecords.filter((rec) => {
            const d = rec.dateISO || '';
            if (reportPeriod === 'daily') return d === selectedDay;
            if (reportPeriod === 'monthly') return d.startsWith(selectedMonth);
            if (reportPeriod === 'yearly') return d.startsWith(selectedYear);
            return true;
        });
    }, [allIncomeRecords, reportPeriod, selectedDay, selectedMonth, selectedYear]);

    const filteredExpenseRecords = useMemo(() => {
        return expensesList.filter((exp) => {
            const d = exp.dateISO || '';
            if (reportPeriod === 'daily') return d === selectedDay;
            if (reportPeriod === 'monthly') return d.startsWith(selectedMonth);
            if (reportPeriod === 'yearly') return d.startsWith(selectedYear);
            return true;
        });
    }, [expensesList, reportPeriod, selectedDay, selectedMonth, selectedYear]);

    const financeSummary = useMemo(() => {
        const total = filteredIncomeRecords.reduce((sum, r) => sum + (r.amount || 0), 0);
        const totalQris = filteredIncomeRecords
            .filter((r) => r.paymentMethod === 'QRIS')
            .reduce((sum, r) => sum + (r.amount || 0), 0);
        const totalTunai = filteredIncomeRecords
            .filter((r) => r.paymentMethod !== 'QRIS')
            .reduce((sum, r) => sum + (r.amount || 0), 0);
        const totalExpense = filteredExpenseRecords.reduce((sum, e) => sum + (e.amount || 0), 0);
        const netProfit = total - totalExpense;
        return {
            total,
            totalQris,
            totalTunai,
            totalExpense,
            netProfit,
            count: filteredIncomeRecords.length
        };
    }, [filteredIncomeRecords, filteredExpenseRecords]);

    const incomeChartData = useMemo(() => {
        if (reportPeriod === 'daily') {
            const days = [];
            const baseDate = selectedDay ? new Date(`${selectedDay}T00:00:00`) : new Date();
            for (let i = 6; i >= 0; i--) {
                const d = new Date(baseDate);
                d.setDate(baseDate.getDate() - i);
                const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
                    d.getDate()
                ).padStart(2, '0')}`;
                const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
                const dayRecs = allIncomeRecords.filter((r) => r.dateISO === iso);
                const dayExps = expensesList.filter((e) => e.dateISO === iso);
                days.push({
                    name: label,
                    QRIS: dayRecs
                        .filter((r) => r.paymentMethod === 'QRIS')
                        .reduce((s, r) => s + (r.amount || 0), 0),
                    Tunai: dayRecs
                        .filter((r) => r.paymentMethod !== 'QRIS')
                        .reduce((s, r) => s + (r.amount || 0), 0),
                    Pengeluaran: dayExps.reduce((s, e) => s + (e.amount || 0), 0)
                });
            }
            return days;
        }

        if (reportPeriod === 'monthly') {
            const monthNames = [
                'Jan',
                'Feb',
                'Mar',
                'Apr',
                'Mei',
                'Jun',
                'Jul',
                'Agu',
                'Sep',
                'Okt',
                'Nov',
                'Des'
            ];
            return monthNames.map((mName, idx) => {
                const monthPrefix = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
                const mRecs = allIncomeRecords.filter((r) => (r.dateISO || '').startsWith(monthPrefix));
                const mExps = expensesList.filter((e) => (e.dateISO || '').startsWith(monthPrefix));
                return {
                    name: mName,
                    QRIS: mRecs
                        .filter((r) => r.paymentMethod === 'QRIS')
                        .reduce((s, r) => s + (r.amount || 0), 0),
                    Tunai: mRecs
                        .filter((r) => r.paymentMethod !== 'QRIS')
                        .reduce((s, r) => s + (r.amount || 0), 0),
                    Pengeluaran: mExps.reduce((s, e) => s + (e.amount || 0), 0)
                };
            });
        }

        const baseYear = parseInt(selectedYear, 10) || new Date().getFullYear();
        return [baseYear - 2, baseYear - 1, baseYear].map((yr) => {
            const yrStr = String(yr);
            const yRecs = allIncomeRecords.filter((r) => (r.dateISO || '').startsWith(yrStr));
            const yExps = expensesList.filter((e) => (e.dateISO || '').startsWith(yrStr));
            return {
                name: yrStr,
                QRIS: yRecs
                    .filter((r) => r.paymentMethod === 'QRIS')
                    .reduce((s, r) => s + (r.amount || 0), 0),
                Tunai: yRecs
                    .filter((r) => r.paymentMethod !== 'QRIS')
                    .reduce((s, r) => s + (r.amount || 0), 0),
                Pengeluaran: yExps.reduce((s, e) => s + (e.amount || 0), 0)
            };
        });
    }, [allIncomeRecords, expensesList, reportPeriod, selectedDay, selectedYear]);

    const kpi = useMemo(() => {
        const activeOrders = orders.filter((o) => o.status !== 'SELESAI').length;
        const needPickup = orders.filter((o) => o.status === 'MENUNGGU_JEMPUT' || o.status === 'DIJEMPUT').length;
        const needWeighOrPay = orders.filter(
            (o) =>
                o.status === 'SIAP_TIMBANG' ||
                o.status === 'MENUNGGU_BAYAR' ||
                o.status === 'MENUNGGU_VERIFIKASI_BAYAR'
        ).length;
        const revenue = allIncomeRecords.reduce((sum, r) => sum + (r.amount || 0), 0);

        return { activeOrders, needPickup, needWeighOrPay, revenue };
    }, [orders, allIncomeRecords]);

    const optimizedRoute = useMemo(() => {
        const rawPickups = orders.filter(
            (o) => o.status === 'MENUNGGU_JEMPUT' || o.status === 'DIJEMPUT'
        );
        return optimizePickupRoute(rawPickups);
    }, [orders]);

    const deliveryOrders = useMemo(() => {
        return orders.filter((o) => o.status === 'SELESAI_DIANTAR');
    }, [orders]);

    const returnLeg = useMemo(() => {
        if (optimizedRoute.length === 0) return { km: 0, eta: 0 };
        const lastStop = optimizedRoute[optimizedRoute.length - 1];
        const km = Math.max(0.4, calcHaversineKm(lastStop.lat, lastStop.lng, OUTLET_INFO.lat, OUTLET_INFO.lng));
        const eta = Math.max(2, Math.round(km * 3.5));
        return { km, eta };
    }, [optimizedRoute]);

    const googleMapsPickupUrl = useMemo(() => {
        const origin = `${OUTLET_INFO.lat},${OUTLET_INFO.lng}`;
        if (optimizedRoute.length === 0) {
            return `https://www.google.com/maps/search/?api=1&query=${origin}`;
        }
        const waypoints = optimizedRoute.map((stop) => `${stop.lat},${stop.lng}`).join('|');
        return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${origin}&waypoints=${encodeURIComponent(
            waypoints
        )}&travelmode=driving`;
    }, [optimizedRoute]);

    const weighingQueue = useMemo(() => {
        return orders.filter(
            (o) =>
                o.status === 'SIAP_TIMBANG' ||
                o.status === 'MENUNGGU_BAYAR' ||
                o.status === 'MENUNGGU_VERIFIKASI_BAYAR'
        );
    }, [orders]);

    const productionQueue = useMemo(() => {
        return orders.filter((o) => o.status === 'DIPROSES' || o.status === 'SELESAI_DIANTAR');
    }, [orders]);

    const handleStartRoutePickup = () => {
        optimizedRoute.forEach((ord) => {
            if (ord.status === 'MENUNGGU_JEMPUT') {
                onUpdateOrder(ord.id, (prev) => ({ ...prev, status: 'DIJEMPUT' }));
            }
        });
        triggerToast(
            'Rute Penjemputan Dimulai',
            `Kurir berangkat dari Jl. Durian Raya No. 15A menuju ${optimizedRoute.length} titik pelanggan.`
        );
    };

    const handleArriveAtLaundry = (order) => {
        onUpdateOrder(order.id, (prev) => ({ ...prev, status: 'SIAP_TIMBANG' }));
        triggerToast(
            'Tiba di Outlet Chesa Laundry',
            `Pesanan ${order.id} (${order.customerName}) siap ditimbang di Jl. Durian Raya No. 15A.`
        );
    };

    const handleWeighingPhotoUpload = async (orderId, file) => {
        if (!file) return;
        const compressedUrl = await compressImageDataUrl(file, 800, 0.65);
        if (compressedUrl) {
            setWeighingPhotoInputs((prev) => ({
                ...prev,
                [orderId]: compressedUrl
            }));
        }
    };

    const handleSendBill = (order) => {
        const orderItems = getOrderItemsNormalized(order);
        let grandTotal = 0;
        const updatedItems = [];

        for (let i = 0; i < orderItems.length; i++) {
            const itm = orderItems[i];
            const inputKey = `${order.id}__${itm.itemId || i}`;
            const rawVal = parseFloat(weightInputs[inputKey]);
            if (!rawVal || rawVal <= 0) {
                const srv = getServiceById(itm.serviceId);
                triggerToast(
                    'Input Belum Lengkap',
                    `Masukkan berat/jumlah untuk layanan "${srv.name}" lebih dari 0.`
                );
                return;
            }
            const srv = getServiceById(itm.serviceId);
            const sub = Math.round(rawVal * srv.price);
            grandTotal += sub;
            updatedItems.push({
                ...itm,
                weightOrQty: rawVal,
                subtotal: sub
            });
        }

        const uploadedWeighingPhoto = weighingPhotoInputs[order.id] || '';

        onUpdateOrder(order.id, (prev) => ({
            ...prev,
            items: updatedItems,
            totalPrice: grandTotal,
            weighingPhotoUrl: uploadedWeighingPhoto,
            status: 'MENUNGGU_BAYAR',
        }));

        triggerToast(
            'Tagihan Keranjang & QRIS Terkirim!',
            `${order.customerName} (${updatedItems.length} item) = Total ${formatRupiah(grandTotal)}.`
        );
    };

    const handleAdminSimulatePaid = (order) => {
        const orderItems = getOrderItemsNormalized(order);
        const maxEstHours = Math.max(
            ...orderItems.map((itm) => getServiceById(itm.serviceId).estHours),
            24
        );
        const estText =
            maxEstHours === 4
                ? 'Hari Ini, +4 Jam'
                : maxEstHours === 24
                    ? 'Besok (24 Jam)'
                    : maxEstHours === 72
                        ? '3 Hari Kerja (72 Jam)'
                        : '2 Hari Kerja (48 Jam)';

        onUpdateOrder(order.id, (prev) => ({
            ...prev,
            isPaid: true,
            paymentMethod: prev.paymentMethod || 'QRIS',
            paidDateISO: getTodayDateISO(),
            status: 'DIPROSES',
            productionStepIndex: 0,
            estimatedFinish: estText,
        }));

        triggerToast(
            'Pembayaran QRIS Terkonfirmasi',
            `Pesanan ${order.id} lunas & mulai diproses (Tahap 1: Cuci).`
        );
    };

    const handleRejectPaymentProof = (order) => {
        onUpdateOrder(order.id, (prev) => ({
            ...prev,
            isPaid: false,
            status: 'MENUNGGU_BAYAR',
            paymentProofNote: 'Bukti transfer ditolak admin, mohon unggah ulang bukti valid.'
        }));
        triggerToast(
            'Bukti Transfer Ditolak',
            `Pesanan ${order.id} dikembalikan ke status Menunggu Bayar.`
        );
    };

    const handleConfirmCodPaid = (order) => {
        onUpdateOrder(order.id, (prev) => ({
            ...prev,
            isPaid: true,
            paymentMethod: 'COD',
            paidDateISO: getTodayDateISO()
        }));
        triggerToast(
            'Tunai COD Diterima!',
            `Pembayaran tunai ${order.customerName} (${formatRupiah(order.totalPrice)}) tercatat lunas ke laporan pemasukan.`
        );
    };

    const handleAdvanceProduction = (order) => {
        const nextIdx = order.productionStepIndex + 1;
        if (nextIdx < PRODUCTION_STAGES.length) {
            onUpdateOrder(order.id, (prev) => ({
                ...prev,
                productionStepIndex: nextIdx,
            }));
            triggerToast(
                `Status: ${PRODUCTION_STAGES[nextIdx].key}`,
                `Pesanan ${order.id} (${order.customerName}) masuk tahap ${PRODUCTION_STAGES[nextIdx].label}.`
            );
        } else {
            onUpdateOrder(order.id, (prev) => ({
                ...prev,
                status: 'SELESAI_DIANTAR',
            }));
            triggerToast(
                'Siap Diantar ke Pelanggan!',
                `Gunakan tombol Navigasi Antar Google Maps untuk mengantar pesanan ${order.customerName}.`
            );
        }
    };

    const handleManualIncomeSubmit = (e) => {
        e.preventDefault();
        if (!manualAmount || Number(manualAmount) <= 0) {
            triggerToast('Nominal Tidak Valid', 'Masukkan nominal pemasukan lebih dari Rp 0.');
            return;
        }
        onAddManualIncome({
            customerName: manualCustName,
            description: manualDesc,
            amount: Number(manualAmount),
            paymentMethod: manualMethod,
            dateISO: manualDate
        });
        setManualCustName('');
        setManualDesc('');
        setManualAmount('');
    };

    const handleExpenseSubmit = (e) => {
        e.preventDefault();
        if (!expAmount || Number(expAmount) <= 0) {
            triggerToast('Nominal Tidak Valid', 'Masukkan nominal pengeluaran lebih dari Rp 0.');
            return;
        }
        onAddExpense({
            category: expCategory,
            description: expDesc,
            amount: Number(expAmount),
            dateISO: expDate
        });
        setExpDesc('');
        setExpAmount('');
    };

    const handleExportExcelReport = () => {
        const escapeHtml = (val) =>
            String(val ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');

        const periodLabel =
            reportPeriod === 'daily'
                ? `Harian (${selectedDay})`
                : reportPeriod === 'monthly'
                    ? `Bulanan (${selectedMonth})`
                    : `Tahunan (${selectedYear})`;

        const combinedRows = [
            ...filteredIncomeRecords.map((r) => ({
                date: r.dateISO,
                type: 'PEMASUKAN',
                party: r.customerName,
                desc: r.description,
                method: r.paymentMethod,
                income: Number(r.amount) || 0,
                expense: 0
            })),
            ...filteredExpenseRecords.map((e) => ({
                date: e.dateISO,
                type: 'PENGELUARAN',
                party: e.category,
                desc: e.description,
                method: 'KAS OUTLET',
                income: 0,
                expense: Number(e.amount) || 0
            }))
        ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

        const tableRowsHtml =
            combinedRows.length === 0
                ? `<tr><td colspan="7" style="text-align:center;padding:12px;">Belum ada transaksi pada periode ini</td></tr>`
                : combinedRows
                    .map(
                        (row) => `
          <tr>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;">${escapeHtml(
                            row.date
                        )}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;font-weight:bold;color:${row.type === 'PEMASUKAN' ? '#047857' : '#be123c'
                            };">${escapeHtml(row.type)}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;">${escapeHtml(row.party)}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;">${escapeHtml(row.desc)}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;">${escapeHtml(
                                row.method
                            )}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;mso-number-format:'#,##0';">${row.income
                            }</td>
            <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;mso-number-format:'#,##0';">${row.expense
                            }</td>
          </tr>`
                    )
                    .join('');

        const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>Laporan Keuangan</x:Name>
                <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
      </head>
      <body style="font-family:Arial,sans-serif;font-size:12px;">
        <table>
          <tr>
            <td colspan="7" style="font-size:16px;font-weight:bold;color:#0f172a;padding:4px 0;">
              LAPORAN KEUANGAN CHESA LAUNDRY SEMARANG
            </td>
          </tr>
          <tr>
            <td colspan="7" style="font-size:11px;color:#475569;padding-bottom:10px;">
              Outlet: ${escapeHtml(OUTLET_INFO.address)} | Periode: ${escapeHtml(periodLabel)}
            </td>
          </tr>
          <tr>
            <th style="background:#0f172a;color:#fcd34d;border:1px solid #0f172a;padding:8px 10px;">Tanggal</th>
            <th style="background:#0f172a;color:#fcd34d;border:1px solid #0f172a;padding:8px 10px;">Jenis</th>
            <th style="background:#0f172a;color:#fcd34d;border:1px solid #0f172a;padding:8px 10px;">Pelanggan / Kategori</th>
            <th style="background:#0f172a;color:#fcd34d;border:1px solid #0f172a;padding:8px 10px;">Keterangan Layanan</th>
            <th style="background:#0f172a;color:#fcd34d;border:1px solid #0f172a;padding:8px 10px;">Metode</th>
            <th style="background:#0f172a;color:#fcd34d;border:1px solid #0f172a;padding:8px 10px;">Pemasukan (Rp)</th>
            <th style="background:#0f172a;color:#fcd34d;border:1px solid #0f172a;padding:8px 10px;">Pengeluaran (Rp)</th>
          </tr>
          ${tableRowsHtml}
          <tr>
            <td colspan="5" style="border:1px solid #94a3b8;padding:8px 10px;font-weight:bold;background:#f1f5f9;text-align:right;">
              TOTAL PEMASUKAN &amp; PENGELUARAN
            </td>
            <td style="border:1px solid #94a3b8;padding:8px 10px;font-weight:bold;background:#ecfdf5;color:#047857;text-align:right;mso-number-format:'#,##0';">
              ${financeSummary.total}
            </td>
            <td style="border:1px solid #94a3b8;padding:8px 10px;font-weight:bold;background:#fff1f2;color:#be123c;text-align:right;mso-number-format:'#,##0';">
              ${financeSummary.totalExpense}
            </td>
          </tr>
          <tr>
            <td colspan="5" style="border:1px solid #94a3b8;padding:8px 10px;font-weight:bold;background:#e0f2fe;color:#0369a1;text-align:right;">
              LABA / KAS BERSIH PERIODE INI
            </td>
            <td colspan="2" style="border:1px solid #94a3b8;padding:8px 10px;font-weight:bold;background:#e0f2fe;color:#0369a1;text-align:right;mso-number-format:'#,##0';">
              ${financeSummary.netProfit}
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

        const blob = new Blob(['\uFEFF' + excelHtml], {
            type: 'application/vnd.ms-excel;charset=utf-8;'
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Laporan_Keuangan_Chesa_Laundry_${reportPeriod}.xls`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        triggerToast('File Excel Diunduh!', 'Tabel pembukuan rapi (.xls) siap dibuka di Microsoft Excel.');
    };

    const totalRoundTripKm = +(
        optimizedRoute.reduce((acc, s) => acc + s.legKm, 0) + returnLeg.km
    ).toFixed(1);
    const totalRoundTripEta =
        optimizedRoute.reduce((acc, s) => acc + s.legEta, 0) + returnLeg.eta;

    return (
        <div className="space-y-6">
            {kpi.needPickup > 0 && (
                <div className="p-4 rounded-2xl bg-amber-300 border border-amber-400 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-amber-950 text-amber-300 shrink-0">
                            <Bell className="w-5 h-5 animate-bounce" />
                        </div>
                        <div>
                            <h3 className="text-sm font-extrabold">
                                Ada {kpi.needPickup} Titik Penjemputan Baru dari Depot Jl. Durian Raya No. 15A!
                            </h3>
                            <p className="text-xs text-amber-900">
                                Rute terpendek sudah dipetakan & siap dibuka di Google Maps Navigasi.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleStartRoutePickup}
                        className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0"
                    >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Berangkatkan Kurir Sekarang</span>
                    </button>
                </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-bold text-slate-500">Total Pesanan Aktif</span>
                    <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-2xl font-extrabold text-slate-900">{kpi.activeOrders}</span>
                        <span className="text-[11px] font-semibold text-slate-400">Order</span>
                    </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-bold text-slate-500">Antrean Jemput</span>
                    <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-2xl font-extrabold text-amber-600">{kpi.needPickup}</span>
                        <span className="text-[11px] font-semibold text-slate-400">Lokasi</span>
                    </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-bold text-slate-500">Timbang / Tunggu Bayar</span>
                    <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-2xl font-extrabold text-rose-600">{kpi.needWeighOrPay}</span>
                        <span className="text-[11px] font-semibold text-slate-400">Order</span>
                    </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <span className="text-xs font-bold text-slate-500">Total Pemasukan Tercatat</span>
                    <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-xl sm:text-2xl font-extrabold text-emerald-600">
                            {formatRupiah(kpi.revenue)}
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
                <button
                    type="button"
                    onClick={() => setAdminSection('operations')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${adminSection === 'operations'
                            ? 'bg-slate-900 text-amber-300 shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                >
                    <Truck className="w-4 h-4" />
                    <span>Operasional Jemput & Cucian ({orders.length})</span>
                </button>

                <button
                    type="button"
                    onClick={() => setAdminSection('finance')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${adminSection === 'finance'
                            ? 'bg-slate-900 text-amber-300 shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                >
                    <TrendingUp className="w-4 h-4" />
                    <span>Laporan & Grafik Pemasukan</span>
                </button>

                <button
                    type="button"
                    onClick={() => setAdminSection('customers')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${adminSection === 'customers'
                            ? 'bg-slate-900 text-amber-300 shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                >
                    <Database className="w-4 h-4" />
                    <span>Database Pelanggan ({allCustomersMerged.length})</span>
                </button>

                <button
                    type="button"
                    onClick={() => setAdminSection('webchat')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${adminSection === 'webchat'
                            ? 'bg-slate-900 text-amber-300 shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                >
                    <MessageCircle className="w-4 h-4" />
                    <span>Kotak Chat Web ({webChatThreads.length})</span>
                </button>

                <button
                    type="button"
                    onClick={() => setAdminSection('settings')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${adminSection === 'settings'
                            ? 'bg-slate-900 text-amber-300 shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                >
                    <QrCode className="w-4 h-4" />
                    <span>Atur QRIS & PIN</span>
                </button>
            </div>

            {adminSection === 'operations' && (
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <Navigation className="w-5 h-5 text-sky-600" />
                                    <h3 className="text-base font-extrabold text-slate-900">
                                        1. Peta Operasional & Optimasi Rute Kurir
                                    </h3>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Depot: <strong>Chesa Laundry</strong> • Jl. Durian Raya No. 15A, Pedalangan, Banyumanik
                                </p>
                            </div>

                            <a
                                href={googleMapsPickupUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold shadow-sm transition-colors self-start md:self-auto"
                            >
                                <ExternalLink className="w-4 h-4" />
                                <span>Navigasi Rute Penjemputan (Google Maps)</span>
                            </a>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12">
                            <div className="lg:col-span-6 relative border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
                                <AdminRouteInteractiveMap
                                    optimizedRoute={optimizedRoute}
                                    deliveryOrders={deliveryOrders}
                                />
                                <div className="bg-slate-900 text-white px-4 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-3">
                                        <span className="flex items-center gap-1 text-sky-300 font-bold">
                                            <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Jalur Jemput
                                        </span>
                                        <span className="flex items-center gap-1 text-emerald-300 font-bold">
                                            <span className="w-3 h-0.5 border-b-2 border-dashed border-emerald-400 inline-block" /> Kembali ke Outlet
                                        </span>
                                    </div>
                                    {optimizedRoute.length > 0 && (
                                        <span className="font-extrabold text-amber-300">
                                            Total PP: {totalRoundTripKm} km (±{totalRoundTripEta} mnt)
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="lg:col-span-6 p-4 sm:p-5 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                                        Urutan Titik Penjemputan Terdekat
                                    </h4>
                                    <span className="text-[11px] font-bold text-slate-600">
                                        {optimizedRoute.length} Titik Aktif
                                    </span>
                                </div>

                                {optimizedRoute.length === 0 ? (
                                    <div className="p-6 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                                        Semua pesanan penjemputan sudah diambil ke Outlet Jl. Durian Raya No. 15A.
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {optimizedRoute.map((ord, idx) => {
                                            const orderItems = getOrderItemsNormalized(ord);
                                            const singleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${OUTLET_INFO.lat},${OUTLET_INFO.lng}&destination=${ord.lat},${ord.lng}&travelmode=driving`;
                                            const cleanPhone = (ord.phone || '').replace(/[^0-9]/g, '');

                                            return (
                                                <div
                                                    key={ord.id}
                                                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                                                >
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                        <div className="flex items-start gap-2.5">
                                                            <span className="w-6 h-6 rounded-full bg-rose-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                                                {idx + 1}
                                                            </span>
                                                            <div>
                                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                                    <span className="text-xs font-extrabold text-slate-900">
                                                                        {ord.customerName}
                                                                    </span>
                                                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">
                                                                        +{ord.legKm} km • ±{ord.legEta} mnt
                                                                    </span>
                                                                    {ord.pickupSlot && (
                                                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                                                            🕒 {ord.pickupSlot}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-[11px] text-slate-600">{ord.address}</p>
                                                                <p className="text-[11px] text-slate-500 mt-0.5">
                                                                    Isi Keranjang ({orderItems.length} item):{' '}
                                                                    <strong>
                                                                        {orderItems.map((i) => getServiceById(i.serviceId).name).join(', ')}
                                                                    </strong>
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                                            <button
                                                                type="button"
                                                                onClick={() => setAdminChatOrderId(ord.id)}
                                                                className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-bold flex items-center gap-1"
                                                            >
                                                                <MessageCircle className="w-3.5 h-3.5" />
                                                                <span>Chat</span>
                                                            </button>
                                                            <a
                                                                href={`tel:${cleanPhone}`}
                                                                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-bold flex items-center gap-1"
                                                            >
                                                                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                                                <span>Telp</span>
                                                            </a>
                                                            <a
                                                                href={singleMapsUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-bold flex items-center gap-1"
                                                            >
                                                                <ExternalLink className="w-3 h-3" />
                                                                <span>Peta</span>
                                                            </a>
                                                            <button
                                                                onClick={() => handleArriveAtLaundry(ord)}
                                                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold flex items-center gap-1"
                                                            >
                                                                <Check className="w-3.5 h-3.5" />
                                                                <span>Tiba di Outlet</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-900">
                                            <span className="font-bold flex items-center gap-1.5">
                                                <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                                                <span>Rute Pulang ke Depot (Jl. Durian Raya No. 15A)</span>
                                            </span>
                                            <span className="font-extrabold">
                                                +{returnLeg.km} km • ±{returnLeg.eta} mnt
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                                        <Scale className="w-5 h-5 text-indigo-600" />
                                        <span>2. Penimbangan Outlet & Tagihan</span>
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Timbang setiap item keranjang di Jl. Durian Raya 15A untuk menerbitkan tagihan QRIS / COD.
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold">
                                    {weighingQueue.length} Antrean
                                </span>
                            </div>

                            {weighingQueue.length === 0 ? (
                                <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                                    Tidak ada cucian yang menunggu penimbangan atau verifikasi pembayaran.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {weighingQueue.map((order) => {
                                        const orderItems = getOrderItemsNormalized(order);
                                        const calculatedDraftTotal = orderItems.reduce((acc, itm, idx) => {
                                            const srv = getServiceById(itm.serviceId);
                                            const val = parseFloat(weightInputs[`${order.id}__${itm.itemId || idx}`]) || 0;
                                            return acc + Math.round(val * srv.price);
                                        }, 0);

                                        return (
                                            <div
                                                key={order.id}
                                                className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="text-xs font-extrabold text-slate-900">
                                                                {order.customerName}
                                                            </span>
                                                            <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                                                                {order.id}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => setAdminChatOrderId(order.id)}
                                                                className="px-2 py-0.5 rounded bg-sky-100 hover:bg-sky-200 text-sky-800 text-[10px] font-extrabold flex items-center gap-1"
                                                            >
                                                                <MessageCircle className="w-3 h-3" />
                                                                <span>Chat</span>
                                                            </button>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 mt-0.5">
                                                            WA: {order.phone} • {orderItems.length} Layanan dalam keranjang
                                                        </p>
                                                    </div>
                                                    {order.status === 'MENUNGGU_BAYAR' && (
                                                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold">
                                                            Menunggu Bayar Pelanggan
                                                        </span>
                                                    )}
                                                    {order.status === 'MENUNGGU_VERIFIKASI_BAYAR' && (
                                                        <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-extrabold animate-pulse">
                                                            Bukti Transfer Masuk!
                                                        </span>
                                                    )}
                                                </div>

                                                {order.status === 'SIAP_TIMBANG' ? (
                                                    <div className="space-y-2.5 pt-1">
                                                        {orderItems.map((itm, idx) => {
                                                            const srv = getServiceById(itm.serviceId);
                                                            const inputKey = `${order.id}__${itm.itemId || idx}`;
                                                            const itemVal = parseFloat(weightInputs[inputKey]) || 0;
                                                            const itemSub = Math.round(itemVal * srv.price);

                                                            return (
                                                                <div
                                                                    key={itm.itemId || idx}
                                                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200"
                                                                >
                                                                    <div>
                                                                        <span className="text-xs font-extrabold text-slate-800 block">
                                                                            {idx + 1}. {srv.name}
                                                                        </span>
                                                                        <span className="text-[11px] text-slate-500">
                                                                            Tarif: {formatRupiah(srv.price)} / {srv.unit}
                                                                        </span>
                                                                    </div>
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="relative w-28">
                                                                            <input
                                                                                type="number"
                                                                                step="0.1"
                                                                                min="0.1"
                                                                                placeholder="0.0"
                                                                                value={weightInputs[inputKey] || ''}
                                                                                onChange={(e) =>
                                                                                    setWeightInputs({
                                                                                        ...weightInputs,
                                                                                        [inputKey]: e.target.value,
                                                                                    })
                                                                                }
                                                                                className="w-full pl-2.5 pr-8 py-1.5 rounded-lg border border-slate-300 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                                            />
                                                                            <span className="absolute right-2.5 top-2 text-[10px] font-bold text-slate-400">
                                                                                {srv.unit}
                                                                            </span>
                                                                        </div>
                                                                        <span className="text-xs font-extrabold text-indigo-700 min-w-[76px] text-right">
                                                                            {formatRupiah(itemSub)}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}

                                                        <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                                                            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                                                                <Camera className="w-3.5 h-3.5 text-indigo-600" />
                                                                <span>Foto Bukti Timbangan (Opsional):</span>
                                                            </span>
                                                            <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                                                                <span>
                                                                    {weighingPhotoInputs[order.id] ? '✓ Foto Timbangan Siap' : '+ Upload Foto Timbangan'}
                                                                </span>
                                                                <input
                                                                    type="file"
                                                                    accept="image/*"
                                                                    onChange={(e) => handleWeighingPhotoUpload(order.id, e.target.files?.[0])}
                                                                    className="hidden"
                                                                />
                                                            </label>
                                                        </div>

                                                        <div className="flex items-center justify-between pt-1">
                                                            <div>
                                                                <span className="text-[11px] text-slate-500 block">Total Tagihan Gabungan:</span>
                                                                <span className="text-sm font-extrabold text-slate-900">
                                                                    {formatRupiah(calculatedDraftTotal)}
                                                                </span>
                                                            </div>
                                                            <button
                                                                onClick={() => handleSendBill(order)}
                                                                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm"
                                                            >
                                                                Kirim Tagihan QRIS
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : order.status === 'MENUNGGU_VERIFIKASI_BAYAR' ? (
                                                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
                                                        <div className="flex items-center justify-between">
                                                            <div>
                                                                <span className="text-[11px] font-bold text-amber-900 block">
                                                                    {order.paymentProofNote || 'Pelanggan mengirim konfirmasi transfer QRIS'}
                                                                </span>
                                                                <span className="text-sm font-extrabold text-rose-600">
                                                                    Nominal: {formatRupiah(order.totalPrice)}
                                                                </span>
                                                            </div>
                                                            {order.paymentProofImage && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setPreviewProofImage(order.paymentProofImage)}
                                                                    className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-400 text-amber-950 text-[11px] font-extrabold flex items-center gap-1"
                                                                >
                                                                    <ImageIcon className="w-3.5 h-3.5" />
                                                                    <span>Cek Bukti Foto</span>
                                                                </button>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-2 pt-1">
                                                            <button
                                                                onClick={() => handleAdminSimulatePaid(order)}
                                                                className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                                                            >
                                                                ✓ Valid & Terima Pembayaran
                                                            </button>
                                                            <button
                                                                onClick={() => handleRejectPaymentProof(order)}
                                                                className="px-3 py-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold"
                                                            >
                                                                Tolak
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-2">
                                                        <div className="text-xs text-slate-600 space-y-1 bg-white p-2.5 rounded-lg border border-slate-200">
                                                            {orderItems.map((itm, idx) => {
                                                                const srv = getServiceById(itm.serviceId);
                                                                return (
                                                                    <div key={itm.itemId || idx} className="flex justify-between">
                                                                        <span>
                                                                            {srv.name} ({itm.weightOrQty} {srv.unit})
                                                                        </span>
                                                                        <span className="font-bold">{formatRupiah(itm.subtotal)}</span>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                        <div className="flex items-center justify-between pt-1">
                                                            <span className="text-xs font-bold text-slate-700">
                                                                Tagihan: <strong className="text-rose-600">{formatRupiah(order.totalPrice)}</strong>
                                                            </span>
                                                            <button
                                                                onClick={() => handleAdminSimulatePaid(order)}
                                                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                                                            >
                                                                ✓ Konfirmasi Lunas Manual
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                                        <Package className="w-5 h-5 text-sky-600" />
                                        <span>3. Antrean Produksi & Pengantaran</span>
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Update tahap pencucian hingga navigasi pengantaran akhir ke rumah pelanggan.
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-extrabold">
                                    {productionQueue.length} Cucian
                                </span>
                            </div>

                            {productionQueue.length === 0 ? (
                                <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                                    Belum ada cucian aktif dalam tahap pencucian.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {productionQueue.map((order) => {
                                        const orderItems = getOrderItemsNormalized(order);
                                        const currentStage =
                                            PRODUCTION_STAGES[order.productionStepIndex] || PRODUCTION_STAGES[0];
                                        const nextStage = PRODUCTION_STAGES[order.productionStepIndex + 1];
                                        const deliveryMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${OUTLET_INFO.lat},${OUTLET_INFO.lng}&destination=${order.lat},${order.lng}&travelmode=driving`;

                                        return (
                                            <div
                                                key={order.id}
                                                className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="text-xs font-extrabold text-slate-900">
                                                                {order.customerName}
                                                            </span>
                                                            <span className="text-[11px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
                                                                {order.id}
                                                            </span>
                                                            {order.paymentMethod === 'COD' && !order.isPaid ? (
                                                                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold">
                                                                    Tagih COD: {formatRupiah(order.totalPrice)}
                                                                </span>
                                                            ) : (
                                                                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                                                                    ✓ Lunas ({order.paymentMethod || 'QRIS'})
                                                                </span>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => setAdminChatOrderId(order.id)}
                                                                className="px-2 py-0.5 rounded bg-sky-100 hover:bg-sky-200 text-sky-800 text-[10px] font-extrabold flex items-center gap-1"
                                                            >
                                                                <MessageCircle className="w-3 h-3" />
                                                                <span>Chat</span>
                                                            </button>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 mt-0.5">
                                                            {orderItems
                                                                .map(
                                                                    (itm) =>
                                                                        `${getServiceById(itm.serviceId).name} (${itm.weightOrQty} ${getServiceById(itm.serviceId).unit
                                                                        })`
                                                                )
                                                                .join(' + ')}
                                                        </p>
                                                    </div>
                                                    <span className="text-xs font-extrabold text-emerald-700">
                                                        {formatRupiah(order.totalPrice)}
                                                    </span>
                                                </div>

                                                {order.status === 'DIPROSES' ? (
                                                    <div className="space-y-2.5">
                                                        <div className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-lg border border-slate-200">
                                                            <span className="text-slate-500">Tahap Saat Ini:</span>
                                                            <span className="font-extrabold text-sky-700">
                                                                {order.productionStepIndex + 1}/5 • {currentStage.label}
                                                            </span>
                                                        </div>

                                                        <button
                                                            onClick={() => handleAdvanceProduction(order)}
                                                            className="w-full py-2 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                                                        >
                                                            <span>
                                                                {nextStage
                                                                    ? `Lanjut ke Tahap: ${nextStage.label}`
                                                                    : 'Selesai Packing & Siap Diantar ke Pelanggan'}
                                                            </span>
                                                            <ChevronRight className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="text-xs text-emerald-900">
                                                                <span className="font-extrabold block">Cucian Selesai & Diantar</span>
                                                                <span className="text-[11px]">{order.address}</span>
                                                            </div>
                                                            <a
                                                                href={deliveryMapsUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold flex items-center gap-1 shrink-0"
                                                            >
                                                                <ExternalLink className="w-3.5 h-3.5" />
                                                                <span>Navigasi Antar</span>
                                                            </a>
                                                        </div>

                                                        {order.paymentMethod === 'COD' && !order.isPaid && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleConfirmCodPaid(order)}
                                                                className="w-full py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm"
                                                            >
                                                                <Banknote className="w-4 h-4" />
                                                                <span>Konfirmasi Tunai COD Diterima ({formatRupiah(order.totalPrice)})</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* TAB 2 ADMIN: LAPORAN KEUANGAN, PEMASUKAN & PENGELUARAN   */}
            {/* ======================================================== */}
            {adminSection === 'finance' && (
                <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                            <div>
                                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                                    <Wallet className="w-5 h-5 text-emerald-600" />
                                    <span>Laporan Pemasukan, Pengeluaran & Laba Bersih</span>
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Gabungan otomatis transaksi QRIS/COD online, pelanggan walk-in outlet, dan pengeluaran operasional.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                                    <button
                                        type="button"
                                        onClick={() => setReportPeriod('daily')}
                                        className={`px-3 py-1.5 rounded-lg transition-all ${reportPeriod === 'daily' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                    >
                                        Harian
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setReportPeriod('monthly')}
                                        className={`px-3 py-1.5 rounded-lg transition-all ${reportPeriod === 'monthly' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                    >
                                        Bulanan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setReportPeriod('yearly')}
                                        className={`px-3 py-1.5 rounded-lg transition-all ${reportPeriod === 'yearly' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                    >
                                        Tahunan
                                    </button>
                                </div>

                                {reportPeriod === 'daily' && (
                                    <input
                                        type="date"
                                        value={selectedDay}
                                        onChange={(e) => setSelectedDay(e.target.value)}
                                        className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold"
                                    />
                                )}
                                {reportPeriod === 'monthly' && (
                                    <input
                                        type="month"
                                        value={selectedMonth}
                                        onChange={(e) => setSelectedMonth(e.target.value)}
                                        className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold"
                                    />
                                )}
                                {reportPeriod === 'yearly' && (
                                    <select
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(e.target.value)}
                                        className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold"
                                    >
                                        {[2024, 2025, 2026, 2027].map((y) => (
                                            <option key={y} value={String(y)}>
                                                Tahun {y}
                                            </option>
                                        ))}
                                    </select>
                                )}

                                <button
                                    type="button"
                                    onClick={handleExportExcelReport}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Export Excel (.xls)</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                                <span className="text-[11px] font-bold text-emerald-800 block">
                                    Pemasukan Kotor ({financeSummary.count})
                                </span>
                                <span className="text-lg sm:text-xl font-extrabold text-emerald-700 mt-1 block">
                                    {formatRupiah(financeSummary.total)}
                                </span>
                            </div>
                            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
                                <span className="text-[11px] font-bold text-rose-800 flex items-center gap-1">
                                    <TrendingDown className="w-3.5 h-3.5" />
                                    <span>Pengeluaran ({filteredExpenseRecords.length})</span>
                                </span>
                                <span className="text-lg sm:text-xl font-extrabold text-rose-700 mt-1 block">
                                    {formatRupiah(financeSummary.totalExpense)}
                                </span>
                            </div>
                            <div className="p-3.5 rounded-2xl bg-slate-900 text-white border border-slate-800 col-span-2 lg:col-span-1">
                                <span className="text-[11px] font-bold text-amber-300 block">
                                    Laba / Kas Bersih
                                </span>
                                <span
                                    className={`text-lg sm:text-xl font-extrabold mt-1 block ${financeSummary.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                        }`}
                                >
                                    {formatRupiah(financeSummary.netProfit)}
                                </span>
                            </div>
                            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200">
                                <span className="text-[11px] font-bold text-sky-800 block">
                                    Pemasukan via QRIS
                                </span>
                                <span className="text-lg sm:text-xl font-extrabold text-sky-700 mt-1 block">
                                    {formatRupiah(financeSummary.totalQris)}
                                </span>
                            </div>
                            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                                <span className="text-[11px] font-bold text-amber-900 block">
                                    Tunai / COD Outlet
                                </span>
                                <span className="text-lg sm:text-xl font-extrabold text-amber-800 mt-1 block">
                                    {formatRupiah(financeSummary.totalTunai)}
                                </span>
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                            <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                                Grafik Arus Kas Pemasukan vs Pengeluaran ({reportPeriod === 'daily' ? '7 Hari Terakhir' : reportPeriod === 'monthly' ? `Tahun ${selectedYear}` : '3 Tahun Terakhir'})
                            </h4>
                            <div className="w-full h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={incomeChartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} />
                                        <Tooltip formatter={(val) => formatRupiah(val)} />
                                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                                        <Bar dataKey="QRIS" fill="#0284c7" radius={[6, 6, 0, 0]} />
                                        <Bar dataKey="Tunai" fill="#10b981" radius={[6, 6, 0, 0]} />
                                        <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                            <div>
                                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                                    <Plus className="w-4 h-4 text-emerald-600" />
                                    <span>Input Pemasukan Manual / Walk-In Outlet</span>
                                </h4>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Catat pelanggan yang datang langsung ke outlet Jl. Durian Raya No. 15A.
                                </p>
                            </div>

                            <form onSubmit={handleManualIncomeSubmit} className="space-y-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Nama Pelanggan *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: Pak Hendra (Walk-in)"
                                        value={manualCustName}
                                        onChange={(e) => setManualCustName(e.target.value)}
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Keterangan Layanan *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: Cuci Setrika 5 Kg + Bed Cover 1 pcs"
                                        value={manualDesc}
                                        onChange={(e) => setManualDesc(e.target.value)}
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Nominal (Rp) *
                                        </label>
                                        <input
                                            type="number"
                                            min="500"
                                            step="500"
                                            required
                                            placeholder="45000"
                                            value={manualAmount}
                                            onChange={(e) => setManualAmount(e.target.value)}
                                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-sky-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Metode Bayar
                                        </label>
                                        <select
                                            value={manualMethod}
                                            onChange={(e) => setManualMethod(e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                                        >
                                            <option value="TUNAI">TUNAI (Cash)</option>
                                            <option value="QRIS">QRIS Outlet</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Tanggal Transaksi
                                    </label>
                                    <input
                                        type="date"
                                        value={manualDate}
                                        onChange={(e) => setManualDate(e.target.value)}
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm"
                                >
                                    + Simpan ke Laporan Pemasukan
                                </button>
                            </form>
                        </div>

                        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                            <div>
                                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                                    <Receipt className="w-4 h-4 text-rose-600" />
                                    <span>Input Pengeluaran Operasional Outlet</span>
                                </h4>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Catat belanja deterjen, parfum, gas LPG, listrik, plastik, atau BBM kurir.
                                </p>
                            </div>

                            <form onSubmit={handleExpenseSubmit} className="space-y-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Kategori Pengeluaran *
                                    </label>
                                    <select
                                        value={expCategory}
                                        onChange={(e) => setExpCategory(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                                    >
                                        {EXPENSE_CATEGORIES.map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Keterangan Belanja / Biaya *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: Beli Deterjen Cair 5L & Parfum Sakura"
                                        value={expDesc}
                                        onChange={(e) => setExpDesc(e.target.value)}
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Nominal Keluar (Rp) *
                                        </label>
                                        <input
                                            type="number"
                                            min="500"
                                            step="500"
                                            required
                                            placeholder="65000"
                                            value={expAmount}
                                            onChange={(e) => setExpAmount(e.target.value)}
                                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-rose-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Tanggal Pengeluaran
                                        </label>
                                        <input
                                            type="date"
                                            value={expDate}
                                            onChange={(e) => setExpDate(e.target.value)}
                                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm"
                                >
                                    − Catat Pengeluaran Operasional
                                </button>
                            </form>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                            <h4 className="text-sm font-extrabold text-slate-900">
                                Rincian Transaksi Pemasukan ({filteredIncomeRecords.length})
                            </h4>

                            {filteredIncomeRecords.length === 0 ? (
                                <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                                    Belum ada pemasukan lunas pada periode yang dipilih.
                                </div>
                            ) : (
                                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                                    {filteredIncomeRecords.map((rec) => (
                                        <div
                                            key={rec.id}
                                            className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-extrabold text-slate-900">{rec.customerName}</span>
                                                    <span
                                                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${rec.paymentMethod === 'QRIS'
                                                                ? 'bg-sky-100 text-sky-800'
                                                                : 'bg-amber-100 text-amber-900'
                                                            }`}
                                                    >
                                                        {rec.paymentMethod}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400">{rec.dateISO}</span>
                                                </div>
                                                <p className="text-[11px] text-slate-600 truncate mt-0.5">{rec.description}</p>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="font-extrabold text-emerald-700">
                                                    +{formatRupiah(rec.amount)}
                                                </span>
                                                {rec.source === 'MANUAL_OUTLET' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onDeleteManualIncome(rec.id)}
                                                        className="p-1 text-slate-400 hover:text-rose-600"
                                                        title="Hapus catatan manual"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                            <h4 className="text-sm font-extrabold text-slate-900">
                                Rincian Pengeluaran Operasional ({filteredExpenseRecords.length})
                            </h4>

                            {filteredExpenseRecords.length === 0 ? (
                                <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                                    Belum ada pengeluaran tercatat pada periode yang dipilih.
                                </div>
                            ) : (
                                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                                    {filteredExpenseRecords.map((exp) => (
                                        <div
                                            key={exp.id}
                                            className="p-3 rounded-xl border border-rose-100 bg-rose-50/40 flex items-center justify-between gap-2 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-extrabold text-rose-950">{exp.category}</span>
                                                    <span className="text-[10px] text-slate-400">{exp.dateISO}</span>
                                                </div>
                                                <p className="text-[11px] text-slate-600 truncate mt-0.5">{exp.description}</p>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="font-extrabold text-rose-700">
                                                    −{formatRupiah(exp.amount)}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteExpense(exp.id)}
                                                    className="p-1 text-slate-400 hover:text-rose-600"
                                                    title="Hapus catatan pengeluaran"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* TAB 3 ADMIN: DATABASE PELANGGAN                          */}
            {/* ======================================================== */}
            {adminSection === 'customers' && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                                <Users className="w-5 h-5 text-sky-600" />
                                <span>Database Pelanggan Terdaftar ({allCustomersMerged.length})</span>
                            </h3>
                            <p className="text-xs text-slate-500">
                                Daftar member pelanggan yang tersimpan otomatis saat mendaftar maupun membuat pesanan penjemputan.
                            </p>
                        </div>
                    </div>

                    {allCustomersMerged.length === 0 ? (
                        <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                            Belum ada pelanggan yang terdaftar di database.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {allCustomersMerged.map((cust) => {
                                const custOrders = orders.filter(
                                    (o) => (o.phone || '').replace(/[^0-9]/g, '') === cust.normalizedPhone
                                );
                                const cleanTel = (cust.phone || '').replace(/[^0-9]/g, '');
                                return (
                                    <div
                                        key={cust.normalizedPhone}
                                        className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5 flex flex-col justify-between"
                                    >
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-sm font-extrabold text-slate-900">
                                                    {cust.customerName}
                                                </span>
                                                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-extrabold">
                                                    {custOrders.length}x Order
                                                </span>
                                            </div>
                                            <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                                <span>{cust.phone}</span>
                                            </p>
                                            <p className="text-[11px] text-slate-600 flex items-start gap-1.5">
                                                <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                                                <span>{cust.address || 'Alamat belum diisi'}</span>
                                            </p>
                                        </div>

                                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                                            <span className="text-[10px] text-slate-400">
                                                Terdaftar: {cust.registeredDate || '-'}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <a
                                                    href={`tel:${cleanTel}`}
                                                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-bold"
                                                >
                                                    Telepon
                                                </a>
                                                <a
                                                    href={`https://wa.me/${cleanTel.replace(/^0/, '62')}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                                                >
                                                    WhatsApp
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ======================================================== */}
            {/* TAB 4 ADMIN: KOTAK LIVE CHAT WEBSITE                     */}
            {/* ======================================================== */}
            {adminSection === 'webchat' && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-slate-100">
                        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                            <MessageCircle className="w-5 h-5 text-sky-600" />
                            <span>Kotak Masuk Live Chat Pengunjung Website ({webChatThreads.length})</span>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Balas pertanyaan pelanggan yang menghubungi melalui tombol Live Chat di pojok kanan bawah website.
                        </p>
                    </div>

                    {webChatThreads.length === 0 ? (
                        <div className="p-10 text-center text-xs text-slate-500">
                            Belum ada pesan masuk dari pengunjung website.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
                            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100">
                                {webChatThreads.map((thread) => {
                                    const isSelected = activeWebChatThread?.threadId === thread.threadId;
                                    return (
                                        <button
                                            key={thread.threadId}
                                            type="button"
                                            onClick={() => setSelectedWebChatThreadId(thread.threadId)}
                                            className={`w-full text-left p-4 transition-colors ${isSelected ? 'bg-sky-50' : 'hover:bg-slate-50'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-extrabold text-slate-900">
                                                    {thread.customerName}
                                                </span>
                                                <span className="text-[10px] text-slate-400">
                                                    {thread.lastMessage?.timeStr}
                                                </span>
                                            </div>
                                            <span className="text-[11px] font-semibold text-sky-700 block">
                                                {thread.phone}
                                            </span>
                                            <p className="text-[11px] text-slate-500 truncate mt-1">
                                                {(thread.lastMessage?.text || '').replace(/\*/g, '')}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="lg:col-span-8 flex flex-col justify-between bg-slate-50">
                                {activeWebChatThread && (
                                    <>
                                        <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
                                            <div>
                                                <h4 className="text-xs font-extrabold text-slate-900">
                                                    {activeWebChatThread.customerName}
                                                </h4>
                                                <span className="text-[11px] text-slate-500">
                                                    {activeWebChatThread.phone}
                                                </span>
                                            </div>
                                            {activeWebChatThread.phone !== 'Tamu Website' && (
                                                <a
                                                    href={`https://wa.me/${activeWebChatThread.phone
                                                        .replace(/[^0-9]/g, '')
                                                        .replace(/^0/, '62')}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold"
                                                >
                                                    Lanjut ke WhatsApp
                                                </a>
                                            )}
                                        </div>

                                        <div className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[280px]">
                                            {activeWebChatThread.messages.map((msg) => {
                                                const isMine = msg.senderRole === 'admin';
                                                return (
                                                    <div
                                                        key={msg.id}
                                                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                                                    >
                                                        <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                                                            {msg.senderName} • {msg.timeStr}
                                                        </span>
                                                        <div
                                                            className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs whitespace-pre-line break-words leading-relaxed shadow-sm ${isMine
                                                                    ? 'bg-slate-900 text-amber-300 rounded-br-sm'
                                                                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                                                                }`}
                                                        >
                                                            {renderFormattedChatMessage(msg.text)}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <form
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                if (!adminWebChatDraft.trim()) return;
                                                onSendChatMessage(
                                                    activeWebChatThread.threadId,
                                                    'admin',
                                                    'Admin Chesa Laundry',
                                                    adminWebChatDraft
                                                );
                                                setAdminWebChatDraft('');
                                            }}
                                            className="p-3 bg-white border-t border-slate-200 flex gap-2"
                                        >
                                            <input
                                                type="text"
                                                value={adminWebChatDraft}
                                                onChange={(e) => setAdminWebChatDraft(e.target.value)}
                                                placeholder="Balas pesan pelanggan..."
                                                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                            />
                                            <button
                                                type="submit"
                                                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center gap-1"
                                            >
                                                <Send className="w-3.5 h-3.5" />
                                                <span>Kirim</span>
                                            </button>
                                        </form>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ======================================================== */}
            {/* TAB 5 ADMIN: PENGATURAN QRIS RESMI & PIN PEMILIK         */}
            {/* ======================================================== */}
            {adminSection === 'settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                        <div className="border-b border-slate-100 pb-3">
                            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                                <QrCode className="w-5 h-5 text-rose-600" />
                                <span>Unggah Poster QRIS Resmi Outlet</span>
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Unggah gambar/foto poster QRIS asli milik Chesa Laundry agar tampilan di layar pelanggan 100% identik dengan kartu QRIS fisik di outlet Anda.
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center space-y-3">
                            {customQrisImage ? (
                                <>
                                    <img
                                        src={customQrisImage}
                                        alt="Poster QRIS Resmi"
                                        className="max-h-72 object-contain rounded-xl border border-slate-300 bg-white p-2 shadow-sm"
                                    />
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                        <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold">
                                            <span>Ganti Gambar QRIS</span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={async (e) => {
                                                    const file = e.target.files?.[0];
                                                    if (!file) return;
                                                    const compressed = await compressImageDataUrl(file, 900, 0.8);
                                                    if (compressed) onSaveCustomQrisImage(compressed);
                                                }}
                                                className="hidden"
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => onSaveCustomQrisImage('')}
                                            className="px-3.5 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-extrabold"
                                        >
                                            Hapus & Gunakan Generator Standar
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                                        <ImageIcon className="w-7 h-7" />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-xs font-extrabold text-slate-800">
                                            Belum Ada Poster QRIS Kustom yang Diunggah
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            Saat ini pelanggan menggunakan QRIS dinamis standar (CHESA LAUNDRY - SMRG).
                                        </p>
                                    </div>
                                    <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-extrabold shadow-sm">
                                        <span>+ Pilih Foto / Poster QRIS Resmi</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={async (e) => {
                                                const file = e.target.files?.[0];
                                                if (!file) return;
                                                const compressed = await compressImageDataUrl(file, 900, 0.8);
                                                if (compressed) onSaveCustomQrisImage(compressed);
                                            }}
                                            className="hidden"
                                        />
                                    </label>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                        <div className="border-b border-slate-100 pb-3">
                            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                                <Lock className="w-5 h-5 text-sky-600" />
                                <span>Keamanan PIN Dashboard Pemilik</span>
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Perbarui kode PIN rahasia untuk mengakses halaman Dashboard Admin & Kurir Chesa Laundry.
                            </p>
                        </div>

                        <form
                            onSubmit={async (e) => {
                                e.preventDefault();
                                if (newPinDraft !== confirmPinDraft) {
                                    triggerToast('PIN Tidak Cocok', 'Konfirmasi PIN baru harus sama persis.');
                                    return;
                                }
                                const ok = await onChangeAdminPin(newPinDraft);
                                if (ok) {
                                    setNewPinDraft('');
                                    setConfirmPinDraft('');
                                }
                            }}
                            className="space-y-3"
                        >
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    PIN Baru (4 - 8 Digit Angka)
                                </label>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={8}
                                    required
                                    placeholder="••••••••"
                                    value={newPinDraft}
                                    onChange={(e) => setNewPinDraft(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Ulangi PIN Baru
                                </label>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={8}
                                    required
                                    placeholder="••••••••"
                                    value={confirmPinDraft}
                                    onChange={(e) => setConfirmPinDraft(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                            </div>

                            <button
                                type="submit"
                                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold shadow-sm"
                            >
                                Simpan Perubahan PIN Pemilik
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {previewProofImage && (
                <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-extrabold text-slate-900">Bukti Transfer QRIS Pelanggan</h3>
                            <button
                                onClick={() => setPreviewProofImage(null)}
                                className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 text-xs font-bold"
                            >
                                ✕
                            </button>
                        </div>
                        <img
                            src={previewProofImage}
                            alt="Bukti Transfer QRIS"
                            className="w-full max-h-80 object-contain rounded-2xl border border-slate-200 bg-slate-50"
                        />
                        <button
                            onClick={() => setPreviewProofImage(null)}
                            className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                        >
                            Tutup Preview
                        </button>
                    </div>
                </div>
            )}

            {adminActiveChatOrder && (
                <OrderChatModal
                    order={adminActiveChatOrder}
                    viewerRole="admin"
                    viewerName="Admin Chesa Laundry"
                    messages={chatsByOrder[adminActiveChatOrder.id] || []}
                    onSendMessage={onSendChatMessage}
                    onClose={() => setAdminChatOrderId(null)}
                />
            )}
        </div>
    );
}