/**
 * Normalisasi nomor telepon Indonesia ke format standar internasional: 62xxxxxxxxxx
 * Contoh:
 *  - "0812-1960-8267"  -> "6281219608267"
 *  - "+62 812 1960 8267" -> "6281219608267"
 *  - "81219608267"     -> "6281219608267"
 */
export function normalizePhoneId(rawPhone) {
    if (!rawPhone) return '';
    const digits = String(rawPhone).replace(/\D/g, '');
    if (!digits) return '';

    if (digits.startsWith('0')) {
        return '62' + digits.slice(1);
    }
    if (digits.startsWith('8')) {
        return '62' + digits;
    }
    return digits;
}

/**
 * Validasi nomor HP Indonesia minimal 10 digit dan maksimal 15 digit setelah normalisasi
 */
export function isValidIndonesianPhone(rawPhone) {
    const normalized = normalizePhoneId(rawPhone);
    return /^628[1-9][0-9]{7,11}$/.test(normalized);
}

/**
 * Format tampilan ramah baca: +62 812-1960-8267
 */
export function formatDisplayPhone(rawPhone) {
    const norm = normalizePhoneId(rawPhone);
    if (!norm.startsWith('62') || norm.length < 10) return rawPhone || '-';
    const local = norm.slice(2);
    return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
}

/**
 * Membangun tautan WhatsApp Click-to-Chat aman dengan pesan terenkode
 */
export function buildWhatsAppUrl(rawPhone, messageText = '') {
    const norm = normalizePhoneId(rawPhone);
    if (!norm) return '#';
    const encoded = messageText ? `?text=${encodeURIComponent(messageText)}` : '';
    return `https://wa.me/${norm}${encoded}`;
}