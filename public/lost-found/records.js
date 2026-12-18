import { kodePesanan } from '../cek-cucian/catatan.js';

const prefix = 'chesa:lost-found:v1:';

export function loadItems(storage) {
    return Object.keys(storage)
        .filter((key) => key.startsWith(prefix))
        .map((key) => {
            const item = JSON.parse(storage.getItem(key));
            if (!item?.name || key !== prefix + item.id ||
                !['missing', 'found', 'returned'].includes(item.status)) {
                throw new Error('Catatan barang tidak valid.');
            }
            return item;
        })
        .sort((a, b) => b.updatedAt - a.updatedAt);
}

// Hindari menimpa perubahan petugas yang membuka catatan yang sama di tab lain.
function checkCurrent(storage, item) {
    if (storage.getItem(prefix + item.id) !== JSON.stringify(item)) {
        throw new Error('Catatan sudah berubah. Batal dan buka lagi versi terbaru.');
    }
}

export function saveItem(storage, fields, previous = null, now = Date.now()) {
    if (previous) checkCurrent(storage, previous);
    const name = fields.name.trim();
    const location = fields.location.trim();
    const code = fields.code.trim();
    const status = fields.status;

    if (!name) throw new Error('Isi nama dan ciri barang.');
    if (!['missing', 'found', 'returned'].includes(status)) throw new Error('Status tidak valid.');
    if (status === 'returned' && previous?.status !== 'found') {
        throw new Error('Tandai barang ditemukan sebelum mencatat pengembalian.');
    }
    if (status !== 'missing' && !location) throw new Error('Isi lokasi penyimpanan barang.');

    const item = {
        id: previous?.id ?? crypto.randomUUID(),
        name,
        location,
        code: code ? kodePesanan(code) : '',
        status,
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
        foundAt: status === 'missing' ? null : previous?.foundAt ?? now,
        returnedAt: status === 'returned' ? now : null,
    };
    storage.setItem(prefix + item.id, JSON.stringify(item));
    return item;
}

export function deleteItem(storage, item) {
    checkCurrent(storage, item);
    storage.removeItem(prefix + item.id);
}

export function filterItems(items, status, query) {
    const text = query.trim().toLowerCase();
    return items.filter((item) =>
        (status === 'all' || item.status === status) &&
        [item.name, item.code, item.location].some((field) => field.toLowerCase().includes(text))
    );
}
