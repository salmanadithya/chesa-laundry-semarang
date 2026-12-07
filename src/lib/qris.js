import QRCode from 'qrcode';

/**
 * Perhitungan CRC16-CCITT (0xFFFF) sesuai standar EMVCo QRIS Bank Indonesia
 */
export function computeCrc16Ccitt(payload) {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i++) {
        crc ^= payload.charCodeAt(i) << 8;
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

/**
 * Menyuntikkan nominal transaksi dinamis ke dalam payload QRIS statis
 */
export function buildDynamicQrisPayload(staticQrisPayload, amountRupiah) {
    const cleanPayload = String(staticQrisPayload || '').trim();
    const amount = Math.max(0, Math.round(Number(amountRupiah) || 0));

    if (!cleanPayload || amount <= 0) {
        return cleanPayload;
    }

    // Hapus tag CRC lama (6304XXXX) di bagian akhir
    const withoutCrc = cleanPayload.replace(/6304[0-9A-Fa-f]{4}$/, '');

    // Ubah Point of Initiation Method dari statis (010211) menjadi dinamis (010212)
    let updated = withoutCrc.replace('010211', '010212');

    // Hapus tag 54 lama jika sudah ada
    updated = updated.replace(/54\d{2}\d+/, '');

    const amountStr = String(amount);
    const tag54 = `54${String(amountStr.length).padStart(2, '0')}${amountStr}`;

    // Sisipkan tag 54 tepat sebelum tag kode negara '5802ID'
    const countryIdx = updated.indexOf('5802ID');
    if (countryIdx !== -1) {
        updated = updated.slice(0, countryIdx) + tag54 + updated.slice(countryIdx);
    } else {
        updated += tag54;
    }

    const withCrcPrefix = `${updated}6304`;
    const crc = computeCrc16Ccitt(withCrcPrefix);
    return `${withCrcPrefix}${crc}`;
}

/**
 * Render string QRIS menjadi Data URL gambar PNG secara lokal di browser (tanpa api.qrserver.com)
 */
export async function generateQrisDataUrl(qrisPayload) {
    if (!qrisPayload) return '';
    return QRCode.toDataURL(qrisPayload, {
        width: 280,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
            dark: '#0f172a',
            light: '#ffffff',
        },
    });
}