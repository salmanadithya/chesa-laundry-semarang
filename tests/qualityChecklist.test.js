import assert from 'node:assert/strict';
import test from 'node:test';
import { checks, evaluate } from '../public/quality-control/checklist.js';

const passed = Object.fromEntries(checks.map(({ id }) => [id, 'pass']));

test('QC hanya lulus setelah keenam poin dinyatakan sesuai', () => {
    assert.equal(evaluate({}).reviewed, 0);
    assert.equal(evaluate(passed).reviewed, 6);
    assert.equal(evaluate(passed).status, 'pass');
    for (const { id, title } of checks) {
        const partial = evaluate({ ...passed, [id]: 'unknown', extra: 'pass' });
        assert.equal(partial.status, 'incomplete');
        assert.deepEqual(partial.pending, [title]);
    }
});

test('satu kegagalan langsung menahan pengiriman meski pemeriksaan belum selesai', () => {
    const result = evaluate({ dry: 'fail', clean: 'pass' });
    assert.equal(result.status, 'hold');
    assert.equal(result.reviewed, 2);
    assert.deepEqual(result.issues, ['Kering dan dingin']);
});

test('temuan lain tetap menahan pengiriman setelah semua poin dipilih sesuai', () => {
    const blockers = ['Selisih jumlah pakaian'];
    assert.equal(evaluate(passed, blockers).status, 'hold');
    assert.deepEqual(evaluate({ ...passed, scent: 'fail' }, blockers).issues, ['Aroma', ...blockers]);
    assert.equal(evaluate(passed).status, 'pass');
});
