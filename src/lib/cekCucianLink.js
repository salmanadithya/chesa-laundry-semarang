/**
 * Membangun tautan halaman mandiri cek cucian dengan kode pesanan opsional.
 */
export function buildCekCucianUrl(orderCode = '') {
    const clean = String(orderCode || '').trim().toUpperCase();
    if (!clean) return '/cek-cucian.html';
    return `/cek-cucian.html?kode=${encodeURIComponent(clean)}`;
}

/**
 * Mengambil parameter kode pesanan dari query string (?kode=...).
 */
export function extractKodeFromSearch(search = '') {
    const params = new URLSearchParams(String(search || ''));
    const raw = params.get('kode') || '';
    return raw.trim().toUpperCase();
}
