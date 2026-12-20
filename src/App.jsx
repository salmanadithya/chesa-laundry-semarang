import { createPortal } from 'react-dom';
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
    Receipt,
    ClipboardCheck,
    Star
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
import { supabase } from './lib/supabase';
import {
    normalizePhoneId,
    isValidIndonesianPhone,
    formatDisplayPhone,
    buildWhatsAppUrl
} from './lib/phone';
import { OUTLET_CONFIG } from './lib/outletConfig';
import {
    firstPickupDate, formatPickupSchedule, getWibTime, normalizePickupSession,
    splitPickupQueue, validatePickupSchedule
} from './lib/pickupSchedule';
import { useOutletClock } from './hooks/useOutletClock';
import PickupSchedulePicker from './features/customer/PickupSchedulePicker';
import {
    ORDER_STATUS_META,
    getStatusMeta,
    sanitizeServiceQty,
    applyWeightRounding,
    calculateOrderEstimate
} from './lib/pricing';
import { searchAddressSemarang } from './lib/geoService';
import {
    calculateHaversineKm,
    validateServiceRadius,
    groupAndOptimizeCourierRoutes,
    fetchMemoizedOsrmPolyline
} from './lib/routeOptimizer';
import { buildDynamicQrisPayload, generateQrisDataUrl } from './lib/qris';
import { uploadPrivateMedia, getSignedMediaUrl } from './lib/storage';
import { getDynamicReportYears, exportFinanceWorkbookXlsx } from './lib/exportExcel';
import { summarizeCartSelection } from './lib/orderEstimate';
import { buildCekCucianUrl } from './lib/cekCucianLink';
import { filterAndSortAdminOrders, isPriorityOrder } from './lib/orderFilters';
import OrderQueueToolbar from './features/admin/OrderQueueToolbar';
import { buildAdminStatusWhatsAppUrl } from './lib/whatsappTemplates';
import {
    buildPickupChangeRequestMessage,
    buildReorderCartItems,
    canRequestPickupChange,
    formatFeedbackChatMessage,
    loadOrderFeedbackMap,
    saveOrderFeedback
} from './lib/customerOrderActions';
import OrderFeedbackModal from './features/customer/OrderFeedbackModal';
import { useToast } from './hooks/useToast';
import LeafletMapPicker from './components/LeafletMapPicker';
import ConfirmDialog from './components/ConfirmDialog';
import PrivacyPolicyModal from './components/PrivacyPolicyModal';
import AdminLoginForm from './features/admin/AdminLoginForm';
import { AdminChangePasswordCard, AdminResetPasswordScreen } from './features/admin/AdminPasswordPanel';
import DangerZoneSettings from './features/admin/DangerZoneSettings';

// ==========================================
// KONSTANTA MASTER DATA, OUTLET & HELPER
// ==========================================
const MY_ORDERS_KEY = 'chesa_laundry_my_order_ids_v2';
const CUSTOMER_ACCOUNT_KEY = 'chesa_laundry_customer_account_v2';

const OUTLET_INFO = {
    name: OUTLET_CONFIG.name,
    landmark: 'Outlet Pusat Pedalangan, Banyumanik',
    shortAddress: 'Jl. Durian Raya No. 15A, Pedalangan, Banyumanik',
    address: OUTLET_CONFIG.address,
    plusCode: 'WCMH+MR9, Pedalangan, Banyumanik, Semarang',
    operatingHours: `Senin - Minggu • ${OUTLET_CONFIG.operationalHours.label}`,
    phoneDisplay: OUTLET_CONFIG.whatsappDisplay,
    phoneRaw: '081219608267',
    whatsappNumber: OUTLET_CONFIG.whatsappNumber,
    lat: OUTLET_CONFIG.coordinates.lat,
    lng: OUTLET_CONFIG.coordinates.lng,
    googleMapsUrl: 'https://maps.app.goo.gl/yVFWmAhY4v74tYrDA'
};

const CHESA_QRIS_STATIC_PAYLOAD =
    '00020101021126610014COM.GO-JEK.WWW01189360091432862749240210G2862749240303UMI51440014ID.CO.QRIS.WWW0215ID10232862749240303UMI5204721653033605802ID5919CHESA LAUNDRY - SMRG6008SEMARANG61055026862070703A01630439C1';

function generateSafeId(prefix) {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    }
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;
}

const EXPENSE_CATEGORIES = [
    'Deterjen & Parfum',
    'Gas LPG & Listrik',
    'Plastik & Packaging',
    'BBM & Operasional Kurir',
    'Perawatan Mesin & Lainnya'
];

const QUICK_PRESET_LOCATIONS = OUTLET_CONFIG.presetLocations.map((p) => ({
    ...p,
    defaultAddress: p.streetHint
}));

const SERVICE_CATALOG = {
    kiloan: [
        { id: 'kl-lipat', name: 'Cuci Kering Lipat', category: 'kiloan', price: 4000, unit: 'kg', estHours: 48 },
        { id: 'kl-basah', name: 'Cuci Basah', category: 'kiloan', price: 3000, unit: 'kg', estHours: 24 },
        { id: 'kl-setrika', name: 'Cuci Setrika', category: 'kiloan', price: 6000, unit: 'kg', estHours: 48, badge: 'Terlaris' },
        { id: 'kl-setrika-saja', name: 'Setrika Saja', category: 'kiloan', price: 4000, unit: 'kg', estHours: 24 },
        { id: 'kl-kilat', name: 'Cuci Kilat (4 Jam)', category: 'kiloan', price: 10000, unit: 'kg', estHours: 4, badge: 'Express' },
        { id: 'kl-1hari', name: 'Cuci 1 Hari Selesai', category: 'kiloan', price: 8000, unit: 'kg', estHours: 24 }
    ],
    satuan: [
        { id: 'st-sprei', name: 'Sprei', category: 'satuan', price: 10000, unit: 'pcs', estHours: 48, badge: 'Baru' },
        { id: 'st-bedcover', name: 'Bed Cover', category: 'satuan', price: 15000, unit: 'pcs', estHours: 72 },
        { id: 'st-selimut', name: 'Selimut', category: 'satuan', price: 8000, unit: 'set', estHours: 48 },
        { id: 'st-sepatu', name: 'Sepatu', category: 'satuan', price: 20000, unit: 'pasang', estHours: 72 },
        { id: 'st-karpet', name: 'Karpet', category: 'satuan', price: 15000, unit: 'pcs', estHours: 72 },
        { id: 'st-boneka', name: 'Boneka', category: 'satuan', price: 10000, unit: 'pcs', estHours: 48 }
    ]
};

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

