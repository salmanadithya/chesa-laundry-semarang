import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import * as XLSX from 'xlsx';
import { exportFinanceWorkbookXlsx } from '../src/lib/exportExcel.js';

// Baca kembali file yang dihasilkan agar tipe sel dan nama lembar ikut diuji.
function exportAndRead(data) {
    const original = process.cwd();
    const folder = mkdtempSync(join(tmpdir(), 'chesa-xlsx-'));
    const filename = join(folder, 'Laporan_Keuangan_Chesa_Laundry_Juni_2026.xlsx');
    try {
        process.chdir(folder);
        exportFinanceWorkbookXlsx({ periodLabel: 'Juni 2026', ...data });
        const book = XLSX.read(readFileSync(filename), { type: 'buffer' });
        return Object.fromEntries(book.SheetNames.map((name) => [
            name, XLSX.utils.sheet_to_json(book.Sheets[name]),
        ]));
    } finally {
        process.chdir(original);
        rmSync(filename, { force: true });
        rmdirSync(folder);
    }
}

test('laporan memisahkan tiga sumber data dan menyimpan nominal sebagai angka', () => {
    const sheets = exportAndRead({
        orders: [{
            id: 'ORD-DEMO', created_at: '2026-06-05T10:00:00Z', customer_phone: '081200000123',
            delivery_fee: '5000', total_price: '17000', payment_method: 'COD',
        }],
        manualIncomes: [{ id: 'M1', income_date: '2026-06-06', amount: '30000' }],
        expenses: [{ id: 'E1', expense_date: '2026-06-07', amount: '8000' }],
    });
    const [order] = sheets['Transaksi Order'];
    assert.equal(order['Kode Order'], 'ORD-DEMO');
    assert.equal(order.Tanggal, '2026-06-05');
    assert.equal(order['No. WhatsApp'], '081200000123');
    assert.equal(order['Ongkir (Rp)'], 5000);
    assert.equal(order['Total Tagihan (Rp)'], 17000);
    assert.equal(sheets['Pemasukan Manual'][0]['Nominal (Rp)'], 30000);
    assert.equal(sheets.Pengeluaran[0]['Nominal (Rp)'], 8000);
});

test('periode kosong tetap menghasilkan tiga lembar dengan keterangan tanpa transaksi', () => {
    const sheets = exportAndRead({});
    assert.deepEqual(Object.keys(sheets), ['Transaksi Order', 'Pemasukan Manual', 'Pengeluaran']);
    for (const rows of Object.values(sheets)) {
        assert.equal(rows.length, 1);
        assert.match(rows[0].Info, /belum ada/i);
    }
});
