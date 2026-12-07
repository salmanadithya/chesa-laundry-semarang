import * as XLSX from 'xlsx';

/**
 * Daftar tahun laporan dinamis (tahun berjalan - 2 sampai tahun berjalan + 1)
 */
export function getDynamicReportYears() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let y = currentYear - 2; y <= currentYear + 1; y++) {
        years.push(y);
    }
    return years;
}

/**
 * Export laporan keuangan Chesa Laundry menjadi file .xlsx asli (Excel Workbook)
 */
export function exportFinanceWorkbookXlsx({
    periodLabel = 'Laporan',
    orders = [],
    manualIncomes = [],
    expenses = [],
}) {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Transaksi Order Lunas
    const orderRows = orders.map((o) => ({
        'Kode Order': o.id,
        Tanggal: (o.created_at || o.pickup_date || '').slice(0, 10),
        Pelanggan: o.customer_name,
        'No. WhatsApp': o.customer_phone,
        Status: o.status,
        'Metode Bayar': o.payment_method || '-',
        'Status Bayar': o.payment_status,
        'Ongkir (Rp)': Number(o.delivery_fee) || 0,
        'Total Tagihan (Rp)': Number(o.total_price) || 0,
    }));
    const wsOrders = XLSX.utils.json_to_sheet(
        orderRows.length > 0 ? orderRows : [{ Info: 'Belum ada transaksi order pada periode ini' }]
    );
    XLSX.utils.book_append_sheet(wb, wsOrders, 'Transaksi Order');

    // Sheet 2: Pemasukan Manual
    const incomeRows = manualIncomes.map((inc) => ({
        ID: inc.id,
        Tanggal: (inc.income_date || inc.created_at || '').slice(0, 10),
        Keterangan: inc.title,
        Kategori: inc.category || 'Operasional',
        'Nominal (Rp)': Number(inc.amount) || 0,
        Catatan: inc.notes || '-',
    }));
    const wsIncomes = XLSX.utils.json_to_sheet(
        incomeRows.length > 0 ? incomeRows : [{ Info: 'Belum ada pemasukan manual' }]
    );
    XLSX.utils.book_append_sheet(wb, wsIncomes, 'Pemasukan Manual');

    // Sheet 3: Pengeluaran
    const expenseRows = expenses.map((exp) => ({
        ID: exp.id,
        Tanggal: (exp.expense_date || exp.created_at || '').slice(0, 10),
        Keterangan: exp.title,
        Kategori: exp.category || 'Operasional',
        'Nominal (Rp)': Number(exp.amount) || 0,
        Catatan: exp.notes || '-',
    }));
    const wsExpenses = XLSX.utils.json_to_sheet(
        expenseRows.length > 0 ? expenseRows : [{ Info: 'Belum ada pengeluaran' }]
    );
    XLSX.utils.book_append_sheet(wb, wsExpenses, 'Pengeluaran');

    const safeName = String(periodLabel).replace(/[^a-zA-Z0-9_-]/g, '_');
    XLSX.writeFile(wb, `Laporan_Keuangan_Chesa_Laundry_${safeName}.xlsx`);
}