function getStatusBadgeConfig(status) {
    const meta = getStatusMeta(status);
    switch (status) {
        case 'MENUNGGU_JEMPUT':
            return {
                label: meta.shortLabel,
                color: meta.badgeClass,
                dot: 'bg-amber-500'
            };
        case 'DIJEMPUT':
            return {
                label: meta.label,
                color: meta.badgeClass,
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
        case 'PROSES_CUCI':
            return {
                label: ORDER_STATUS_META.PROSES_CUCI.shortLabel,
                color: ORDER_STATUS_META.PROSES_CUCI.badgeClass,
                dot: 'bg-sky-600'
            };
        case 'SELESAI_DIANTAR':
        case 'SIAP_DIANTAR':
        case 'DALAM_PERJALANAN':
            return {
                label: status === 'SIAP_DIANTAR' ? meta.shortLabel : 'Selesai & Diantar',
                color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                dot: 'bg-emerald-500'
            };
        case 'SELESAI':
            return {
                label: meta.shortLabel,
                color: meta.badgeClass,
                dot: 'bg-slate-500'
            };
        default:
            return {
                label: meta.label,
                color: meta.badgeClass,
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
// KOMPONEN PETA RUTE ADMIN (REACT-LEAFLET)
// ==========================================
function AdminRouteInteractiveMap({ optimizedRoute, deliveryOrders, routePolyline }) {
    const focusStop = optimizedRoute[0] || deliveryOrders[0] || null;
    const activeLat = focusStop ? Number(focusStop.lat) : OUTLET_INFO.lat;
    const activeLng = focusStop ? Number(focusStop.lng) : OUTLET_INFO.lng;

    return (
        <div className="p-3 bg-slate-50">
            <LeafletMapPicker
                readOnly
                lat={activeLat}
                lng={activeLng}
                routePolyline={routePolyline}
            />
        </div>
    );
}


function normalizeOrderItemRecord(itm, idx, orderId) {
    return {
        itemId: itm.id || itm.item_id || itm.itemId || `${orderId}-itm-${idx}`,
        serviceId: itm.service_id || itm.serviceId || 'kl-setrika',
        weightOrQty: Number(itm.weight_or_qty ?? itm.weightOrQty ?? 0),
        subtotal: Number(itm.subtotal ?? 0)
    };
}

function normalizeOrderRecord(raw) {
    if (!raw) return null;
    const id = raw.order_code || raw.orderCode || raw.id;
    const createdTs =
        raw.created_timestamp ||
        raw.createdTimestamp ||
        (raw.created_at ? new Date(raw.created_at).getTime() : Date.now());
    const createdDate =
        raw.created_date_iso ||
        raw.createdDateISO ||
        (raw.created_at ? String(raw.created_at).slice(0, 10) : getTodayDateISO());
    const createdTimeStr =
        raw.createdAt ||
        (raw.created_at
            ? new Date(raw.created_at).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit'
            }) + ' WIB'
            : '');
    const rawItems = Array.isArray(raw.order_items)
        ? raw.order_items
        : Array.isArray(raw.items)
            ? raw.items
            : [];

    return {
        id,
        dbId: raw.id,
        orderCode: raw.order_code || raw.orderCode || raw.id,
        customerName: raw.customer_name || raw.customerName || 'Pelanggan',
        phone: raw.customer_phone || raw.phone || '',
        address: raw.address || '',
        lat: Number(raw.lat ?? OUTLET_INFO.lat),
        lng: Number(raw.lng ?? OUTLET_INFO.lng),
        distanceKm: Number(raw.distance_km ?? raw.distanceKm ?? 0),
        pickupDate: raw.pickup_date || raw.pickupDate || createdDate,
        pickupSession: normalizePickupSession(
            raw.pickup_session || raw.pickup_slot || raw.pickupSession || raw.pickupSlot
        ),
        deliveryMode: raw.delivery_mode || raw.deliveryMode || 'PICKUP',
        deliveryFee: Number(raw.delivery_fee ?? raw.deliveryFee ?? 0),
        notes: raw.notes || '',
        status: raw.status || 'MENUNGGU_JEMPUT',
        totalPrice: Number(raw.total_price ?? raw.totalPrice ?? 0),
        isPaid: Boolean(raw.is_paid ?? raw.isPaid ?? false),
        paymentMethod: raw.payment_method || raw.paymentMethod || '',
        paymentProofNote: raw.payment_proof_note || raw.paymentProofNote || '',
        paymentProofImage: raw.payment_proof_image || raw.paymentProofImage || '',
        weighingPhotoUrl: raw.weighing_photo_url || raw.weighingPhotoUrl || '',
        productionStepIndex: Number(raw.production_step_index ?? raw.productionStepIndex ?? -1),
        createdDateISO: createdDate,
        paidDateISO: raw.paid_date_iso || raw.paidDateISO || null,
        createdTimestamp: createdTs,
        createdAt: createdTimeStr,
        estimatedFinish: raw.estimated_finish || raw.estimatedFinish || null,
        items: rawItems.map((itm, idx) => normalizeOrderItemRecord(itm, idx, id))
    };
}

function normalizeCustomerRecord(raw) {
    if (!raw) return null;
    const phoneVal = raw.phone || raw.normalized_phone || raw.normalizedPhone || raw.id || '';
    const normPhone = normalizePhoneId(raw.normalized_phone || raw.normalizedPhone || phoneVal);
    return {
        normalizedPhone: normPhone,
        phone: phoneVal,
        customerName: raw.customer_name || raw.customerName || raw.name || 'Pelanggan',
        address: raw.address || '',
        landmarkNotes: raw.landmark_notes || raw.landmarkNotes || '',
        lat: raw.lat !== undefined && raw.lat !== null ? Number(raw.lat) : OUTLET_INFO.lat,
        lng: raw.lng !== undefined && raw.lng !== null ? Number(raw.lng) : OUTLET_INFO.lng,
        registeredDate:
            raw.registered_date ||
            raw.registeredDate ||
            (raw.created_at ? String(raw.created_at).slice(0, 10) : getTodayDateISO()),
        updatedAt: raw.updated_at
            ? new Date(raw.updated_at).getTime()
            : raw.updatedAt || Date.now()
    };
}

function normalizeChatMessageRecord(raw) {
    if (!raw) return null;
    const ts = raw.timestamp || (raw.created_at ? new Date(raw.created_at).getTime() : Date.now());
    const timeStr =
        raw.time_str ||
        raw.timeStr ||
        new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    return {
        id: raw.id || `MSG-${ts}-${Math.random().toString(36).slice(2, 6)}`,
        threadId: raw.thread_id || raw.order_code || raw.order_id || raw.threadId || '',
        senderRole: raw.sender_role || raw.senderRole || 'customer',
        senderName: raw.sender_name || raw.senderName || 'Pelanggan',
        text: raw.text || raw.message || raw.body || raw.content || '',
        timeStr,
        timestamp: ts
    };
}

function normalizeManualIncomeRecord(raw) {
    if (!raw) return null;
    const ts = raw.timestamp || (raw.created_at ? new Date(raw.created_at).getTime() : Date.now());
    return {
        id: raw.id,
        customerName: raw.customer_name || raw.customerName || 'Pelanggan Walk-in Outlet',
        description: raw.description || '',
        amount: Number(raw.amount ?? 0),
        paymentMethod: raw.payment_method || raw.paymentMethod || 'TUNAI',
        dateISO:
            raw.date_iso ||
            raw.dateISO ||
            (raw.created_at ? String(raw.created_at).slice(0, 10) : getTodayDateISO()),
        timestamp: ts
    };
}

function normalizeExpenseRecord(raw) {
    if (!raw) return null;
    const ts = raw.timestamp || (raw.created_at ? new Date(raw.created_at).getTime() : Date.now());
    return {
        id: raw.id,
        category: raw.category || 'Lainnya',
        description: raw.description || '',
        amount: Number(raw.amount ?? 0),
        dateISO:
            raw.date_iso ||
            raw.dateISO ||
            (raw.created_at ? String(raw.created_at).slice(0, 10) : getTodayDateISO()),
        timestamp: ts
    };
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

    const targetPhoneDisplay =
        viewerRole === 'admin' ? formatDisplayPhone(order.phone) : OUTLET_INFO.phoneDisplay;
    const targetTel =
        viewerRole === 'admin' ? normalizePhoneId(order.phone) || order.phone : OUTLET_INFO.phoneRaw;
    const targetWaUrl =
        viewerRole === 'admin'
            ? buildWhatsAppUrl(order.phone)
            : buildWhatsAppUrl(OUTLET_INFO.whatsappNumber);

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
                            Kode Order: <strong className="text-amber-300">{order.id}</strong> • {targetPhoneDisplay}
                        </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <a
                            href={`tel:${targetTel}`}
                            className="p-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white"
                            title="Telepon Langsung"
                        >
                            <Phone className="w-4 h-4" />
                        </a>
                        <a
                            href={targetWaUrl}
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
    onOpenThread,
    onSendMessage
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [guestName, setGuestName] = useState('');
    const [draft, setDraft] = useState('');
    const [pos, setPos] = useState(() => {
        if (typeof window === 'undefined') return { x: 240, y: 480 };
        const isDesktop = window.innerWidth >= 1024;
        const launcherWidth = isDesktop ? 156 : 144;
        const bottomGap = isDesktop ? 84 : 132;
        return {
            x: Math.max(12, window.innerWidth - launcherWidth - 16),
            y: Math.max(12, window.innerHeight - bottomGap)
        };
    });

    const bottomRef = useRef(null);
    const draggingRef = useRef(false);
    const movedRef = useRef(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const openOnReleaseRef = useRef(false);

    const normalizedCustPhone = normalizePhoneId(
        customerAccount?.normalizedPhone || customerAccount?.phone || ''
    );
    const threadId = normalizedCustPhone ? `CS-${normalizedCustPhone}` : guestThreadId;
    const senderDisplayName =
        customerAccount?.customerName || guestName.trim() || 'Pengunjung Website';

    const clampToViewport = (rawX, rawY, openState) => {
        if (typeof window === 'undefined') return { x: rawX, y: rawY };
        const width = openState ? Math.min(376, window.innerWidth - 24) : 156;
        const height = openState ? Math.min(510, window.innerHeight - 28) : 52;
        const maxX = Math.max(12, window.innerWidth - width - 12);
        const maxY = Math.max(12, window.innerHeight - height - 12);
        return {
            x: Math.min(Math.max(12, rawX), maxX),
            y: Math.min(Math.max(12, rawY), maxY)
        };
    };

    useEffect(() => {
        setPos((prev) => clampToViewport(prev.x, prev.y, isOpen));
        const onResize = () => {
            setPos((prev) => clampToViewport(prev.x, prev.y, isOpen));
        };
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, [isOpen]);

    useEffect(() => {
        const handleMove = (clientX, clientY) => {
            if (!draggingRef.current) return;
            const dist = Math.hypot(
                clientX - dragStartRef.current.x,
                clientY - dragStartRef.current.y
            );
            if (dist > 5) {
                movedRef.current = true;
            }
            const nextX = clientX - dragOffsetRef.current.x;
            const nextY = clientY - dragOffsetRef.current.y;
            setPos(clampToViewport(nextX, nextY, isOpen));
        };

        const onMouseMove = (e) => {
            if (!draggingRef.current) return;
            e.preventDefault();
            handleMove(e.clientX, e.clientY);
        };

        const onTouchMove = (e) => {
            if (!draggingRef.current || !e.touches?.[0]) return;
            e.preventDefault();
            handleMove(e.touches[0].clientX, e.touches[0].clientY);
        };

        const onEnd = () => {
            if (!draggingRef.current) return;
            draggingRef.current = false;
            const shouldOpen = openOnReleaseRef.current && !movedRef.current;
            openOnReleaseRef.current = false;
            movedRef.current = false;
            if (shouldOpen) {
                setIsOpen(true);
            }
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onEnd);
        window.addEventListener('touchmove', onTouchMove, { passive: false });
        window.addEventListener('touchend', onEnd);

        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onEnd);
            window.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('touchend', onEnd);
        };
    }, [isOpen]);

    const startDrag = (clientX, clientY, openWhenClicked = false) => {
        draggingRef.current = true;
        movedRef.current = false;
        openOnReleaseRef.current = openWhenClicked;
        dragStartRef.current = { x: clientX, y: clientY };
        dragOffsetRef.current = {
            x: clientX - pos.x,
            y: clientY - pos.y
        };
    };

    useEffect(() => {
        if (isOpen) {
            onOpenThread?.(threadId);
        }
    }, [isOpen, threadId]);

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

    const widgetMarkup = (
        <div
            style={{
                position: 'fixed',
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                zIndex: 9999
            }}
        >
            {isOpen ? (
                <div className="w-[calc(100vw-24px)] sm:w-[376px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]">
                    {/* Header Deep Slate Navy + Drag Handle */}
                    <div
                        onMouseDown={(e) => {
                            if (e.button === 0) startDrag(e.clientX, e.clientY, false);
                        }}
                        onTouchStart={(e) => {
                            if (e.touches?.[0]) {
                                startDrag(e.touches[0].clientX, e.touches[0].clientY, false);
                            }
                        }}
                        title="Tahan & geser header ini untuk memindahkan jendela chat"
                        className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-2.5 select-none cursor-grab active:cursor-grabbing border-b border-slate-800"
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="relative w-9 h-9 rounded-xl bg-sky-600/20 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
                                <MessageCircle className="w-4 h-4" />
                                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                            </div>
                            <div className="min-w-0">
                                <h4 className="text-[13px] font-bold text-white tracking-tight truncate">
                                    Live Chat Chesa Laundry
                                </h4>
                                <p className="text-[11px] text-slate-300 truncate">
                                    Admin & Bot Online • ⋮⋮ Geser header
                                </p>
                            </div>
                        </div>

                        <div
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5 shrink-0"
                        >
                            <a
                                href={`tel:${OUTLET_INFO.phoneRaw}`}
                                className="w-9 h-9 rounded-xl bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center transition-colors"
                                title={`Telepon ${OUTLET_INFO.phoneDisplay}`}
                                aria-label={`Telepon ${OUTLET_INFO.phoneDisplay}`}
                            >
                                <Phone className="w-4 h-4" />
                            </a>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center transition-colors"
                                aria-label="Tutup Live Chat"
                            >
                                ✕
                            </button>
                        </div>
                    </div>

                    {/* Input Nama Pengunjung (Jika Belum Login) */}
                    {!customerAccount && (
                        <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
                            <input
                                type="text"
                                aria-label="Nama Anda (opsional sebelum chat)"
                                placeholder="Nama Anda (opsional sebelum mulai chat)..."
                                value={guestName}
                                onChange={(e) => setGuestName(e.target.value)}
                                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20"
                            />
                        </div>
                    )}

                    {/* Area Percakapan */}
                    <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/80 min-h-[230px] max-h-[310px]">
                        <div className="flex flex-col items-start">
                            <span className="text-[11px] font-medium text-slate-600 mb-1 px-1">
                                Admin Chesa Laundry • Sapaan Awal
                            </span>
                            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm p-3.5 text-xs text-slate-700 shadow-sm leading-relaxed space-y-2">
                                <p>
                                    Hai{customerAccount?.customerName ? `, Kak ${customerAccount.customerName}` : ''}! 👋 Selamat datang di{' '}
                                    <strong className="text-slate-900">Chesa Laundry</strong>! 🧺 Ada yang bisa kami bantu hari ini?
                                </p>
                                <p>
                                    Silakan tulis pesan di bawah ini, atau butuh respon lebih cepat? Langsung hubungi WhatsApp kami di{' '}
                                    <strong className="text-slate-900 tabular-nums">{OUTLET_INFO.phoneDisplay}</strong>.
                                </p>
                                <p className="text-[11px] text-slate-600 pt-1 border-t border-slate-100">
                                    📍 Jl. Durian Raya No. 15A, Pedalangan.
                                    <br />
                                    Yuk, percayakan urusan pakaian bersih dan wangi kepada Chesa Laundry! ✨
                                </p>
                                <p className="font-bold text-sky-700 text-[11px]">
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
                                    <span className="text-[11px] font-medium text-slate-600 mb-1 px-1 tabular-nums">
                                        {msg.senderName} • {msg.timeStr}
                                    </span>
                                    <div
                                        className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line shadow-sm ${
                                            isMine
                                                ? 'bg-sky-600 text-white rounded-br-sm'
                                                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                                        }`}
                                    >
                                        {msg.text}
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={bottomRef} />
                    </div>

                    {/* Pertanyaan Cepat */}
                    <div className="px-3 py-2.5 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
                        {quickQuestions.map((q) => (
                            <button
                                key={q}
                                type="button"
                                onClick={() => onSendMessage(threadId, 'customer', senderDisplayName, q)}
                                className="min-h-[32px] px-3 py-1 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-semibold whitespace-nowrap transition-colors shrink-0"
                            >
                                {q}
                            </button>
                        ))}
                    </div>

                    {/* Input Pesan */}
                    <form
                        onSubmit={handleSend}
                        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
                    >
                        <input
                            type="text"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            aria-label="Tulis pesan ke Chesa Laundry"
                            placeholder="Tulis pesan ke Chesa Laundry..."
                            className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-500/20"
                        />
                        <button
                            type="submit"
                            className="min-h-[42px] px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white text-xs font-semibold flex items-center justify-center shrink-0 shadow-sm transition-all"
                            aria-label="Kirim pesan"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="w-4 h-4"
                            >
                                <path d="M22 2 11 13" />
                                <path d="M22 2 15 22 11 13 2 9 22 2z" />
                            </svg>
                        </button>
                    </form>
                </div>
            ) : (
                <div
                    role="button"
                    tabIndex={0}
                    onMouseDown={(e) => {
                        if (e.button === 0) startDrag(e.clientX, e.clientY, true);
                    }}
                    onTouchStart={(e) => {
                        if (e.touches?.[0]) {
                            startDrag(e.touches[0].clientX, e.touches[0].clientY, true);
                        }
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setIsOpen(true);
                    }}
                    title="Klik untuk buka Live Chat • Tahan & geser untuk pindah posisi"
                    aria-label="Live Chat Chesa Laundry (Klik untuk membuka, tahan dan geser untuk memindahkan)"
                    className="min-h-[48px] pl-2.5 pr-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white shadow-xl border border-slate-700/80 flex items-center gap-2.5 select-none cursor-grab active:cursor-grabbing transition-colors"
                >
                    <span className="relative w-8 h-8 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                        <MessageCircle className="w-4 h-4" />
                        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                    </span>
                    <div className="flex flex-col text-left leading-tight">
                        <span className="text-xs font-bold text-white">Live Chat</span>
                        <span className="text-[10px] text-slate-300">⋮⋮ Geser</span>
                    </div>
                </div>
            )}
        </div>
    );

    if (typeof document !== 'undefined') {
        return createPortal(widgetMarkup, document.body);
    }
    return widgetMarkup;
}

// ==========================================
// HALAMAN PEMBUKA / LANDING & AUTH PELANGGAN
// ==========================================
function CustomerLandingView({
    onLoginAccount,
    onRegisterAccount,
    onResetCustomerPin,
    onContinueAsGuest,
    triggerToast
}) {
    const [authTab, setAuthTab] = useState('login'); // 'login' | 'register' | 'forgot'
    const [phoneInput, setPhoneInput] = useState('');
    const [nameInput, setNameInput] = useState('');
    const [pinInput, setPinInput] = useState('');
    const [resetOrderCodeInput, setResetOrderCodeInput] = useState('');
    const [addressInput, setAddressInput] = useState('');
    const [pdpConsent, setPdpConsent] = useState(false);
    const [showPrivacyModal, setShowPrivacyModal] = useState(false);
    const [authError, setAuthError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleAuthSubmit = async (e) => {
        e.preventDefault();
        setAuthError('');

        if (!phoneInput.trim() || !isValidIndonesianPhone(phoneInput)) {
            setAuthError('Masukkan Nomor WhatsApp Indonesia yang valid (contoh: 081219608267).');
            return;
        }
        if (pinInput.trim().length < 4) {
            setAuthError('Sandi / PIN wajib diisi minimal 4 karakter.');
            return;
        }

        setIsSubmitting(true);
        try {
            if (authTab === 'login') {
                const res = await onLoginAccount(phoneInput, pinInput);
                if (!res.ok) {
                    setAuthError(res.message);
                    if (res.code === 'PIN_NOT_SET') {
                        setAuthTab('forgot');
                    }
                    return;
                }
                triggerToast(
                    `Selamat Datang Kembali, ${res.profile.customerName}!`,
                    'Data profil, alamat penjemputan, dan riwayat cucian Anda berhasil dimuat.'
                );
            } else if (authTab === 'forgot') {
                const res = await onResetCustomerPin({
                    phone: phoneInput,
                    orderCode: resetOrderCodeInput,
                    newPin: pinInput
                });
                if (!res.ok) {
                    setAuthError(res.message);
                    return;
                }
                triggerToast(
                    'Sandi Berhasil Diatur Ulang!',
                    `Selamat datang kembali, ${res.profile.customerName}. Anda otomatis masuk dengan sandi baru.`
                );
            } else {
                if (!nameInput.trim()) {
                    setAuthError('Nama Lengkap wajib diisi untuk mendaftar akun member baru.');
                    return;
                }
                if (!pdpConsent) {
                    setAuthError('Anda harus menyetujui Kebijakan Privasi (UU PDP) untuk mendaftar.');
                    return;
                }
                const res = await onRegisterAccount({
                    phone: phoneInput,
                    customerName: nameInput,
                    pin: pinInput,
                    address: addressInput,
                    pdpConsent
                });
                if (!res.ok) {
                    setAuthError(res.message);
                    return;
                }
                triggerToast(
                    `Pendaftaran Berhasil, ${res.profile.customerName}!`,
                    'Akun & sandi Anda sudah tersimpan aman ke database Chesa Laundry.'
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const waResetFallbackUrl = buildWhatsAppUrl(
        OUTLET_INFO.whatsappNumber,
        `Halo Admin Chesa Laundry, saya lupa sandi akun member saya (No. WA: ${phoneInput || '-'
        }). Mohon bantu atur ulang sandi akun saya.`
    );

    const orderSteps = [
        {
            step: '01',
            title: 'Pilih Layanan & Titik Jemput',
            desc: `Tentukan jenis cucian, tanggal & sesi jemput, lalu geser pin merah di dalam radius ${MAX_SERVICE_RADIUS_KM} km dari outlet.`
        },
        {
            step: '02',
            title: 'Kurir Jemput & Timbang di Outlet',
            desc: 'Kurir menjemput cucian sesuai rute terdekat per sesi dan menimbang akurat di outlet Jl. Durian Raya No. 15A.'
        },
        {
            step: '03',
            title: 'Bayar Praktis via QRIS / COD',
            desc: 'Tagihan otomatis muncul di halaman pesanan Anda. Scan QRIS dinamis atau pilih bayar tunai saat diantar.'
        },
        {
            step: '04',
            title: 'Pantau Progres & Antar Sampai Pintu',
            desc: 'Pantau status Cuci → Packing → Siap Diantar → Dalam Perjalanan hingga cucian wangi tiba di lokasi Anda.'
        }
    ];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between space-y-6 relative overflow-hidden">
                    <div className="space-y-4 relative z-10">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-extrabold">
                            <Award className="w-4 h-4" />
                            <span>Gratis Antar Jemput Min. 3 Kg • Radius {MAX_SERVICE_RADIUS_KM} Km Banyumanik & Tembalang</span>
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
                                href={buildWhatsAppUrl(
                                    OUTLET_INFO.whatsappNumber,
                                    'Halo Admin Chesa Laundry, saya ingin bertanya tentang layanan jemput cucian.'
                                )}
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
                                    : authTab === 'forgot'
                                        ? 'Atur Ulang Sandi Akun'
                                        : 'Daftar Member Chesa Laundry'}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                {authTab === 'login'
                                    ? 'Masukkan nomor WhatsApp dan sandi yang sudah terdaftar.'
                                    : authTab === 'forgot'
                                        ? 'Verifikasi menggunakan Nomor WhatsApp terdaftar dan salah satu Kode Order Anda.'
                                        : 'Buat akun member dengan sandi minimal 4 karakter agar riwayat & profil Anda aman.'}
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

                            {authTab === 'forgot' && (
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Kode Order Terakhir (Verifikasi Kepemilikan) *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Contoh: ORD-8A12BC34"
                                        value={resetOrderCodeInput}
                                        onChange={(e) => setResetOrderCodeInput(e.target.value)}
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>
                            )}

                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-xs font-bold text-slate-700">
                                        {authTab === 'login'
                                            ? 'Sandi / PIN *'
                                            : authTab === 'forgot'
                                                ? 'Sandi / PIN Baru (Min. 4 Karakter) *'
                                                : 'Buat Sandi / PIN (Min. 4 Karakter) *'}
                                    </label>
                                    {authTab === 'login' && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setAuthTab('forgot');
                                                setPinInput('');
                                                setAuthError('');
                                            }}
                                            className="text-[11px] font-bold text-sky-600 hover:text-sky-700 hover:underline"
                                        >
                                            Lupa sandi?
                                        </button>
                                    )}
                                </div>
                                <div className="relative">
                                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                                    <input
                                        type="password"
                                        required
                                        minLength={4}
                                        maxLength={20}
                                        placeholder="Minimal 4 karakter"
                                        value={pinInput}
                                        onChange={(e) => setPinInput(e.target.value)}
                                        className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>
                            </div>

                            {authTab === 'register' && (
                                <>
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

                                    <div className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                                        <input
                                            id="landing-pdp-consent"
                                            type="checkbox"
                                            checked={pdpConsent}
                                            onChange={(e) => setPdpConsent(e.target.checked)}
                                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                        />
                                        <label
                                            htmlFor="landing-pdp-consent"
                                            className="text-[11px] text-slate-700 leading-snug"
                                        >
                                            Saya menyetujui{' '}
                                            <button
                                                type="button"
                                                onClick={() => setShowPrivacyModal(true)}
                                                className="font-bold text-sky-700 underline hover:text-sky-800"
                                            >
                                                Kebijakan Privasi & Perlindungan Data (UU PDP)
                                            </button>{' '}
                                            Chesa Laundry.
                                        </label>
                                    </div>
                                </>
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
                                            {authTab === 'login'
                                                ? 'Masuk & Mulai Order'
                                                : authTab === 'forgot'
                                                    ? 'Simpan Sandi Baru & Masuk'
                                                    : 'Simpan Akun & Mulai Order'}
                                        </span>
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                        {authTab === 'forgot' ? (
                            <>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAuthTab('login');
                                        setAuthError('');
                                    }}
                                    className="font-bold text-sky-600 hover:underline"
                                >
                                    ← Kembali ke Masuk Akun
                                </button>
                                <a
                                    href={waResetFallbackUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-bold text-emerald-700 hover:underline"
                                >
                                    Lupa kode order? Reset via WA Admin
                                </a>
                            </>
                        ) : (
                            <span>Belum punya akun? Klik tab "Daftar Member Baru" di atas.</span>
                        )}
                    </div>
                </div>
            </div>

            <PrivacyPolicyModal open={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} />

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
        const scheduleList = OUTLET_CONFIG.pickupSessions.map((slot) => `• ${slot.label}`).join('\n');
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
const calcHaversineKm = calculateHaversineKm;

function optimizePickupRoute(pickupOrders = []) {
    if (!Array.isArray(pickupOrders) || pickupOrders.length === 0) return [];
    const remaining = [...pickupOrders];
    const ordered = [];
    let curLat = OUTLET_CONFIG?.coordinates?.lat ?? -7.0566;
    let curLng = OUTLET_CONFIG?.coordinates?.lng ?? 110.4272;

    while (remaining.length > 0) {
        let bestIdx = 0;
        let bestKm = Infinity;
        for (let i = 0; i < remaining.length; i++) {
            const stop = remaining[i];
            const sLat = Number(stop.lat);
            const sLng = Number(stop.lng);
            const dist =
                Number.isFinite(sLat) && Number.isFinite(sLng)
                    ? calculateHaversineKm(curLat, curLng, sLat, sLng)
                    : 999;
            if (dist < bestKm) {
                bestKm = dist;
                bestIdx = i;
            }
        }
        const [nextStop] = remaining.splice(bestIdx, 1);
        const legKm = Number.isFinite(bestKm) && bestKm < 999 ? +bestKm.toFixed(2) : 0.5;
        const legEta = Math.max(2, Math.round(legKm * 3.5));
        ordered.push({
            ...nextStop,
            legKm,
            legEta
        });
        if (Number.isFinite(Number(nextStop.lat)) && Number.isFinite(Number(nextStop.lng))) {
            curLat = Number(nextStop.lat);
            curLng = Number(nextStop.lng);
        }
    }
    return ordered;
}

const MAX_SERVICE_RADIUS_KM = OUTLET_CONFIG?.deliveryRules?.maxRadiusKm ?? 5;

async function compressImageDataUrl(file, maxDimOrOptions = 1280, qualityArg = 0.82) {
    if (!file) throw new Error('File gambar tidak ditemukan.');
    const maxDim =
        typeof maxDimOrOptions === 'object' && maxDimOrOptions !== null
            ? Number(maxDimOrOptions.maxWidth || maxDimOrOptions.maxDim || 1280)
            : Number(maxDimOrOptions) || 1280;
    const quality =
        typeof maxDimOrOptions === 'object' && maxDimOrOptions !== null
            ? Number(maxDimOrOptions.quality || qualityArg)
            : Number(qualityArg) || 0.82;

    const rawDataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.readAsDataURL(file);
    });

    return await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            try {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    if (width >= height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, width);
                canvas.height = Math.max(1, height);
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(rawDataUrl);
                    return;
                }
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const outputMime = 'image/jpeg';
                resolve(canvas.toDataURL(outputMime, quality));
            } catch (_) {
                resolve(rawDataUrl);
            }
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
    });
}

export default function App() {
    const detectAdminRoute = () => {
        const params = new URLSearchParams(window.location.search);
        const hash = window.location.hash.toLowerCase();
        return params.get('role') === 'admin' || hash.includes('admin');
    };

    const [isAdminRoute, setIsAdminRoute] = useState(detectAdminRoute);
    const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
    const [isCheckingAdminSession, setIsCheckingAdminSession] = useState(true);
    const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
    const [secretTapCount, setSecretTapCount] = useState(0);
    const [isCloudConnected, setIsCloudConnected] = useState(Boolean(supabase));
    const [cloudSyncError, setCloudSyncError] = useState('');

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

    const { toast, triggerToast, dismissToast } = useToast(4500);

    const loadMemberOrders = async (rawPhone) => {
        const normalizedPhone = normalizePhoneId(rawPhone);
        if (!supabase || !normalizedPhone) return [];
        try {
            const { data, error } = await supabase.rpc('get_member_orders', {
                p_phone: normalizedPhone
            });
            if (error) {
                console.error('Gagal memuat riwayat pesanan member:', error);
                return [];
            }
            const list = Array.isArray(data)
                ? data.map(normalizeOrderRecord).filter(Boolean)
                : [];
            list.sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0));
            setOrders((prev) => {
                const map = new Map(prev.map((o) => [o.id, o]));
                list.forEach((o) => map.set(o.id, o));
                return Array.from(map.values()).sort(
                    (a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0)
                );
            });
            if (list.length > 0) {
                setMyOrderIds((prev) =>
                    Array.from(new Set([...list.map((o) => o.id), ...prev]))
                );
            }
            return list;
        } catch (err) {
            console.error('Error loadMemberOrders:', err);
            return [];
        }
    };

    const loadThreadMessages = async (threadId) => {
        if (!supabase || !threadId) return [];
        try {
            const { data, error } = await supabase.rpc('get_order_messages', {
                p_thread_id: threadId
            });
            if (error) {
                console.error('Gagal memuat pesan chat:', error);
                return [];
            }
            const normalizedMsgs = Array.isArray(data)
                ? data.map(normalizeChatMessageRecord).filter(Boolean)
                : [];
            normalizedMsgs.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
            setChatsByOrder((prev) => ({
                ...prev,
                [threadId]: normalizedMsgs
            }));
            return normalizedMsgs;
        } catch (err) {
            console.error('Error loadThreadMessages:', err);
            return [];
        }
    };

    const verifyAdminSession = async (session) => {
        if (!supabase || !session?.user) {
            setIsAdminAuthenticated(false);
            return false;
        }
        try {
            const { data: adminRow, error } = await supabase
                .from('admin_users')
                .select('user_id, email, role')
                .eq('user_id', session.user.id)
                .eq('role', 'admin')
                .maybeSingle();
            const isValid = !error && Boolean(adminRow);
            setIsAdminAuthenticated(isValid);
            return isValid;
        } catch (err) {
            console.error('Gagal memverifikasi role admin:', err);
            setIsAdminAuthenticated(false);
            return false;
        }
    };

    // Verifikasi Sesi Auth Admin via Supabase Auth + tabel admin_users
    useEffect(() => {
        if (!supabase) {
            setIsCheckingAdminSession(false);
            return;
        }
        let isMounted = true;

        supabase.auth
            .getSession()
            .then(async ({ data }) => {
                if (!isMounted) return;
                await verifyAdminSession(data?.session || null);
                if (isMounted) setIsCheckingAdminSession(false);
            })
            .catch(() => {
                if (isMounted) {
                    setIsAdminAuthenticated(false);
                    setIsCheckingAdminSession(false);
                }
            });

        const { data: authListener } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                if (!isMounted) return;
                if (event === 'PASSWORD_RECOVERY') setIsPasswordRecovery(true);
                await verifyAdminSession(session || null);
                if (isMounted) setIsCheckingAdminSession(false);
            }
        );

        return () => {
            isMounted = false;
            authListener?.subscription?.unsubscribe();
        };
    }, []);

    // Inisialisasi Portal Pelanggan: Muat pesanan member (jika login) & pengaturan QRIS publik
    useEffect(() => {
        if (!supabase) return;
        setIsCloudConnected(true);

        const loadPublicSettings = async () => {
            try {
                const { data: qrisRow } = await supabase
                    .from('chesa_settings')
                    .select('data')
                    .eq('id', 'qris')
                    .maybeSingle();
                if (typeof qrisRow?.data?.imageDataUrl === 'string') {
                    setCustomQrisImage(qrisRow.data.imageDataUrl);
                }
            } catch {
                // abaikan jika tabel pengaturan belum tersedia
            }
        };
        loadPublicSettings();

        if (customerAccount) {
            const phoneToLoad = normalizePhoneId(
                customerAccount.normalizedPhone || customerAccount.phone || ''
            );
            if (phoneToLoad) {
                loadMemberOrders(phoneToLoad);
            }
        }
    }, []);

    // Sinkronisasi Penuh & Realtime (KHUSUS KETIKA SESI ADMIN AKTIF)
    useEffect(() => {
        if (!supabase || !isAdminAuthenticated) return;
        let isMounted = true;

        const fetchAdminOrders = async () => {
            let res = await supabase.from('orders').select('*, order_items(*)');
            if (res.error) {
                res = await supabase.from('orders').select('*');
            }
            return res;
        };

        const loadAdminCloudData = async () => {
            try {
                const [ordersRes, customersRes, messagesRes, incomesRes, expensesRes] =
                    await Promise.all([
                        fetchAdminOrders(),
                        supabase.from('customers').select('*'),
                        supabase.from('messages').select('*'),
                        supabase.from('manual_incomes').select('*'),
                        supabase.from('expenses').select('*')
                    ]);

                if (!isMounted) return;

                const firstError =
                    ordersRes.error ||
                    customersRes.error ||
                    messagesRes.error ||
                    incomesRes.error ||
                    expensesRes.error;

                if (firstError) {
                    console.error('Supabase admin fetch error:', firstError);
                    setIsCloudConnected(false);
                    setCloudSyncError('Koneksi cloud terganggu. Periksa jaringan internet.');
                    return;
                }

                // 1. Pesanan + Item Timbangan
                const cloudOrders = (ordersRes.data || [])
                    .map(normalizeOrderRecord)
                    .filter(Boolean);
                cloudOrders.sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0));
                setOrders(cloudOrders);

                // 2. Database Pelanggan
                const cloudCusts = (customersRes.data || [])
                    .map(normalizeCustomerRecord)
                    .filter(Boolean);
                cloudCusts.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
                setCustomersList(cloudCusts);

                // 3. Pesan Chat Relasional
                const groupedChats = {};
                (messagesRes.data || []).forEach((row) => {
                    const msg = normalizeChatMessageRecord(row);
                    if (!msg || !msg.threadId) return;
                    if (!groupedChats[msg.threadId]) groupedChats[msg.threadId] = [];
                    groupedChats[msg.threadId].push(msg);
                });
                Object.keys(groupedChats).forEach((tid) => {
                    groupedChats[tid].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
                });
                setChatsByOrder(groupedChats);

                // 4. Pemasukan Manual / Walk-in Outlet
                const cloudIncomes = (incomesRes.data || [])
                    .map(normalizeManualIncomeRecord)
                    .filter(Boolean);
                cloudIncomes.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                setManualIncomes(cloudIncomes);

                // 5. Pengeluaran Operasional
                const cloudExpenses = (expensesRes.data || [])
                    .map(normalizeExpenseRecord)
                    .filter(Boolean);
                cloudExpenses.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                setExpensesList(cloudExpenses);

                setIsCloudConnected(true);
                setCloudSyncError('');
            } catch (err) {
                if (!isMounted) return;
                console.error('Supabase admin sync error:', err);
                setIsCloudConnected(false);
                setCloudSyncError('Koneksi cloud terganggu. Periksa jaringan internet.');
            }
        };

        loadAdminCloudData();

        const refreshAdminOrders = async () => {
            const res = await fetchAdminOrders();
            if (!isMounted || res.error) return;
            const cloudOrders = (res.data || []).map(normalizeOrderRecord).filter(Boolean);
            cloudOrders.sort((a, b) => (b.createdTimestamp || 0) - (a.createdTimestamp || 0));
            setOrders(cloudOrders);
        };

        const channel = supabase
            .channel('chesa-admin-realtime')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'orders' },
                () => {
                    refreshAdminOrders();
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'order_items' },
                () => {
                    refreshAdminOrders();
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'customers' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedId = normalizePhoneId(
                            payload.old?.normalized_phone || payload.old?.phone || payload.old?.id || ''
                        );
                        if (!deletedId) return;
                        setCustomersList((prev) =>
                            prev.filter((c) => c.normalizedPhone !== deletedId)
                        );
                        return;
                    }
                    const item = normalizeCustomerRecord(payload.new);
                    if (!item?.normalizedPhone) return;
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
                { event: '*', schema: 'public', table: 'messages' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedMsgId = payload.old?.id;
                        if (!deletedMsgId) return;
                        setChatsByOrder((prev) => {
                            const next = { ...prev };
                            Object.keys(next).forEach((tid) => {
                                next[tid] = next[tid].filter((m) => m.id !== deletedMsgId);
                            });
                            return next;
                        });
                        return;
                    }
                    const msg = normalizeChatMessageRecord(payload.new);
                    if (!msg?.threadId) return;
                    setChatsByOrder((prev) => {
                        const currentList = Array.isArray(prev[msg.threadId])
                            ? prev[msg.threadId]
                            : [];
                        const filtered = currentList.filter(
                            (m) =>
                                m.id !== msg.id &&
                                !(
                                    m.senderRole === msg.senderRole &&
                                    m.text === msg.text &&
                                    Math.abs((m.timestamp || 0) - (msg.timestamp || 0)) < 15000
                                )
                        );
                        const nextList = [...filtered, msg].sort(
                            (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
                        );
                        return { ...prev, [msg.threadId]: nextList };
                    });
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'manual_incomes' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedId = payload.old?.id;
                        if (!deletedId) return;
                        setManualIncomes((prev) => prev.filter((m) => m.id !== deletedId));
                        return;
                    }
                    const item = normalizeManualIncomeRecord(payload.new);
                    if (!item?.id) return;
                    setManualIncomes((prev) => {
                        const next = [item, ...prev.filter((m) => m.id !== item.id)];
                        next.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                        return next;
                    });
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'expenses' },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        const deletedId = payload.old?.id;
                        if (!deletedId) return;
                        setExpensesList((prev) => prev.filter((e) => e.id !== deletedId));
                        return;
                    }
                    const item = normalizeExpenseRecord(payload.new);
                    if (!item?.id) return;
                    setExpensesList((prev) => {
                        const next = [item, ...prev.filter((e) => e.id !== item.id)];
                        next.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                        return next;
                    });
                }
            )
            .subscribe();

        return () => {
            isMounted = false;
            supabase.removeChannel(channel);
        };
    }, [isAdminAuthenticated]);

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

    const registerMyOrderId = (orderId) => {
        setMyOrderIds((prev) => (prev.includes(orderId) ? prev : [orderId, ...prev]));
    };

    const handleSaveCustomerAccount = async (profileData) => {
        if (!customerAccount) return null;
        const normalizedPhone = normalizePhoneId(
            profileData.phone || customerAccount.normalizedPhone || customerAccount.phone
        );
        if (!normalizedPhone) return null;

        const accountPayload = {
            ...customerAccount,
            phone: profileData.phone?.trim() || customerAccount.phone,
            normalizedPhone,
            customerName: profileData.customerName?.trim() || customerAccount.customerName,
            address: profileData.address ?? customerAccount.address ?? '',
            landmarkNotes: profileData.landmarkNotes ?? customerAccount.landmarkNotes ?? '',
            lat: profileData.lat ?? customerAccount.lat ?? OUTLET_INFO.lat,
            lng: profileData.lng ?? customerAccount.lng ?? OUTLET_INFO.lng,
            updatedAt: Date.now()
        };

        setCustomerAccount(accountPayload);
        try {
            sessionStorage.setItem(CUSTOMER_ACCOUNT_KEY, JSON.stringify(accountPayload));
        } catch (err) {
            console.error('Gagal menyimpan sesi akun pelanggan:', err);
        }

        if (supabase) {
            try {
                await supabase.rpc('member_update_profile', {
                    p_phone: normalizedPhone,
                    p_name: accountPayload.customerName,
                    p_address: accountPayload.address,
                    p_landmark_notes: accountPayload.landmarkNotes,
                    p_lat: accountPayload.lat,
                    p_lng: accountPayload.lng
                });
            } catch {
                // abaikan jika RPC opsional tidak tersedia
            }
        }
        return accountPayload;
    };

    const handleRegisterCustomerAccount = async (regData) => {
        const normalizedPhone = normalizePhoneId(regData.phone || '');
        if (!isValidIndonesianPhone(regData.phone || '')) {
            return {
                ok: false,
                message: 'Masukkan Nomor WhatsApp Indonesia yang valid (contoh: 081219608267).'
            };
        }
        if (!regData.customerName || !regData.customerName.trim()) {
            return { ok: false, message: 'Nama Lengkap wajib diisi untuk mendaftar.' };
        }
        if (!regData.pdpConsent) {
            return {
                ok: false,
                message: 'Anda harus menyetujui Kebijakan Privasi (UU PDP) untuk mendaftar.'
            };
        }
        if (!supabase) {
            return { ok: false, message: 'Konfigurasi database Supabase belum tersedia.' };
        }

        try {
            const { data, error } = await supabase.rpc('member_register', {
                p_name: regData.customerName.trim(),
                p_phone: normalizedPhone,
                p_pin: (regData.pin || '').trim(),
                p_address: (regData.address || '').trim(),
                p_landmark_notes: (regData.landmarkNotes || '').trim(),
                p_lat: regData.lat ?? OUTLET_INFO.lat,
                p_lng: regData.lng ?? OUTLET_INFO.lng,
                p_pdp_consent: Boolean(regData.pdpConsent)
            });

            if (error) {
                return {
                    ok: false,
                    message: error.message || 'Gagal mendaftarkan akun member baru.'
                };
            }
            if (data && data.ok === false) {
                return { ok: false, message: data.message || 'Pendaftaran gagal.' };
            }

            const rawProfile =
                data?.customer || data?.profile || (Array.isArray(data) ? data[0] : data) || {};
            const normalizedProfile = normalizeCustomerRecord({
                ...rawProfile,
                normalized_phone: rawProfile.normalized_phone || normalizedPhone,
                phone: rawProfile.phone || regData.phone.trim(),
                customer_name: rawProfile.customer_name || regData.customerName.trim(),
                address: rawProfile.address ?? (regData.address || '').trim(),
                landmark_notes: rawProfile.landmark_notes ?? (regData.landmarkNotes || '').trim(),
                lat: rawProfile.lat ?? regData.lat ?? OUTLET_INFO.lat,
                lng: rawProfile.lng ?? regData.lng ?? OUTLET_INFO.lng
            });

            setCustomerAccount(normalizedProfile);
            setHasEnteredPortal(true);
            try {
                sessionStorage.setItem(CUSTOMER_ACCOUNT_KEY, JSON.stringify(normalizedProfile));
            } catch (err) {
                console.error('Gagal menyimpan sesi akun pelanggan:', err);
            }

            await loadMemberOrders(normalizedPhone);
            return { ok: true, profile: normalizedProfile };
        } catch (err) {
            console.error('Error member_register:', err);
            return { ok: false, message: 'Terjadi gangguan jaringan saat mendaftar.' };
        }
    };

    const handleLoginCustomerAccount = async (phoneInput, pinInput = '') => {
        const normalizedPhone = normalizePhoneId(phoneInput || '');
        if (!normalizedPhone) {
            return { ok: false, message: 'Masukkan Nomor WhatsApp yang sudah terdaftar.' };
        }
        if (!supabase) {
            return { ok: false, message: 'Konfigurasi database Supabase belum tersedia.' };
        }

        try {
            const { data, error } = await supabase.rpc('member_login', {
                p_phone: normalizedPhone,
                p_pin: (pinInput || '').trim()
            });

            if (error) {
                return {
                    ok: false,
                    message:
                        error.message ||
                        'Nomor WhatsApp belum terdaftar atau PIN keamanan tidak cocok.'
                };
            }
            if (!data || data.ok === false) {
                return {
                    ok: false,
                    message:
                        data?.message ||
                        'Nomor WhatsApp belum terdaftar atau PIN keamanan salah.'
                };
            }

            const rawProfile =
                data?.customer || data?.profile || (Array.isArray(data) ? data[0] : data);
            if (!rawProfile) {
                return {
                    ok: false,
                    message:
                        'Nomor WhatsApp belum terdaftar di database. Silakan klik tab "Daftar Member Baru" terlebih dahulu.'
                };
            }

            const loadedProfile = normalizeCustomerRecord({
                ...rawProfile,
                normalized_phone: rawProfile.normalized_phone || normalizedPhone
            });

            setCustomerAccount(loadedProfile);
            setHasEnteredPortal(true);
            try {
                sessionStorage.setItem(CUSTOMER_ACCOUNT_KEY, JSON.stringify(loadedProfile));
            } catch (err) {
                // abaikan
            }

            await loadMemberOrders(normalizedPhone);
            return { ok: true, profile: loadedProfile };
        } catch (err) {
            console.error('Error member_login:', err);
            return { ok: false, message: 'Terjadi gangguan jaringan saat login member.' };
        }
    };



    const handleResetCustomerPin = async ({ phone, orderCode, newPin }) => {
        const normalizedPhone = normalizePhoneId(phone || '');
        if (!isValidIndonesianPhone(phone || '')) {
            return { ok: false, message: 'Masukkan Nomor WhatsApp Indonesia yang valid.' };
        }
        if (!orderCode || !orderCode.trim()) {
            return { ok: false, message: 'Kode Order (ORD-...) wajib diisi untuk verifikasi.' };
        }
        if (!newPin || newPin.trim().length < 4) {
            return { ok: false, message: 'Sandi baru wajib minimal 4 karakter.' };
        }
        if (!supabase) {
            return { ok: false, message: 'Konfigurasi database Supabase belum tersedia.' };
        }

        try {
            const { data, error } = await supabase.rpc('member_reset_pin', {
                p_phone: normalizedPhone,
                p_order_code: orderCode.trim().toUpperCase(),
                p_new_pin: newPin.trim()
            });

            if (error || !data || data.ok === false) {
                return {
                    ok: false,
                    message:
                        data?.message ||
                        error?.message ||
                        'Gagal mengatur ulang sandi. Periksa kembali No. WA dan Kode Order Anda.'
                };
            }

            const rawProfile = data.customer || {};
            const loadedProfile = normalizeCustomerRecord({
                ...rawProfile,
                normalized_phone: rawProfile.normalized_phone || normalizedPhone
            });

            setCustomerAccount(loadedProfile);
            setHasEnteredPortal(true);
            try {
                sessionStorage.setItem(CUSTOMER_ACCOUNT_KEY, JSON.stringify(loadedProfile));
            } catch {
                // abaikan
            }

            await loadMemberOrders(normalizedPhone);
            return { ok: true, profile: loadedProfile };
        } catch (err) {
            console.error('Error member_reset_pin:', err);
            return { ok: false, message: 'Terjadi gangguan jaringan saat mengatur ulang sandi.' };
        }
    };

    const handleLogoutCustomerAccount = () => {
        setCustomerAccount(null);
        setHasEnteredPortal(false);
        setMyOrderIds([]);
        if (!isAdminAuthenticated) {
            setOrders([]);
        }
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

        const resolvedSenderName =
            senderName || (senderRole === 'admin' ? 'Admin Chesa Laundry' : 'Pelanggan');

        const newMsg = {
            id: `MSG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            senderRole,
            senderName: resolvedSenderName,
            text: trimmed,
            timeStr: nowTime,
            timestamp: Date.now()
        };

        const existing = Array.isArray(chatsByOrder[orderId]) ? chatsByOrder[orderId] : [];
        const updatedThread = [...existing, newMsg];

        let botReplyMsg = null;
        if (senderRole === 'customer') {
            let matchingOrders = [];
            if (orderId.startsWith('CS-')) {
                const phoneDigits = orderId.startsWith('CS-GUEST')
                    ? ''
                    : normalizePhoneId(orderId.slice(3));
                if (phoneDigits) {
                    matchingOrders = orders.filter(
                        (o) => normalizePhoneId(o.phone) === phoneDigits
                    );
                }
            } else {
                matchingOrders = orders.filter((o) => o.id === orderId);
            }

            const botReplyText = generateChesaBotReply(trimmed, senderName, matchingOrders);
            botReplyMsg = {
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
                const { error: msgErr } = await supabase.rpc('send_chat_message', {
                    p_thread_id: orderId,
                    p_sender_role: senderRole,
                    p_sender_name: resolvedSenderName,
                    p_text: trimmed
                });
                if (msgErr) throw msgErr;

                if (botReplyMsg) {
                    const { error: botErr } = await supabase.rpc('send_chat_message', {
                        p_thread_id: orderId,
                        p_sender_role: 'admin',
                        p_sender_name: botReplyMsg.senderName,
                        p_text: botReplyMsg.text
                    });
                    if (botErr) throw botErr;
                }
            } catch (err) {
                console.error('Gagal menyimpan pesan chat ke server:', err);
            }
        }
    };

    const handleAddManualIncome = async (entryData) => {
        const entryId =
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                ? crypto.randomUUID()
                : generateSafeId('INC');

        const newEntry = {
            id: entryId,
            customerName: entryData.customerName.trim() || 'Pelanggan Walk-in Outlet',
            description: entryData.description.trim() || 'Cuci Kiloan / Satuan di Outlet',
            amount: Number(entryData.amount) || 0,
            paymentMethod: entryData.paymentMethod || 'TUNAI',
            dateISO: entryData.dateISO || getTodayDateISO(),
            timestamp: Date.now()
        };

        if (supabase) {
            try {
                const { data, error } = await supabase
                    .from('manual_incomes')
                    .insert({
                        id: entryId,
                        customer_name: newEntry.customerName,
                        description: newEntry.description,
                        amount: newEntry.amount,
                        payment_method: newEntry.paymentMethod,
                        date_iso: newEntry.dateISO
                    })
                    .select()
                    .single();
                if (error) throw error;
                const normalized = normalizeManualIncomeRecord(data) || newEntry;
                setManualIncomes((prev) => [normalized, ...prev.filter((i) => i.id !== normalized.id)]);
            } catch (err) {
                console.error('Gagal menyimpan pemasukan manual ke cloud:', err);
                triggerToast('Gagal Menyimpan Pemasukan', err.message || 'Periksa sesi admin Anda.');
                return;
            }
        } else {
            setManualIncomes((prev) => [newEntry, ...prev]);
        }

        triggerToast(
            'Pemasukan Dicatat!',
            `${newEntry.customerName} (${formatRupiah(newEntry.amount)}) masuk ke laporan keuangan.`
        );
    };

    const handleDeleteManualIncome = async (entryId) => {
        if (supabase) {
            try {
                const { error } = await supabase
                    .from('manual_incomes')
                    .delete()
                    .eq('id', entryId);
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menghapus pemasukan manual dari cloud:', err);
                triggerToast('Gagal Menghapus', err.message || 'Periksa sesi admin Anda.');
                return;
            }
        }

        setManualIncomes((prev) => prev.filter((item) => item.id !== entryId));
        triggerToast('Catatan Dihapus', 'Entri pemasukan manual dihapus dari laporan.');
    };

    const handleAddExpense = async (expenseData) => {
        const expId =
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                ? crypto.randomUUID()
                : generateSafeId('EXP');

        const newExp = {
            id: expId,
            category: expenseData.category || 'Deterjen & Parfum',
            description: expenseData.description.trim() || 'Belanja Operasional Laundry',
            amount: Number(expenseData.amount) || 0,
            dateISO: expenseData.dateISO || getTodayDateISO(),
            timestamp: Date.now()
        };

        if (supabase) {
            try {
                const { data, error } = await supabase
                    .from('expenses')
                    .insert({
                        id: expId,
                        category: newExp.category,
                        description: newExp.description,
                        amount: newExp.amount,
                        date_iso: newExp.dateISO
                    })
                    .select()
                    .single();
                if (error) throw error;
                const normalized = normalizeExpenseRecord(data) || newExp;
                setExpensesList((prev) => [normalized, ...prev.filter((i) => i.id !== normalized.id)]);
            } catch (err) {
                console.error('Gagal menyimpan pengeluaran ke cloud:', err);
                triggerToast('Gagal Menyimpan Pengeluaran', err.message || 'Periksa sesi admin Anda.');
                return;
            }
        } else {
            setExpensesList((prev) => [newExp, ...prev]);
        }

        triggerToast(
            'Pengeluaran Dicatat!',
            `${newExp.category} (${formatRupiah(newExp.amount)}) dicatat ke pembukuan.`
        );
    };

    const handleDeleteExpense = async (expId) => {
        if (supabase) {
            try {
                const { error } = await supabase
                    .from('expenses')
                    .delete()
                    .eq('id', expId);
                if (error) throw error;
            } catch (err) {
                console.error('Gagal menghapus pengeluaran dari cloud:', err);
                triggerToast('Gagal Menghapus', err.message || 'Periksa sesi admin Anda.');
                return;
            }
        }

        setExpensesList((prev) => prev.filter((item) => item.id !== expId));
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

    const handleSaveCustomQrisImage = async (dataUrl) => {
        const previousImage = customQrisImage;
        if (supabase) {
            try {
                const { error } = await supabase.from('chesa_settings').upsert({
                    id: 'qris',
                    data: {
                        imageDataUrl: dataUrl || '',
                        updatedAt: Date.now()
                    },
                    updated_at: new Date().toISOString()
                });
                if (error) throw error;
            } catch (err) {
                console.error('Gagal sinkronisasi gambar QRIS ke cloud:', err);
                setCustomQrisImage(previousImage);
                triggerToast('Gagal Menyimpan Poster QRIS', err?.message || 'Periksa koneksi atau hak akses admin.');
                return false;
            }
        }
        setCustomQrisImage(dataUrl);
        triggerToast(
            dataUrl ? 'Poster QRIS Resmi Tersimpan!' : 'Poster QRIS Direset',
            dataUrl
                ? 'Gambar QRIS asli outlet Anda akan langsung tampil di layar pembayaran pelanggan.'
                : 'Kembali menggunakan generator QRIS standar.'
        );
    };

    const handleAdminLogout = async () => {
        if (supabase) {
            try {
                await supabase.auth.signOut();
            } catch (err) {
                console.error('Gagal signOut admin:', err);
            }
        }
        setIsAdminAuthenticated(false);
        setOrders([]);
        setCustomersList([]);
        setChatsByOrder({});
        setManualIncomes([]);
        setExpensesList([]);
        triggerToast('Keluar dari Admin', 'Sesi operator telah dikunci dengan aman.');
    };

    const handleResetOperationalCompleted = () => {
        persistOrders([]);
        setChatsByOrder({});
        setManualIncomes([]);
        setExpensesList([]);
        setMyOrderIds([]);
    };

    const handleCreateOrder = async (newOrderData) => {
        if (!supabase) {
            triggerToast('Mode Offline', 'Konfigurasi database Supabase belum tersedia.');
            return { ok: false };
        }

        const normalizedPhone = normalizePhoneId(newOrderData.phone);
        try {
            const { data, error } = await supabase.rpc('create_laundry_order', {
                p_name: newOrderData.customerName.trim(),
                p_phone: normalizedPhone,
                p_address: newOrderData.address,
                p_lat: newOrderData.lat,
                p_lng: newOrderData.lng,
                p_pickup_date: newOrderData.pickupDate,
                p_pickup_session: newOrderData.pickupSlotId,
                p_notes: newOrderData.notes || '',
                p_items: newOrderData.items,
                p_pdp_consent: Boolean(newOrderData.pdpConsent)
            });

            if (error) {
                triggerToast(
                    'Gagal Membuat Pesanan',
                    error.message || 'Pastikan seluruh kolom wajib terisi dengan benar.'
                );
                return { ok: false, message: error.message };
            }

            const isExistingMember = Boolean(data?.is_existing_member);
            const rawOrder = data?.order || (Array.isArray(data) ? data[0] : data) || {};
            const createdOrder = normalizeOrderRecord({
                ...rawOrder,
                order_code:
                    rawOrder.order_code ||
                    rawOrder.orderCode ||
                    data?.order_code ||
                    rawOrder.id ||
                    generateSafeId('ORD'),
                customer_name: rawOrder.customer_name || newOrderData.customerName.trim(),
                customer_phone: rawOrder.customer_phone || normalizedPhone,
                address: rawOrder.address || newOrderData.address,
                lat: rawOrder.lat ?? newOrderData.lat,
                lng: rawOrder.lng ?? newOrderData.lng,
                distance_km: rawOrder.distance_km ?? newOrderData.distanceKm,
                pickup_date: rawOrder.pickup_date || rawOrder.pickupDate || newOrderData.pickupDate,
                pickup_session: rawOrder.pickup_session || newOrderData.pickupSlotId,
                delivery_mode: rawOrder.delivery_mode || newOrderData.deliveryMode || 'PICKUP',
                notes: rawOrder.notes ?? newOrderData.notes,
                items:
                    Array.isArray(rawOrder.order_items) || Array.isArray(rawOrder.items)
                        ? rawOrder.order_items || rawOrder.items
                        : newOrderData.items
            });

            persistOrders((prev) => [
                createdOrder,
                ...prev.filter((o) => o.id !== createdOrder.id)
            ]);
            registerMyOrderId(createdOrder.id);

            const memberHint = isExistingMember && !customerAccount
                ? ' Silakan login untuk melihat riwayat lengkap.'
                : '';
            triggerToast(
                `Pesanan ${createdOrder.id} terkirim!`,
                `Jadwal jemput ${formatPickupSchedule(createdOrder)}.${memberHint}`
            );

            return { ok: true, order: createdOrder, isExistingMember };
        } catch (err) {
            console.error('Error create_laundry_order:', err);
            triggerToast('Gagal Terhubung ke Server', 'Periksa koneksi internet Anda lalu coba lagi.');
            return { ok: false };
        }
    };

    const handleTrackOrder = async (orderCodeInput, phoneVerifyInput) => {
        if (!supabase) {
            triggerToast('Mode Offline', 'Konfigurasi database Supabase belum tersedia.');
            return { ok: false };
        }
        try {
            const { data, error } = await supabase.rpc('track_laundry_order', {
                p_order_code: orderCodeInput.trim().toUpperCase(),
                p_phone_verify: phoneVerifyInput.trim()
            });

            if (error || !data) {
                triggerToast(
                    'Pesanan Tidak Cocok',
                    'Kode Order atau 4 digit terakhir nomor WhatsApp tidak sesuai data pesanan.'
                );
                return { ok: false };
            }

            const rawOrder = Array.isArray(data) ? data[0] : data?.order || data;
            const trackedOrder = normalizeOrderRecord(rawOrder);
            if (!trackedOrder?.id) {
                triggerToast(
                    'Pesanan Tidak Cocok',
                    'Kode Order atau 4 digit terakhir nomor WhatsApp tidak sesuai data pesanan.'
                );
                return { ok: false };
            }

            persistOrders((prev) => [
                trackedOrder,
                ...prev.filter((o) => o.id !== trackedOrder.id)
            ]);
            registerMyOrderId(trackedOrder.id);
            await loadThreadMessages(trackedOrder.id);

            triggerToast(
                'Pesanan Terverifikasi!',
                `Status cucian ${trackedOrder.id} berhasil dimuat di layar ini.`
            );
            return { ok: true, order: trackedOrder };
        } catch (err) {
            console.error('Error track_laundry_order:', err);
            triggerToast('Gagal Melacak Pesanan', 'Periksa koneksi internet Anda lalu coba lagi.');
            return { ok: false };
        }
    };

    const handleCustomerSubmitPayment = async (
        order,
        { paymentMethod, proofNote, proofImage, estimatedFinish }
    ) => {
        if (!supabase) return false;
        try {
            const { data, error } = await supabase.rpc('customer_submit_payment', {
                p_order_code: order.id,
                p_payment_method: paymentMethod,
                p_proof_note: proofNote,
                p_proof_image: proofImage || '',
                p_estimated_finish: estimatedFinish
            });
            if (error) {
                triggerToast('Gagal Mengirim Pembayaran', error.message || 'Coba beberapa saat lagi.');
                return false;
            }

            const rawOrder = Array.isArray(data) ? data[0] : data?.order || data;
            const updatedOrder = rawOrder?.id || rawOrder?.order_code
                ? normalizeOrderRecord({ ...order, ...rawOrder, items: rawOrder.order_items || rawOrder.items || order.items })
                : {
                    ...order,
                    isPaid: false,
                    paymentMethod,
                    paymentProofNote: proofNote,
                    paymentProofImage: proofImage || '',
                    status: paymentMethod === 'COD' ? 'DIPROSES' : 'MENUNGGU_VERIFIKASI_BAYAR',
                    productionStepIndex: paymentMethod === 'COD' ? 0 : order.productionStepIndex,
                    estimatedFinish
                };

            persistOrders((prev) =>
                prev.map((ord) => (ord.id === order.id ? updatedOrder : ord))
            );
            return true;
        } catch (err) {
            console.error('Error customer_submit_payment:', err);
            triggerToast('Gagal Mengirim Pembayaran', 'Periksa koneksi internet Anda.');
            return false;
        }
    };

    const handleCustomerConfirmReceived = async (order) => {
        if (!supabase) return false;
        try {
            const { error } = await supabase.rpc('customer_confirm_received', {
                p_order_code: order.id
            });
            if (error) {
                triggerToast('Gagal Konfirmasi', error.message || 'Coba beberapa saat lagi.');
                return false;
            }
            persistOrders((prev) =>
                prev.map((ord) => (ord.id === order.id ? { ...ord, status: 'SELESAI' } : ord))
            );
            triggerToast(
                'Pesanan Selesai!',
                `Terima kasih telah menggunakan Chesa Laundry (${order.id}).`
            );
            return true;
        } catch (err) {
            console.error('Error customer_confirm_received:', err);
            return false;
        }
    };

    const handleAdminIssueBill = async (
        order,
        updatedItems,
        grandTotal,
        weighingPhotoUrl,
        deliveryFee = 0
    ) => {
        if (!supabase) return false;
        try {
            const { error } = await supabase.rpc('admin_issue_bill', {
                p_order_code: order.id,
                p_items: updatedItems.map((itm) => ({
                    item_id: itm.itemId,
                    service_id: itm.serviceId,
                    weight_or_qty: itm.weightOrQty,
                    subtotal: itm.subtotal
                })),
                p_total_price: grandTotal,
                p_weighing_photo_url: weighingPhotoUrl || ''
            });
            if (error) {
                triggerToast('Gagal Menerbitkan Tagihan', error.message || 'Periksa sesi admin Anda.', 'error');
                return false;
            }
            persistOrders((prev) =>
                prev.map((ord) =>
                    ord.id === order.id
                        ? {
                            ...ord,
                            items: updatedItems,
                            totalPrice: grandTotal,
                            deliveryFee,
                            weighingPhotoUrl: weighingPhotoUrl || '',
                            status: 'MENUNGGU_BAYAR'
                        }
                        : ord
                )
            );
            return true;
        } catch (err) {
            console.error('Error admin_issue_bill:', err);
            triggerToast('Gagal Menerbitkan Tagihan', 'Periksa koneksi internet Anda.', 'error');
            return false;
        }
    };

    const handleAdminVerifyPayment = async (
        order,
        { approved, paymentMethod, estimatedFinish, rejectionNote }
    ) => {
        if (!supabase) return false;
        try {
            const { error } = await supabase.rpc('admin_verify_payment', {
                p_order_code: order.id,
                p_approved: Boolean(approved),
                p_payment_method: paymentMethod || order.paymentMethod || 'QRIS',
                p_estimated_finish: estimatedFinish || order.estimatedFinish || '',
                p_rejection_note: rejectionNote || ''
            });
            if (error) {
                triggerToast('Gagal Verifikasi Pembayaran', error.message || 'Periksa sesi admin Anda.');
                return false;
            }

            persistOrders((prev) =>
                prev.map((ord) => {
                    if (ord.id !== order.id) return ord;
                    if (!approved) {
                        return {
                            ...ord,
                            isPaid: false,
                            status: 'MENUNGGU_BAYAR',
                            paymentProofNote:
                                rejectionNote ||
                                'Bukti transfer ditolak admin, mohon unggah ulang bukti valid.'
                        };
                    }
                    const isCodConfirm = paymentMethod === 'COD' && ord.status !== 'MENUNGGU_BAYAR' && ord.status !== 'MENUNGGU_VERIFIKASI_BAYAR';
                    return {
                        ...ord,
                        isPaid: true,
                        paymentMethod: paymentMethod || ord.paymentMethod || 'QRIS',
                        paidDateISO: getTodayDateISO(),
                        status: isCodConfirm ? ord.status : 'DIPROSES',
                        productionStepIndex: isCodConfirm ? ord.productionStepIndex : 0,
                        estimatedFinish: estimatedFinish || ord.estimatedFinish
                    };
                })
            );
            return true;
        } catch (err) {
            console.error('Error admin_verify_payment:', err);
            triggerToast('Gagal Verifikasi Pembayaran', 'Periksa koneksi internet Anda.');
            return false;
        }
    };

    const handleAdminUpdateOrderStatus = async (order, nextStatus, nextStepIndex) => {
        if (!supabase) return false;
        try {
            const { error } = await supabase.rpc('admin_update_order_status', {
                p_order_code: order.id,
                p_status: nextStatus,
                p_production_step_index: nextStepIndex ?? order.productionStepIndex
            });
            if (error) {
                triggerToast('Gagal Mengubah Status', error.message || 'Periksa sesi admin Anda.');
                return false;
            }
            persistOrders((prev) =>
                prev.map((ord) =>
                    ord.id === order.id
                        ? {
                            ...ord,
                            status: nextStatus,
                            productionStepIndex:
                                nextStepIndex !== undefined
                                    ? nextStepIndex
                                    : ord.productionStepIndex
                        }
                        : ord
                )
            );
            if (nextStatus === 'DIJEMPUT' && order.status !== 'DIJEMPUT') {
                const nowTime = new Date().toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit'
                });
                const custDisplay = (order.customerName || 'Pelanggan').trim();
                const pickupAddr = (order.address || 'alamat tujuan').trim();
                const sessionLabel = (order.pickupSession || 'jadwal hari ini').trim();
                const autoPickupText =
                    `Halo Kak ${custDisplay}! 🛵 Kurir Chesa Laundry sedang dalam perjalanan menuju lokasi penjemputan (${pickupAddr}) untuk pesanan *${order.id}* (${sessionLabel}).\n\n` +
                    `Mohon pastikan cucian sudah siap di titik jemput ya, Kak. Jika ada patokan lokasi atau catatan tambahan, silakan balas di chat ini atau hubungi ${OUTLET_INFO.phoneDisplay}. 🙏`;

                const targetThreads = [order.id];
                const custPhoneNorm = normalizePhoneId(order.phone || '');
                if (custPhoneNorm) {
                    targetThreads.push(`CS-${custPhoneNorm}`);
                }

                const autoMsgObj = {
                    id: `MSG-PICKUP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    senderRole: 'admin',
                    senderName: 'Kurir Chesa Laundry (Otomatis)',
                    text: autoPickupText,
                    timeStr: nowTime,
                    timestamp: Date.now()
                };

                setChatsByOrder((prev) => {
                    const nextState = { ...prev };
                    targetThreads.forEach((tid) => {
                        const existingList = Array.isArray(nextState[tid]) ? nextState[tid] : [];
                        nextState[tid] = [...existingList, autoMsgObj];
                    });
                    return nextState;
                });

                try {
                    await Promise.all(
                        targetThreads.map((tid) =>
                            supabase.rpc('send_chat_message', {
                                p_thread_id: tid,
                                p_sender_role: 'admin',
                                p_sender_name: 'Kurir Chesa Laundry (Otomatis)',
                                p_text: autoPickupText
                            })
                        )
                    );
                } catch (chatErr) {
                    console.warn('Gagal menyimpan pesan otomatis kurir ke database:', chatErr);
                }
            }

            return true;
        } catch (err) {
            console.error('Error admin_update_order_status:', err);
            triggerToast('Gagal Mengubah Status', 'Periksa koneksi internet Anda.');
            return false;
        }
    };

    if (isPasswordRecovery) {
        return (
            <AdminResetPasswordScreen
                onDone={async (session) => {
                    setIsPasswordRecovery(false);
                    if (session) await verifyAdminSession(session);
                    window.location.hash = '#/admin';
                    triggerToast('Kata Sandi Diperbarui', 'Kata sandi baru admin sudah aktif.');
                }}
                onCancel={() => {
                    setIsPasswordRecovery(false);
                    window.location.hash = '#/admin';
                }}
            />
        );
    }

    // ==========================================
    // RENDER MODE 1: PORTAL KHUSUS PELANGGAN
    // ==========================================
    if (!isAdminRoute) {
        const loggedPhoneNorm = normalizePhoneId(customerAccount?.phone || '');
        const customerOwnOrders = orders.filter(
            (ord) =>
                myOrderIds.includes(ord.id) ||
                (loggedPhoneNorm && normalizePhoneId(ord.phone) === loggedPhoneNorm)
        );

        const activeWebsiteThreadId = customerAccount?.normalizedPhone
            ? `CS-${normalizePhoneId(customerAccount.normalizedPhone)}`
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

                {toast && (
                    <div className="fixed bottom-5 right-5 z-50 max-w-md w-[calc(100%-2.5rem)] bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 shrink-0">
                            <Bell className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-bold text-amber-300">{toast.title}</h4>
                            <p className="text-xs text-slate-300 mt-0.5 break-all">{toast.message}</p>
                        </div>
                        <button onClick={dismissToast} className="text-slate-400 hover:text-white text-xs">
                            ✕
                        </button>
                    </div>
                )}

                <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8">
                    {!hasEnteredPortal ? (
                        <CustomerLandingView
                            onLoginAccount={handleLoginCustomerAccount}
                            onRegisterAccount={handleRegisterCustomerAccount}
                            onResetCustomerPin={handleResetCustomerPin}
                            onContinueAsGuest={() => setHasEnteredPortal(true)}
                            triggerToast={triggerToast}
                        />
                    ) : (
                        <CustomerView
                            myOrders={customerOwnOrders}
                            customerAccount={customerAccount}
                            chatsByOrder={chatsByOrder}
                            customQrisImage={customQrisImage}
                            onSendChatMessage={handleSendChatMessage}
                            onLoadThreadMessages={loadThreadMessages}
                            onLoginCustomerAccount={handleLoginCustomerAccount}
                            onRegisterCustomerAccount={handleRegisterCustomerAccount}
                            onSaveCustomerAccount={handleSaveCustomerAccount}
                            onLogoutCustomerAccount={handleLogoutCustomerAccount}
                            onTrackOrder={handleTrackOrder}
                            onCreateOrder={handleCreateOrder}
                            onSubmitPayment={handleCustomerSubmitPayment}
                            onConfirmReceived={handleCustomerConfirmReceived}
                            triggerToast={triggerToast}
                        />
                    )}
                </main>

                <FloatingWebsiteChatWidget
                    customerAccount={customerAccount}
                    guestThreadId={guestChatThreadId}
                    messages={chatsByOrder[activeWebsiteThreadId] || []}
                    onOpenThread={loadThreadMessages}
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
    // RENDER MODE 2: LOGIN SUPABASE DASHBOARD ADMIN (#/admin)
    // ==========================================
    if (!isAdminAuthenticated) {
        if (isCheckingAdminSession) {
            return (
                <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-slate-200 px-6 py-5 shadow-lg flex items-center gap-3 text-sm font-bold text-slate-700">
                        <Loader2 className="w-5 h-5 animate-spin text-sky-600" />
                        <span>Memeriksa sesi admin...</span>
                    </div>
                </div>
            );
        }

        return (
            <AdminLoginForm
                onLoginSuccess={() => {
                    setIsAdminAuthenticated(true);
                }}
                onBackToCustomer={switchToCustomerMode}
            />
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
                            onClick={handleAdminLogout}
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/50 text-xs font-bold"
                            title="Keluar Sesi Admin"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </header>

            {toast && (
                <div className="fixed bottom-5 right-5 z-50 max-w-md w-[calc(100%-2.5rem)] bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-400/20 text-amber-300 shrink-0">
                        <Bell className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                        <h4 className="text-sm font-bold text-amber-300">{toast.title}</h4>
                        <p className="text-xs text-slate-300 mt-0.5 break-all">{toast.message}</p>
                    </div>
                    <button onClick={dismissToast} className="text-slate-400 hover:text-white text-xs">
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
                    onResetOperationalData={handleResetOperationalCompleted}
                    onSendChatMessage={handleSendChatMessage}
                    onAddManualIncome={handleAddManualIncome}
                    onDeleteManualIncome={handleDeleteManualIncome}
                    onAddExpense={handleAddExpense}
                    onDeleteExpense={handleDeleteExpense}
                    onIssueBill={handleAdminIssueBill}
                    onVerifyPayment={handleAdminVerifyPayment}
                    onUpdateOrderStatus={handleAdminUpdateOrderStatus}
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
    customerAccount,
    chatsByOrder,
    customQrisImage,
    onSendChatMessage,
    onLoadThreadMessages,
    onLoginCustomerAccount,
    onRegisterCustomerAccount,
    onSaveCustomerAccount,
    onLogoutCustomerAccount,
    onTrackOrder,
    onCreateOrder,
    onSubmitPayment,
    onConfirmReceived,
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
    const [modalPdpConsent, setModalPdpConsent] = useState(false);
    const [modalAuthError, setModalAuthError] = useState('');
    const [isLoggingInAccount, setIsLoggingInAccount] = useState(false);
    const [orderPdpConsent, setOrderPdpConsent] = useState(false);
    const [showPrivacyModal, setShowPrivacyModal] = useState(false);
    const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

    const [coordInputText, setCoordInputText] = useState('');
    const [showCoordBox, setShowCoordBox] = useState(false);
    const [isSearchingAddress, setIsSearchingAddress] = useState(false);
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [roadMetrics, setRoadMetrics] = useState({ distanceKm: 1.3, durationMin: 4 });

    const [serviceTab, setServiceTab] = useState('kiloan');
    const [cartItems, setCartItems] = useState([
        { cartId: 'cart-init-1', serviceId: 'kl-setrika' }
    ]);
    const [pickupNow, refreshPickupClock] = useOutletClock();
    const [pickupDate, setPickupDate] = useState(() => firstPickupDate(pickupNow));
    const [pickupSlotId, setPickupSlotId] = useState('Sore');
    const pickupValidation = validatePickupSchedule(pickupDate, pickupSlotId, pickupNow);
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
    const [feedbackModalOrder, setFeedbackModalOrder] = useState(null);
    const [feedbackMap, setFeedbackMap] = useState(() =>
        loadOrderFeedbackMap(typeof window !== 'undefined' ? window.localStorage : null)
    );
    const [formError, setFormError] = useState('');

    const activeChatOrder = useMemo(
        () => myOrders.find((o) => o.id === chatOrderId) || null,
        [myOrders, chatOrderId]
    );
    const cartSummary = useMemo(
        () => summarizeCartSelection(cartItems, getServiceById, roadMetrics.distanceKm),
        [cartItems, roadMetrics.distanceKm]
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
        if (!isValidIndonesianPhone(authPhoneInput)) {
            setModalAuthError('Masukkan Nomor WhatsApp Indonesia yang valid (contoh: 081219608267).');
            return;
        }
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
                setModalPdpConsent(false);
                triggerToast(
                    `Selamat Datang, ${res.profile.customerName}!`,
                    'Data alamat, titik peta, dan riwayat cucian Anda sudah otomatis dimuat.'
                );
            } else {
                if (!modalPdpConsent) {
                    setModalAuthError('Anda harus menyetujui Kebijakan Privasi (UU PDP) untuk mendaftar.');
                    return;
                }
                const res = await onRegisterCustomerAccount({
                    phone: authPhoneInput,
                    customerName: authNameInput,
                    pin: authPinInput,
                    address: addressDetail,
                    landmarkNotes,
                    lat: selectedLat,
                    lng: selectedLng,
                    pdpConsent: modalPdpConsent
                });
                if (!res.ok) {
                    setModalAuthError(res.message);
                    return;
                }
                setShowAccountModal(false);
                setAuthPhoneInput('');
                setAuthNameInput('');
                setAuthPinInput('');
                setModalPdpConsent(false);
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!customerName.trim() || !phone.trim() || !addressDetail.trim()) {
            setFormError('Mohon isi Nama Lengkap, Nomor WhatsApp, dan Alamat Lengkap Anda.');
            return;
        }
        if (!isValidIndonesianPhone(phone)) {
            setFormError('Masukkan Nomor WhatsApp Indonesia yang valid (contoh: 081219608267).');
            return;
        }
        if (cartItems.length === 0) {
            setFormError('Keranjang layanan masih kosong. Pilih minimal 1 layanan laundry terlebih dahulu.');
            return;
        }
        if (!orderPdpConsent) {
            setFormError('Mohon centang persetujuan Kebijakan Privasi (UU PDP) sebelum mengirim pesanan.');
            return;
        }
        // Cek lagi saat kirim jika tab sempat tertidur tepat saat batas sesi.
        const schedule = validatePickupSchedule(pickupDate, pickupSlotId);
        if (!schedule.valid) {
            refreshPickupClock();
            triggerToast('Periksa jadwal penjemputan', schedule.message);
            return;
        }
        setFormError('');

        const combinedFullAddress = landmarkNotes.trim()
            ? `${addressDetail.trim()} (Patokan: ${landmarkNotes.trim()})`
            : addressDetail.trim();

        const orderItemsPayload = cartItems.map((c, idx) => {
            const srv = getServiceById(c.serviceId);
            return {
                itemId: `itm-${Date.now()}-${idx}`,
                serviceId: c.serviceId,
                service_id: c.serviceId,
                service_name: srv.name,
                unit_price: srv.price,
                unit: srv.unit,
                weightOrQty: 0,
                subtotal: 0
            };
        });

        setIsSubmittingOrder(true);
        try {
            const res = await onCreateOrder({
                customerName: customerName.trim(),
                phone: normalizePhoneId(phone),
                address: combinedFullAddress,
                lat: selectedLat,
                lng: selectedLng,
                distanceKm: roadMetrics.distanceKm,
                pickupDate,
                pickupSlotId,
                items: orderItemsPayload,
                notes: notes.trim(),
                pdpConsent: orderPdpConsent
            });

            if (res?.ok) {
                setCartItems([{ cartId: `cart-reset-${Date.now()}`, serviceId: 'kl-setrika' }]);
                setNotes('');
                setMobileTab('status');
            }
        } finally {
            setIsSubmittingOrder(false);
        }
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

    const handleConfirmPaymentChoice = async (order) => {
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
            const ok = await onSubmitPayment(order, {
                paymentMethod: 'COD',
                proofNote: 'Bayar Tunai / COD saat cucian diantar',
                proofImage: '',
                estimatedFinish: estText
            });
            if (!ok) return;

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

        const ok = await onSubmitPayment(order, {
            paymentMethod: 'QRIS',
            proofNote,
            proofImage: paymentProofPreview || '',
            estimatedFinish: estText
        });
        if (!ok) return;

        setQrisModalOrder(null);
        setPaymentSenderName('');
        setPaymentProofPreview('');
        triggerToast(
            'Bukti Transfer QRIS Terkirim!',
            `Admin Chesa Laundry sedang memverifikasi bukti pembayaran ${order.id} sebelum memulai pencucian.`
        );
    };

    const handleConfirmReceived = async (order) => {
        await onConfirmReceived(order);
    };

    const handleReorder = (order) => {
        const orderItems = getOrderItemsNormalized(order);
        setCartItems(buildReorderCartItems(orderItems));
        if (order.address) {
            setAddressDetail(order.address);
            setIsAddressManuallyEdited(true);
        }
        if (typeof order.lat === 'number' && typeof order.lng === 'number') {
            setSelectedLat(order.lat);
            setSelectedLng(order.lng);
        }
        setMobileTab('order');
        if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        triggerToast(
            'Layanan Pesanan Sebelumnya Dimuat!',
            `Keranjang dari ${order.id} siap dikirim ulang. Cek jadwal jemput lalu kirim pesanan.`
        );
    };

    const handleRequestPickupChange = async (order) => {
        const text = buildPickupChangeRequestMessage({ orderId: order.id });
        await onSendChatMessage(
            order.id,
            'customer',
            customerAccount?.customerName || order.customerName || 'Pelanggan',
            text
        );
        setChatOrderId(order.id);
        triggerToast(
            'Permintaan Terkirim ke Admin',
            `Silakan tulis detail jadwal baru atau alasan pembatalan untuk ${order.id} di kolom chat.`
        );
    };

    const handleSubmitOrderFeedback = async ({ order, rating, category, comment }) => {
        const text = formatFeedbackChatMessage({
            orderId: order.id,
            rating,
            category,
            comment
        });
        await onSendChatMessage(
            order.id,
            'customer',
            customerAccount?.customerName || order.customerName || 'Pelanggan',
            text
        );
        const updated = saveOrderFeedback(
            typeof window !== 'undefined' ? window.localStorage : null,
            order.id,
            { rating, category, comment }
        );
        setFeedbackMap(updated);
        setFeedbackModalOrder(null);
        triggerToast(
            'Terima Kasih atas Ulasan Anda!',
            `Evaluasi ${rating}/5 untuk pesanan ${order.id} sudah dikirim ke tim Chesa Laundry.`
        );
    };

    const handleTrackCodeSubmit = async (e) => {
        e.preventDefault();
        const query = trackCodeInput.trim();
        const last4 = trackPhoneLast4Input.replace(/\D/g, '').slice(-4);
        if (!query) return;
        if (last4.length !== 4) {
            triggerToast(
                'Verifikasi 4 Digit WA',
                'Masukkan 4 digit terakhir nomor WhatsApp pemesan untuk keamanan pelacakan.'
            );
            return;
        }

        const res = await onTrackOrder(query, last4);
        if (res?.ok) {
            setTrackCodeInput('');
            setTrackPhoneLast4Input('');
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
                                            {formatDisplayPhone(customerAccount.phone)} • Alamat & pin peta terisi otomatis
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

                            <LeafletMapPicker
                                lat={selectedLat}
                                lng={selectedLng}
                                addressText={addressDetail}
                                isAddressEditedManually={isAddressManuallyEdited}
                                onLocationChange={(lat, lng) => {
                                    setSelectedLat(lat);
                                    setSelectedLng(lng);
                                    const toRad = (deg) => (deg * Math.PI) / 180;
                                    const oLat = -7.0566;
                                    const oLng = 110.4272;
                                    const dLat = toRad(lat - oLat);
                                    const dLng = toRad(lng - oLng);
                                    const a =
                                        Math.sin(dLat / 2) ** 2 +
                                        Math.cos(toRad(oLat)) *
                                            Math.cos(toRad(lat)) *
                                            Math.sin(dLng / 2) ** 2;
                                    const straightKm =
                                        6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                                    const estRoadKm = Number((straightKm * 1.25).toFixed(2));
                                    const estMin = Math.max(3, Math.round(estRoadKm * 3.5));
                                    setRoadMetrics({
                                        distanceKm: estRoadKm,
                                        durationMin: estMin
                                    });
                                }}
                                onAcceptSuggestedAddress={(autoAddr) => {
                                    setAddressDetail(autoAddr);
                                    setIsAddressManuallyEdited(false);
                                }}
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
                                {cartSummary.itemCount > 0 && (
                                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                                        <span className="px-2 py-0.5 rounded-lg bg-white border border-amber-300 font-bold text-slate-800">
                                            ⏱ Estimasi selesai: {cartSummary.estimatedFinishLabel}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-lg bg-white border border-amber-300 font-bold text-emerald-800">
                                            🚚 Gratis jemput min. {cartSummary.freePickupMinKg} kg
                                        </span>
                                        {!cartSummary.isWithinRadius && (
                                            <span className="px-2 py-0.5 rounded-lg bg-rose-100 border border-rose-300 font-bold text-rose-800">
                                                ⚠ Jarak melebihi radius {cartSummary.maxRadiusKm} km (konfirmasi admin)
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <PickupSchedulePicker
                            now={pickupNow}
                            date={pickupDate}
                            session={pickupSlotId}
                            onDate={setPickupDate}
                            onSession={setPickupSlotId}
                            validation={pickupValidation}
                        />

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

                        <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-200 p-3">
                            <input
                                id="order-pdp-consent"
                                type="checkbox"
                                checked={orderPdpConsent}
                                onChange={(e) => setOrderPdpConsent(e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                            />
                            <label
                                htmlFor="order-pdp-consent"
                                className="text-[11px] text-slate-700 leading-relaxed"
                            >
                                Saya menyetujui{' '}
                                <button
                                    type="button"
                                    onClick={() => setShowPrivacyModal(true)}
                                    className="font-bold text-sky-700 underline hover:text-sky-800"
                                >
                                    Kebijakan Privasi &amp; Perlindungan Data Pribadi (UU PDP)
                                </button>{' '}
                                untuk pemrosesan penjemputan, penimbangan, dan notifikasi cucian.
                            </label>
                        </div>

                        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <p className="text-[11px] text-slate-500">
                                *Penimbangan dilakukan di outlet Jl. Durian Raya No. 15A agar akurat.
                            </p>
                            <button
                                type="submit"
                                disabled={isSubmittingOrder || !pickupValidation.valid}
                                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-sm shadow-md shadow-sky-200 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                            >
                                <span>{isSubmittingOrder ? 'Mengirim Pesanan...' : 'Kirim Pesanan Penjemputan'}</span>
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

                                        {order.deliveryMode === 'PICKUP' && order.pickupSession && (
                                            <p className="flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800">
                                                <CalendarClock className="w-4 h-4 shrink-0" />
                                                <span>Jemput {formatPickupSchedule(order)}</span>
                                            </p>
                                        )}

                                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onLoadThreadMessages?.(order.id);
                                                    setChatOrderId(order.id);
                                                }}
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
                                                href={buildWhatsAppUrl(
                                                    OUTLET_INFO.whatsappNumber,
                                                    `Halo Admin Chesa Laundry, saya ${order.customerName} (Kode Order: ${order.id}).`
                                                )}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="py-2 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                                            >
                                                <span>WhatsApp</span>
                                            </a>
                                        </div>

                                        <div className="space-y-1.5 pt-1 border-t border-slate-100">
                                            <div className="text-[11px] text-slate-500">
                                                Rincian Keranjang ({orderItems.length} Layanan):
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

                                        {(canRequestPickupChange(order) || order.status === 'SELESAI') && (
                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                                                {canRequestPickupChange(order) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRequestPickupChange(order)}
                                                        className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-extrabold"
                                                    >
                                                        Minta Ubah / Batal Jemput
                                                    </button>
                                                )}

                                                {order.status === 'SELESAI' && (
                                                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleReorder(order)}
                                                            className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-extrabold flex items-center gap-1"
                                                        >
                                                            <RotateCcw className="w-3.5 h-3.5" />
                                                            <span>Pesan Lagi</span>
                                                        </button>

                                                        {feedbackMap[order.id] ? (
                                                            <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-extrabold inline-flex items-center gap-1">
                                                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                                                                <span>Ulasan Anda: {feedbackMap[order.id].rating}/5</span>
                                                            </span>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => setFeedbackModalOrder(order)}
                                                                className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-[11px] font-extrabold flex items-center gap-1"
                                                            >
                                                                <Star className="w-3.5 h-3.5" />
                                                                <span>Beri Ulasan / Keluhan</span>
                                                            </button>
                                                        )}
                                                    </div>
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

            {feedbackModalOrder && (
                <OrderFeedbackModal
                    order={feedbackModalOrder}
                    onSubmit={handleSubmitOrderFeedback}
                    onClose={() => setFeedbackModalOrder(null)}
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

                            {modalAuthMode === 'register' && (
                                <div className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                                    <input
                                        id="modal-pdp-consent"
                                        type="checkbox"
                                        checked={modalPdpConsent}
                                        onChange={(e) => setModalPdpConsent(e.target.checked)}
                                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                                    />
                                    <label
                                        htmlFor="modal-pdp-consent"
                                        className="text-[11px] text-slate-700 leading-snug"
                                    >
                                        Saya menyetujui{' '}
                                        <button
                                            type="button"
                                            onClick={() => setShowPrivacyModal(true)}
                                            className="font-bold text-sky-700 underline hover:text-sky-800"
                                        >
                                            Kebijakan Privasi (UU PDP)
                                        </button>
                                        .
                                    </label>
                                </div>
                            )}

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
            <PrivacyPolicyModal open={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} />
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
    onResetOperationalData,
    onSendChatMessage,
    onAddManualIncome,
    onDeleteManualIncome,
    onAddExpense,
    onDeleteExpense,
    onIssueBill,
    onVerifyPayment,
    onUpdateOrderStatus,
    triggerToast
}) {
    const [adminSection, setAdminSection] = useState('operations'); // 'operations' | 'finance' | 'customers' | 'webchat' | 'settings'
    const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null);
    const [isDeletingRecord, setIsDeletingRecord] = useState(false);
    const [weightInputs, setWeightInputs] = useState({});
    const [weighingPhotoInputs, setWeighingPhotoInputs] = useState({});
    const [adminChatOrderId, setAdminChatOrderId] = useState(null);
    const [selectedWebChatThreadId, setSelectedWebChatThreadId] = useState(null);
    const [adminWebChatDraft, setAdminWebChatDraft] = useState('');
    const [previewProofImage, setPreviewProofImage] = useState(null);
    const [queueSearch, setQueueSearch] = useState('');
    const [queueSessionFilter, setQueueSessionFilter] = useState('ALL');
    const [queueOnlyPriority, setQueueOnlyPriority] = useState(false);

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
            const normKey = normalizePhoneId(c.normalizedPhone || c.phone);
            if (normKey) {
                map.set(normKey, { ...c, normalizedPhone: normKey });
            }
        });
        orders.forEach((o) => {
            const norm = normalizePhoneId(o.phone);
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
            const normPhonePart = phonePart.startsWith('GUEST') ? '' : normalizePhoneId(phonePart);
            const custRecord = normPhonePart
                ? allCustomersMerged.find((c) => c.normalizedPhone === normPhonePart)
                : null;
            return {
                threadId,
                customerName: custRecord?.customerName || firstCustMsg?.senderName || 'Pengunjung Website',
                phone: custRecord?.phone || (phonePart.startsWith('GUEST') ? 'Tamu Website' : phonePart),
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

    const [outletNow] = useOutletClock();
    const todayWib = getWibTime(outletNow).date;
    const { ready, upcoming } = useMemo(() => splitPickupQueue(orders, todayWib), [orders, todayWib]);
    const optimizedRoute = useMemo(() => optimizePickupRoute(ready), [ready]);
    const pendingPickups = optimizedRoute.filter((ord) => ord.status === 'MENUNGGU_JEMPUT');
    const osrmWaypoints = useMemo(() => {
        const stops = optimizedRoute
            .filter((o) => o?.lat != null && o?.lng != null && o.lat !== '' && o.lng !== '' && Number.isFinite(Number(o.lat)) && Number.isFinite(Number(o.lng)) && !(Number(o.lat) === 0 && Number(o.lng) === 0))
            .map((o) => ({ lat: Number(o.lat), lng: Number(o.lng) }));
        if (!stops.length) return [];
        const depot = { lat: Number(OUTLET_INFO.lat), lng: Number(OUTLET_INFO.lng) };
        return [depot, ...stops, depot];
    }, [optimizedRoute]);
    const osrmKey = osrmWaypoints.map((p) => p.lat.toFixed(5) + ',' + p.lng.toFixed(5)).join(';');
    const [routePolyline, setRoutePolyline] = useState(null);
    useEffect(() => {
        if (osrmWaypoints.length < 2) { setRoutePolyline(null); return; }
        let off = false;
        fetchMemoizedOsrmPolyline(osrmWaypoints)
            .then((r) => { if (!off) setRoutePolyline(Array.isArray(r?.positions) ? r.positions : null); })
            .catch(() => { if (!off) setRoutePolyline(null); });
        return () => { off = true; };
    }, [osrmKey]);

    const kpi = useMemo(() => {
        const activeOrders = orders.filter((o) => o.status !== 'SELESAI').length;
        const needWeighOrPay = orders.filter(
            (o) =>
                o.status === 'SIAP_TIMBANG' ||
                o.status === 'MENUNGGU_BAYAR' ||
                o.status === 'MENUNGGU_VERIFIKASI_BAYAR'
        ).length;
        const revenue = allIncomeRecords.reduce((sum, r) => sum + (r.amount || 0), 0);

        return { activeOrders, needWeighOrPay, revenue };
    }, [orders, allIncomeRecords]);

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

    const rawWeighingQueue = useMemo(() => {
        return orders.filter(
            (o) =>
                o.status === 'SIAP_TIMBANG' ||
                o.status === 'MENUNGGU_BAYAR' ||
                o.status === 'MENUNGGU_VERIFIKASI_BAYAR'
        );
    }, [orders]);

    const rawProductionQueue = useMemo(() => {
        return orders.filter((o) => o.status === 'DIPROSES' || o.status === 'SELESAI_DIANTAR');
    }, [orders]);

    const weighingQueue = useMemo(
        () =>
            filterAndSortAdminOrders(
                rawWeighingQueue,
                { query: queueSearch, sessionFilter: queueSessionFilter, onlyPriority: queueOnlyPriority },
                getOrderItemsNormalized
            ),
        [rawWeighingQueue, queueSearch, queueSessionFilter, queueOnlyPriority]
    );

    const productionQueue = useMemo(
        () =>
            filterAndSortAdminOrders(
                rawProductionQueue,
                { query: queueSearch, sessionFilter: queueSessionFilter, onlyPriority: queueOnlyPriority },
                getOrderItemsNormalized
            ),
        [rawProductionQueue, queueSearch, queueSessionFilter, queueOnlyPriority]
    );

    const handleStartRoutePickup = async () => {
        if (pendingPickups.length === 0) return;
        await Promise.all(
            pendingPickups.map((ord) =>
                onUpdateOrderStatus(ord, 'DIJEMPUT', ord.productionStepIndex)
            )
        );
        triggerToast(
            'Rute Penjemputan Dimulai',
            `Kurir berangkat dari Jl. Durian Raya No. 15A menuju ${optimizedRoute.length} titik pelanggan.`
        );
    };

    const handleArriveAtLaundry = async (order) => {
        const ok = await onUpdateOrderStatus(order, 'SIAP_TIMBANG', order.productionStepIndex);
        if (!ok) return;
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

    const handleSendBill = async (order) => {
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
        const ok = await onIssueBill(order, updatedItems, grandTotal, uploadedWeighingPhoto);
        if (!ok) return;

        triggerToast(
            'Tagihan Keranjang & QRIS Terkirim!',
            `${order.customerName} (${updatedItems.length} item) = Total ${formatRupiah(grandTotal)}.`
        );
    };

    const handleAdminSimulatePaid = async (order) => {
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

        const ok = await onVerifyPayment(order, {
            approved: true,
            paymentMethod: order.paymentMethod || 'QRIS',
            estimatedFinish: estText
        });
        if (!ok) return;

        triggerToast(
            'Pembayaran QRIS Terkonfirmasi',
            `Pesanan ${order.id} lunas & mulai diproses (Tahap 1: Cuci).`
        );
    };

    const handleRejectPaymentProof = async (order) => {
        const ok = await onVerifyPayment(order, {
            approved: false,
            paymentMethod: order.paymentMethod || 'QRIS',
            rejectionNote: 'Bukti transfer ditolak admin, mohon unggah ulang bukti valid.'
        });
        if (!ok) return;
        triggerToast(
            'Bukti Transfer Ditolak',
            `Pesanan ${order.id} dikembalikan ke status Menunggu Bayar.`
        );
    };

    const handleConfirmCodPaid = async (order) => {
        const ok = await onVerifyPayment(order, {
            approved: true,
            paymentMethod: 'COD',
            estimatedFinish: order.estimatedFinish || ''
        });
        if (!ok) return;
        triggerToast(
            'Tunai COD Diterima!',
            `Pembayaran tunai ${order.customerName} (${formatRupiah(order.totalPrice)}) tercatat lunas ke laporan pemasukan.`
        );
    };

    const handleAdvanceProduction = async (order) => {
        const nextIdx = order.productionStepIndex + 1;
        if (nextIdx < PRODUCTION_STAGES.length) {
            const ok = await onUpdateOrderStatus(order, 'DIPROSES', nextIdx);
            if (!ok) return;
            triggerToast(
                `Status: ${PRODUCTION_STAGES[nextIdx].key}`,
                `Pesanan ${order.id} (${order.customerName}) masuk tahap ${PRODUCTION_STAGES[nextIdx].label}.`
            );
        } else {
            const ok = await onUpdateOrderStatus(
                order,
                'SELESAI_DIANTAR',
                order.productionStepIndex
            );
            if (!ok) return;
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
            {pendingPickups.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-300 border border-amber-400 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-amber-950 text-amber-300 shrink-0">
                            <Bell className="w-5 h-5 animate-bounce" />
                        </div>
                        <div>
                            <h3 className="text-sm font-extrabold">
                                Ada {pendingPickups.length} Titik Penjemputan Baru dari Depot Jl. Durian Raya No. 15A!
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
                        <span className="text-2xl font-extrabold text-amber-600">{ready.length + upcoming.length}</span>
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
                    <span>Pengaturan &amp; QRIS</span>
                </button>
            </div>

            {adminSection === 'operations' && (
                <div className="space-y-6">
                    {upcoming.length > 0 && (
                        <details className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-950">
                            <summary className="cursor-pointer font-bold">
                                Penjemputan mendatang ({upcoming.length}) · Masuk rute pada tanggal jemput (WIB)
                            </summary>
                            <ul className="mt-2 divide-y divide-sky-200">
                                {upcoming.map((order) => (
                                    <li key={order.id} className="py-2 flex flex-wrap justify-between gap-1">
                                        <span>{order.id} · {order.customerName}</span>
                                        <strong>{formatPickupSchedule(order)}</strong>
                                    </li>
                                ))}
                            </ul>
                        </details>
                    )}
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
                                    routePolyline={routePolyline}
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
                                        Belum ada penjemputan aktif untuk rute hari ini.
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {optimizedRoute.map((ord, idx) => {
                                            const orderItems = getOrderItemsNormalized(ord);
                                            const singleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${OUTLET_INFO.lat},${OUTLET_INFO.lng}&destination=${ord.lat},${ord.lng}&travelmode=driving`;
                                            const cleanPhone = normalizePhoneId(ord.phone) || ord.phone;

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
                                                                    {ord.pickupSession && (
                                                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                                                            🕒 {formatPickupSchedule(ord)}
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

                    <OrderQueueToolbar
                        query={queueSearch}
                        onQueryChange={setQueueSearch}
                        sessionFilter={queueSessionFilter}
                        onSessionFilterChange={setQueueSessionFilter}
                        onlyPriority={queueOnlyPriority}
                        onOnlyPriorityChange={setQueueOnlyPriority}
                        totalShown={weighingQueue.length + productionQueue.length}
                        totalAll={rawWeighingQueue.length + rawProductionQueue.length}
                    />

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
                                                            {isPriorityOrder(order, getOrderItemsNormalized) && (
                                                                <span className="text-[10px] font-extrabold text-amber-950 bg-amber-300 px-2 py-0.5 rounded">
                                                                    ⚡ Prioritas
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
                                                            <a
                                                                href={buildCekCucianUrl(order.id)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2 py-0.5 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[10px] font-extrabold flex items-center gap-1"
                                                                title="Buka lembar cek cucian per potong untuk nota ini"
                                                            >
                                                                <ClipboardCheck className="w-3 h-3" />
                                                                <span>Cek Potong</span>
                                                            </a>
                                                            <a
                                                                href={buildAdminStatusWhatsAppUrl(order, formatRupiah)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold flex items-center gap-1"
                                                                title="Kirim template pembaruan status ke WhatsApp pelanggan"
                                                            >
                                                                <Send className="w-3 h-3" />
                                                                <span>Kirim WA</span>
                                                            </a>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 mt-0.5">
                                                            WA: {formatDisplayPhone(order.phone)} • {orderItems.length} Layanan dalam keranjang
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
                                                            {isPriorityOrder(order, getOrderItemsNormalized) && (
                                                                <span className="text-[10px] font-extrabold text-amber-950 bg-amber-300 px-2 py-0.5 rounded">
                                                                    ⚡ Prioritas
                                                                </span>
                                                            )}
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
                                                            <a
                                                                href={buildCekCucianUrl(order.id)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2 py-0.5 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[10px] font-extrabold flex items-center gap-1"
                                                                title="Buka lembar cek cucian per potong untuk nota ini"
                                                            >
                                                                <ClipboardCheck className="w-3 h-3" />
                                                                <span>Cek Potong</span>
                                                            </a>
                                                            <a
                                                                href={buildAdminStatusWhatsAppUrl(order, formatRupiah)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold flex items-center gap-1"
                                                                title="Kirim template pembaruan status ke WhatsApp pelanggan"
                                                            >
                                                                <Send className="w-3 h-3" />
                                                                <span>Kirim WA</span>
                                                            </a>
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
                                                        onClick={() =>
                                                            setConfirmDeleteTarget({
                                                                type: 'income',
                                                                id: rec.id,
                                                                label: rec.customerName,
                                                                amount: rec.amount
                                                            })
                                                        }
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
                                                    onClick={() =>
                                                        setConfirmDeleteTarget({
                                                            type: 'expense',
                                                            id: exp.id,
                                                            label: exp.category,
                                                            amount: exp.amount
                                                        })
                                                    }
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
                                    (o) => normalizePhoneId(o.phone) === cust.normalizedPhone
                                );
                                const cleanTel = normalizePhoneId(cust.phone) || cust.phone;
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
                                                <span>{formatDisplayPhone(cust.phone)}</span>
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
                                                    href={buildWhatsAppUrl(cust.phone)}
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
                                                {thread.phone === 'Tamu Website'
                                                    ? 'Tamu Website'
                                                    : formatDisplayPhone(thread.phone)}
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
                                                    {activeWebChatThread.phone === 'Tamu Website'
                                                        ? 'Tamu Website'
                                                        : formatDisplayPhone(activeWebChatThread.phone)}
                                                </span>
                                            </div>
                                            {activeWebChatThread.phone !== 'Tamu Website' && (
                                                <a
                                                    href={buildWhatsAppUrl(activeWebChatThread.phone)}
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
                                                    const input = e.target;
                                                    const file = input.files?.[0];
                                                    if (!file) return;
                                                    try {
                                                        const compressed = await compressImageDataUrl(file, 900, 0.8);
                                                        if (compressed) await onSaveCustomQrisImage(compressed);
                                                    } catch (err) {
                                                        triggerToast?.('Gagal Memproses Gambar', err?.message || 'Format gambar tidak dapat dibaca.');
                                                    } finally {
                                                        input.value = '';
                                                    }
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
                                                const input = e.target;
                                                const file = input.files?.[0];
                                                if (!file) return;
                                                try {
                                                    const compressed = await compressImageDataUrl(file, 900, 0.8);
                                                    if (compressed) await onSaveCustomQrisImage(compressed);
                                                } catch (err) {
                                                    triggerToast?.('Gagal Memproses Gambar', err?.message || 'Format gambar tidak dapat dibaca.');
                                                } finally {
                                                    input.value = '';
                                                }
                                            }}
                                            className="hidden"
                                        />
                                    </label>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="lg:col-span-6 space-y-5">
                        <AdminChangePasswordCard onNotify={triggerToast} />
                        <div className="[&>div]:mt-0">
                            <DangerZoneSettings
                                onResetCompleted={onResetOperationalData}
                                onNotify={triggerToast}
                            />
                        </div>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={Boolean(confirmDeleteTarget)}
                title={
                    confirmDeleteTarget?.type === 'income'
                        ? 'Hapus Catatan Pemasukan?'
                        : 'Hapus Catatan Pengeluaran?'
                }
                description={
                    confirmDeleteTarget
                        ? `Anda yakin ingin menghapus catatan ${confirmDeleteTarget.type === 'income'
                            ? 'pemasukan manual'
                            : 'pengeluaran'
                        } "${confirmDeleteTarget.label}" sebesar ${formatRupiah(
                            confirmDeleteTarget.amount
                        )}?`
                        : ''
                }
                confirmLabel="Ya, Hapus"
                danger
                loading={isDeletingRecord}
                onConfirm={async () => {
                    if (!confirmDeleteTarget) return;
                    setIsDeletingRecord(true);
                    try {
                        if (confirmDeleteTarget.type === 'income') {
                            await onDeleteManualIncome(confirmDeleteTarget.id);
                        } else {
                            await onDeleteExpense(confirmDeleteTarget.id);
                        }
                        setConfirmDeleteTarget(null);
                    } finally {
                        setIsDeletingRecord(false);
                    }
                }}
                onCancel={() => !isDeletingRecord && setConfirmDeleteTarget(null)}
            />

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
