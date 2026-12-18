import { deleteItem, filterItems, loadItems, saveItem } from './records.js';

const el = (id) => document.getElementById(id);
const form = el('entry');
const search = el('search');
const dialog = document.querySelector('dialog');
const filters = document.querySelectorAll('[data-filter]');
const labels = { missing: 'Hilang', found: 'Ditemukan', returned: 'Dikembalikan' };
const nextAction = {
    missing: 'Tandai ditemukan',
    found: 'Catat pengembalian',
    returned: 'Batalkan pengembalian',
};
const date = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    timeZone: 'Asia/Jakarta',
});
let items = [];
let filter = 'all';
let editing = null;

function render() {
    for (const button of filters) {
        const status = button.dataset.filter;
        button.setAttribute('aria-pressed', status === filter);
        button.querySelector('span').textContent = filterItems(items, status, '').length;
    }
    const visible = filterItems(items, filter, search.value);
    const empty = el('empty');
    empty.hidden = visible.length > 0;
    empty.querySelector('h3').textContent = items.length ? 'Tidak ada hasil' : 'Belum ada barang tercatat';
    empty.querySelector('p').textContent = items.length
        ? 'Coba kata kunci atau filter lain.'
        : 'Tambahkan barang hilang atau temuan melalui formulir.';
    el('items').replaceChildren(...visible.map(card));
}

function card(item) {
    const row = el('card').content.firstElementChild.cloneNode(true);
    row.querySelector('h3').textContent = item.name;
    const badge = row.querySelector('.badge');
    badge.dataset.status = item.status;
    badge.textContent = labels[item.status];
    const place = row.querySelector('.place');
    place.hidden = !item.location;
    const where = item.status === 'found' ? 'Disimpan di' : 'Lokasi terakhir';
    place.textContent = `${where} · ${item.location}`;
    const order = row.querySelector('.order');
    order.hidden = !item.code;
    if (item.code) {
        order.href = `./cek-cucian.html?kode=${encodeURIComponent(item.code)}`;
        order.textContent = `${item.code} · Cek Cucian ↗`;
        order.target = '_blank';
        order.rel = 'noopener';
    }
    const times = [`Dicatat ${date.format(item.createdAt)}`];
    if (item.foundAt && item.foundAt !== item.createdAt) times.push(`Ditemukan ${date.format(item.foundAt)}`);
    if (item.returnedAt) times.push(`Dikembalikan ${date.format(item.returnedAt)}`);
    row.querySelector('.dates').textContent = times.join(' · ') + ' WIB';
    const edit = row.querySelector('[data-action="edit"]');
    edit.hidden = item.status === 'returned';
    edit.onclick = () => startEdit(item, item.status);
    row.querySelector('[data-action="delete"]').onclick = () => confirmChange(item, true);
    const advance = row.querySelector('[data-action="advance"]');
    advance.textContent = nextAction[item.status];
    advance.onclick = () => {
        if (item.status === 'missing') startEdit(item, 'found');
        else confirmChange(item, false);
    };
    return row;
}

function refresh(message = '') {
    try {
        items = loadItems(localStorage);
        el('storage-error').textContent = '';
        el('save').disabled = false;
        el('notice').textContent = message;
        render();
    } catch {
        el('storage-error').textContent = 'Catatan tidak dapat dibaca. Periksa izin penyimpanan browser ini.';
        el('save').disabled = true;
        el('items').replaceChildren();
        el('empty').hidden = true;
    }
}

function updateLocation() {
    const found = form.elements.status.value === 'found';
    el('location-label').textContent = found ? 'Lokasi penyimpanan' : 'Lokasi terakhir (opsional)';
    el('location').required = found;
    el('location').placeholder = found ? 'Misalnya, rak B2' : 'Misalnya, meja lipat';
}

function startEdit(item, status) {
    if (editing || el('name').value || el('location').value || el('code').value) {
        if (!window.confirm('Buka catatan ini dan abaikan isian yang belum disimpan?')) return;
    }
    editing = item;
    el('form-title').textContent = 'Ubah catatan';
    el('save').textContent = 'Simpan perubahan';
    el('cancel').hidden = false;
    el('form-error').textContent = el('notice').textContent = '';
    form.elements.status.value = status;
    el('name').value = item.name;
    el('code').value = item.code;
    el('location').value = status === item.status ? item.location : '';
    updateLocation();
    form.scrollIntoView({ block: 'nearest' });
    el(status === item.status ? 'name' : 'location').focus();
}

function resetForm() {
    editing = null;
    form.reset();
    updateLocation();
    el('form-title').textContent = 'Catat barang';
    el('save').textContent = 'Simpan catatan';
    el('cancel').hidden = true;
    el('form-error').textContent = '';
}

function errorMessage(error) {
    return error instanceof DOMException ? 'Gagal menyimpan. Periksa ruang dan izin penyimpanan browser.' : error.message;
}

form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
        const item = saveItem(localStorage, {
            name: el('name').value, location: el('location').value,
            code: el('code').value, status: form.elements.status.value,
        }, editing);
        resetForm();
        search.value = '';
        filter = 'all';
        refresh(`${item.name} tersimpan.`);
        if (window.matchMedia('(max-width: 800px)').matches) el('records').scrollIntoView();
    } catch (error) {
        el('form-error').textContent = errorMessage(error);
    }
});

function confirmChange(item, remove) {
    const returning = item.status === 'found';
    el('confirm-title').textContent = remove ? 'Hapus catatan?' : nextAction[item.status];
    el('question').textContent = remove
        ? `Hapus catatan “${item.name}” dari perangkat ini? Tindakan ini tidak bisa dibatalkan.`
        : returning
            ? `Pastikan “${item.name}” sudah diserahkan kepada pemilik yang benar. Catat waktu pengembalian sekarang?`
            : `Pindahkan “${item.name}” kembali ke daftar barang ditemukan?`;
    el('confirm').textContent = remove ? 'Hapus' : returning ? 'Sudah diserahkan' : 'Buka kembali';
    el('confirm').classList.toggle('remove', remove);
    dialog.returnValue = '';
    dialog.onclose = () => {
        if (dialog.returnValue !== 'confirm') return;
        try {
            if (remove) deleteItem(localStorage, item);
            else {
                const status = returning ? 'returned' : 'found';
                saveItem(localStorage, { ...item, status }, item);
                filter = status;
            }
            if (editing?.id === item.id) resetForm();
            refresh(remove ? 'Catatan dihapus.' : returning ? 'Pengembalian tercatat.' : 'Catatan dibuka kembali.');
        } catch (error) {
            refresh(errorMessage(error));
        }
    };
    dialog.showModal();
}

el('cancel').onclick = resetForm;
form.addEventListener('input', () => { el('form-error').textContent = el('notice').textContent = ''; });
form.addEventListener('change', updateLocation);
search.oninput = () => { el('notice').textContent = ''; render(); };
for (const button of filters) {
    button.onclick = () => {
        filter = button.dataset.filter;
        el('notice').textContent = '';
        render();
    };
}
window.addEventListener('storage', () => refresh());
refresh();
