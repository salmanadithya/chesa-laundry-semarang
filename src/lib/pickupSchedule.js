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
