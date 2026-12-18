import { daftarKode, kodePesanan } from '../cek-cucian/catatan.js';
import { checks, evaluate } from './checklist.js';
import { readEvidence } from './evidence.js';

const prefix = 'chesa:qc:v1:';

export function orderCodes(storage) {
    const inspected = Object.keys(storage)
        .filter((key) => key.startsWith(prefix))
        .map((key) => key.slice(prefix.length));
    return [...new Set([...inspected, ...daftarKode(storage)])].sort();
}

export function historyFor(storage, orderCode) {
    const saved = storage.getItem(prefix + kodePesanan(orderCode));
    if (saved === null) return [];
    const entries = JSON.parse(saved);
    if (!Array.isArray(entries) || entries.some((entry) =>
        !entry?.id || !Number.isFinite(entry.time) || !['pass', 'hold'].includes(entry.status)
        || !entry.evidence || !Array.isArray(entry.issues) || !entry.answers
    )) throw new Error('Riwayat QC tidak terbaca.');
    return entries;
}

function currentHistory(storage, code, latestId) {
    const entries = historyFor(storage, code);
    if ((entries[0]?.id ?? null) !== latestId) {
        throw new Error('Riwayat berubah di tab lain. Buka kembali pesanan ini.');
    }
    return entries;
}

export function saveInspection(storage, { code, answers, note = '' }, latestId = null) {
    code = kodePesanan(code);
    const entries = currentHistory(storage, code, latestId);
    // Baca ulang saat menyimpan agar perubahan dari Cek Cucian tidak terlewat.
    const evidence = readEvidence(storage, code);
    const { status, pending, issues } = evaluate(answers, evidence.blockers);
    if (pending.length) throw new Error('Lengkapi semua poin sebelum menyimpan.');
    if (note.trim().length > 280) throw new Error('Catatan maksimal 280 karakter.');

    const entry = {
        id: crypto.randomUUID(),
        time: Date.now(),
        answers: Object.fromEntries(checks.map(({ id }) => [id, answers[id]])),
        note: note.trim(),
        evidence,
        status,
        issues,
    };
    storage.setItem(prefix + code, JSON.stringify([entry, ...entries]));
    return entry;
}

export function clearHistory(storage, orderCode, latestId) {
    const code = kodePesanan(orderCode);
    currentHistory(storage, code, latestId);
    storage.removeItem(prefix + code);
}
