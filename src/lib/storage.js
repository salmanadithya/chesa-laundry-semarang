import { supabase } from './supabase';

export const STORAGE_BUCKET = 'chesa-media';

/**
 * Unggah file gambar (bukti transfer, foto timbangan, poster QRIS) ke Supabase Storage
 * Mengembalikan path relatif file untuk disimpan di database
 */
export async function uploadPrivateMedia(file, folder = 'payment-proofs', prefix = 'file') {
    if (!supabase || !file) {
        throw new Error('File atau koneksi storage tidak tersedia.');
    }

    const maxBytes = 5 * 1024 * 1024; // Maksimal 5 MB
    if (file.size > maxBytes) {
        throw new Error('Ukuran file maksimal 5 MB.');
    }

    const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const safePrefix = String(prefix).replace(/[^a-zA-Z0-9_-]/g, '');
    const filePath = `${folder}/${safePrefix}-${Date.now()}.${ext || 'jpg'}`;

    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || 'image/jpeg',
    });

    if (error) {
        throw new Error(`Gagal mengunggah gambar: ${error.message}`);
    }

    return filePath;
}

/**
 * Membuat Signed URL berbatas waktu (default 1 jam) agar admin dapat melihat foto bukti privat
 */
export async function getSignedMediaUrl(storedPath, expiresInSeconds = 3600) {
    if (!storedPath) return '';
    // Kompatibilitas mundur jika masih ada data URL lama
    if (storedPath.startsWith('data:image/') || storedPath.startsWith('http')) {
        return storedPath;
    }
    if (!supabase) return '';

    const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(storedPath, expiresInSeconds);

    if (error || !data?.signedUrl) {
        return '';
    }

    return data.signedUrl;
}