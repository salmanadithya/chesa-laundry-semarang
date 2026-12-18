import { kodePesanan } from '../cek-cucian/catatan.js';
import { checks, evaluate, labels } from './checklist.js';
import { readEvidence } from './evidence.js';
import { clearHistory, historyFor, orderCodes, saveInspection } from './history.js';

const el = (id) => document.getElementById(id);
const code = el('code');
const note = el('note');
const orders = el('orders');
const versions = el('versions');
const clock = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
});
let entries = [];
let viewing = null;
let dirty = false;

for (const [index, check] of checks.entries()) {
    const row = el('row').content.firstElementChild.cloneNode(true);
    row.querySelector('.number').textContent = index + 1;
    const title = row.querySelector('h3');
    title.id = 'label-' + check.id;
    title.textContent = check.title;
    row.setAttribute('aria-labelledby', title.id);
    row.querySelector('p').textContent = check.hint;
    for (const input of row.querySelectorAll('input')) input.name = check.id;
    el('rows').append(row);
}

function orderCode() {
    try { return kodePesanan(code.value); } catch { return ''; }
}

function answers() {
    return Object.fromEntries(checks.map(({ id }) => [id, el('qc').elements[id].value]));
}

function refreshOrders() {
    const codes = orderCodes(localStorage);
    orders.replaceChildren(new Option(`Buka pesanan (${codes.length})`, ''));
    for (const id of codes) orders.add(new Option(id, id));
    orders.disabled = !codes.length;
}

function loadHistory() {
    const id = orderCode();
    entries = id ? historyFor(localStorage, id) : [];
    el('history').hidden = !entries.length;
    versions.replaceChildren(new Option('Pemeriksaan baru', ''));
    for (const [index, entry] of entries.entries()) {
        const description = `#${entries.length - index} · ${clock.format(entry.time)} WIB · ${labels[entry.status]}`;
        versions.add(new Option(description, entry.id));
    }
}

function render() {
    const id = orderCode();
    const evidence = viewing?.evidence ?? (id ? readEvidence(localStorage, id) : null);
    const { status, issues, reviewed } = viewing
        ? { ...viewing, reviewed: checks.length }
        : evaluate(answers(), evidence?.blockers);
    el('mode').textContent = viewing ? `Tersimpan · ${clock.format(viewing.time)} WIB` : 'Hasil sementara';
    el('result').textContent = id ? labels[status] : 'Isi kode pesanan';
    el('progress').value = reviewed;
    el('score').textContent = `${reviewed} / ${checks.length}`;
    el('qc').dataset.status = id ? status : 'incomplete';
    if (issues.length) el('reason').textContent = 'Periksa kembali — ' + issues.join(', ');
    else if (!id) el('reason').textContent = 'Gunakan kode pada nota cucian.';
    else if (status === 'pass') el('reason').textContent = 'Semua poin sesuai. Pesanan siap diserahkan.';
    else el('reason').textContent = `Masih ada ${checks.length - reviewed} poin yang perlu diperiksa.`;

    el('count-link').href = './cek-cucian.html' + (id ? '?kode=' + encodeURIComponent(id) : '');
    el('count-text').textContent = evidence?.countText ?? 'Cocokkan jumlah pakaian per jenis.';
    el('item-text').textContent = evidence?.itemText ?? 'Periksa laporan barang hilang dan temuan.';
    el('paper-code').textContent = id;
    el('paper-note').textContent = note.value || '—';
}

function show(entry = null) {
    viewing = entry;
    dirty = false;
    versions.value = entry?.id ?? '';
    note.value = entry?.note ?? '';
    note.readOnly = Boolean(entry);
    code.readOnly = Boolean(entry);
    for (const input of el('rows').querySelectorAll('input')) {
        input.disabled = Boolean(entry);
        input.checked = entry?.answers[input.name] === input.value;
    }
    el('save').hidden = Boolean(entry);
    for (const button of ['retry', 'print', 'remove']) el(button).hidden = !entry;
    el('error').textContent = '';
    render();
}

function openOrder(id) {
    code.value = id;
    loadHistory();
    show(entries[0]);
}

function discardChanges() {
    return !dirty || window.confirm('Abaikan hasil pemeriksaan yang belum disimpan?');
}

function reportError(error) {
    el('error').textContent = error instanceof DOMException || error instanceof SyntaxError
        ? 'Catatan tidak dapat dibaca atau disimpan. Periksa penyimpanan browser.'
        : error.message;
}

function changed() {
    dirty = true;
    code.readOnly = Boolean(orderCode());
    el('error').textContent = '';
    render();
}

el('rows').addEventListener('change', changed);
note.addEventListener('input', changed);
code.addEventListener('input', () => {
    el('error').textContent = '';
    try {
        loadHistory();
        render();
    } catch (error) { reportError(error); }
});
code.addEventListener('change', () => {
    if (orderCode()) code.value = orderCode();
    code.readOnly = dirty && Boolean(orderCode());
    render();
});
orders.onchange = () => {
    try {
        if (orders.value && discardChanges()) openOrder(orders.value);
    } catch (error) { reportError(error); }
    orders.value = '';
};
versions.onchange = () => {
    if (!discardChanges()) {
        versions.value = viewing?.id ?? '';
        return;
    }
    show(entries.find((entry) => entry.id === versions.value));
};
el('new').onclick = () => {
    if (!discardChanges()) return;
    openOrder('');
    code.focus();
};
el('retry').onclick = () => {
    show();
    el('rows').querySelector('input').focus();
};
el('qc').onsubmit = (event) => {
    event.preventDefault();
    if (viewing) return;
    try {
        const id = kodePesanan(code.value);
        const entry = saveInspection(localStorage, {
            code: id, answers: answers(), note: note.value,
        }, entries[0]?.id);
        code.value = id;
        loadHistory();
        refreshOrders();
        show(entry);
        el('result').scrollIntoView({ block: 'nearest' });
    } catch (error) {
        reportError(error);
        if (!orderCode()) code.focus();
    }
};
el('print').onclick = () => window.print();
el('remove').onclick = () => {
    const id = orderCode();
    if (!window.confirm(`Hapus seluruh riwayat QC ${id} (${entries.length} pemeriksaan) dari browser ini?`)) return;
    try {
        clearHistory(localStorage, id, entries[0].id);
        openOrder(id);
        refreshOrders();
    } catch (error) { reportError(error); }
};
window.addEventListener('storage', () => {
    refreshOrders();
    // Pertahankan versi yang sedang dilihat, dan perbarui bukti pada formulir aktif.
    if (!viewing) render();
});
window.addEventListener('beforeunload', (event) => {
    if (dirty) {
        event.preventDefault();
        event.returnValue = true;
    }
});

try {
    refreshOrders();
    const query = new URLSearchParams(window.location.search).get('kode');
    if (query) code.value = query;
    openOrder(orderCode());
} catch {
    el('warning').textContent = 'Riwayat tidak tersedia. Periksa izin penyimpanan browser dan kode pesanan.';
}
