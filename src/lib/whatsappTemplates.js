import { buildWhatsAppUrl } from './phone.js';

function defaultFormatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(amount) || 0);
}

/**
 * Menyusun template pesan WhatsApp siap kirim dari admin ke pelanggan
 * sesuai status terkini pesanan.
 */
export function buildAdminStatusWhatsAppMessage(order = {}, formatRupiahFn = defaultFormatRupiah) {
    const name = (order?.customerName || 'Pelanggan').trim();
    const orderId = order?.id || '-';
    const totalText = formatRupiahFn(order?.totalPrice || 0);

    switch (order?.status) {
        case 'MENUNGGU_JEMPUT':
        case 'DIJEMPUT':
            return (
                `Halo Kak ${name}! Kurir *Chesa Laundry Semarang* sedang menjadwalkan/menuju lokasi penjemputan ` +
                `(${order?.address || 'alamat Anda'}) untuk pesanan *${orderId}*. Mohon siapkan cuciannya ya, Kak.`
            );
        case 'MENUNGGU_BAYAR':
            return (
                `Halo Kak ${name}! Cucian untuk pesanan *${orderId}* sudah selesai ditimbang di outlet dengan total tagihan *${totalText}*. ` +
                `Silakan buka website Chesa Laundry untuk memilih pembayaran QRIS atau COD agar pencucian segera dimulai.`
            );
        case 'DIPROSES':
            return (
                `Halo Kak ${name}! Pesanan *${orderId}* saat ini sedang dalam proses pengerjaan ` +
                `(estimasi selesai: ${order?.estimatedFinish || 'sesuai jadwal'}). Terima kasih sudah mempercayakan cucian ke Chesa Laundry!`
            );
        case 'SELESAI_DIANTAR': {
            const codNote =
                order?.paymentMethod === 'COD' && !order?.isPaid
                    ? ` Mohon siapkan pembayaran tunai COD sebesar *${totalText}* ya, Kak.`
                    : '';
            return (
                `Halo Kak ${name}! Cucian untuk pesanan *${orderId}* sudah selesai dikemas dan siap diantar ke ${order?.address || 'alamat Anda'}.${codNote}`
            );
        }
        default:
            return `Halo Kak ${name}, berikut pembaruan dari *Chesa Laundry Semarang* terkait pesanan *${orderId}*.`;
    }
}

export function buildAdminStatusWhatsAppUrl(order = {}, formatRupiahFn = defaultFormatRupiah) {
    const message = buildAdminStatusWhatsAppMessage(order, formatRupiahFn);
    return buildWhatsAppUrl(order?.phone || '', message);
}
