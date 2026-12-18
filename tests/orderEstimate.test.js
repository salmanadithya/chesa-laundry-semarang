import assert from 'node:assert/strict';
import test from 'node:test';
import { formatEstimatedDuration, summarizeCartSelection } from '../src/lib/orderEstimate.js';

const MOCK_SERVICES = {
    'kl-kilat': { id: 'kl-kilat', category: 'kiloan', estHours: 4 },
    'kl-setrika': { id: 'kl-setrika', category: 'kiloan', estHours: 48 },
    'st-bedcover': { id: 'st-bedcover', category: 'satuan', estHours: 72 },
};

const getService = (id) => MOCK_SERVICES[id] || MOCK_SERVICES['kl-setrika'];

test('formatEstimatedDuration menampilkan label waktu yang sesuai', () => {
    assert.equal(formatEstimatedDuration(4), 'Hari Ini (±4 Jam)');
    assert.equal(formatEstimatedDuration(24), '1 Hari (24 Jam)');
    assert.equal(formatEstimatedDuration(48), '2 Hari (48 Jam)');
    assert.equal(formatEstimatedDuration(72), '3 Hari (72 Jam)');
});

test('summarizeCartSelection menghitung estimasi terlama dan status prioritas', () => {
    const summary = summarizeCartSelection(
        [{ serviceId: 'kl-kilat' }, { serviceId: 'st-bedcover' }],
        getService,
        2.5
    );
    assert.equal(summary.itemCount, 2);
    assert.equal(summary.maxEstHours, 72);
    assert.equal(summary.estimatedFinishLabel, '3 Hari (72 Jam)');
    assert.equal(summary.hasPriorityService, true);
    assert.equal(summary.hasKiloan, true);
    assert.equal(summary.isWithinRadius, true);
});

test('summarizeCartSelection menandai lokasi di luar radius maksimal outlet', () => {
    const summary = summarizeCartSelection([{ serviceId: 'kl-setrika' }], getService, 6.4);
    assert.equal(summary.hasPriorityService, false);
    assert.equal(summary.isWithinRadius, false);
});
