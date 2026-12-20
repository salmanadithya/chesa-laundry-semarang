import { OUTLET_CONFIG } from './outletConfig.js';

const outletClock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const dateLabel = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
});

// Pesanan lama menyimpan label lengkap, sedangkan pesanan baru memakai ID sesi.
export function normalizePickupSession(value) {
    const label = String(value || '').trim();
    const session = OUTLET_CONFIG.pickupSessions.find((s) =>
        label.toLowerCase() === s.id.toLowerCase() || label.startsWith(`Sesi ${s.id}`)
    );
    return session?.id || label;
}

export function formatPickupSchedule({ pickupDate, pickupSession }) {
    const date = new Date(pickupDate);
    const day = Number.isFinite(date.getTime()) ? dateLabel.format(date) : 'Tanggal belum ditentukan';
    const session = OUTLET_CONFIG.pickupSessions.find((s) => s.id === pickupSession);
    return `${day} · ${session?.label || pickupSession || 'Sesi belum ditentukan'}`;
}

// Tanggal dan jam harus mengacu ke outlet, termasuk jika perangkat berada di zona waktu lain.
export function getWibTime(now = new Date()) {
    const parts = Object.fromEntries(outletClock.formatToParts(now).map(({ type, value }) => [type, value]));
    return {
        date: `${parts.year}-${parts.month}-${parts.day}`,
        minutes: Number(parts.hour) * 60 + Number(parts.minute),
    };
}

export function validatePickupSchedule(date, sessionId, now = new Date()) {
    if (!date) {
        return { valid: false, message: 'Pilih tanggal penjemputan terlebih dahulu.' };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return { valid: false, message: 'Tanggal penjemputan tidak valid.' };
    }
    const parsed = new Date(date);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
        return { valid: false, message: 'Tanggal penjemputan tidak valid.' };
    }

    const today = getWibTime(now);
    if (date < today.date) {
        return { valid: false, message: 'Tanggal penjemputan tidak boleh di masa lalu.' };
    }
    const session = OUTLET_CONFIG.pickupSessions.find((s) => s.id === sessionId);
    if (!session) {
        return { valid: false, message: 'Pilih sesi penjemputan (Pagi atau Sore).' };
    }

    if (date === today.date) {
        if (today.minutes >= OUTLET_CONFIG.operationalHours.closeHour * 60) {
            return { valid: false, message: 'Outlet sudah tutup. Pilih tanggal besok atau setelahnya.' };
        }
        // Pemesanan masih diterima sepanjang menit batas waktu, misalnya sampai 11.30.59 WIB.
        if (today.minutes > session.cutoffHour * 60 + session.cutoffMinute) {
            return { valid: false, message: `Sesi ${session.id} hari ini sudah ditutup. Pilih sesi atau tanggal lain.` };
        }
    }
    return { valid: true, message: '' };
}

export function firstPickupDate(now = new Date()) {
    const { date } = getWibTime(now);
    if (OUTLET_CONFIG.pickupSessions.some(({ id }) => validatePickupSchedule(date, id, now).valid)) {
        return date;
    }
    // Tambah satu hari kalender dari tanggal outlet, termasuk saat berganti tahun.
    const next = new Date(date);
    next.setUTCDate(next.getUTCDate() + 1);
    return next.toISOString().slice(0, 10);
}

export function splitPickupQueue(orders, today) {
    const ready = [];
    const upcoming = [];
    for (const order of orders) {
        if (order.deliveryMode === 'DROP_OFF') continue;
        if (order.status !== 'MENUNGGU_JEMPUT' && order.status !== 'DIJEMPUT') continue;
        // Pesanan yang sudah dibawa kurir tetap bisa diterima di outlet.
        if (order.status === 'MENUNGGU_JEMPUT' && order.pickupDate > today) {
            upcoming.push(order);
        } else {
            ready.push(order);
        }
    }
    upcoming.sort((a, b) => a.pickupDate.localeCompare(b.pickupDate));
    return { ready, upcoming };
}
