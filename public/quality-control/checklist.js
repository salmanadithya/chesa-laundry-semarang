export const checks = [
    { id: 'clean', title: 'Kebersihan', hint: 'Periksa noda dan sisa deterjen di kerah, manset, dan lipatan.' },
    { id: 'scent', title: 'Aroma', hint: 'Pastikan tidak ada bau apek dan pewangi sesuai permintaan.' },
    { id: 'dry', title: 'Kering dan dingin', hint: 'Raba bagian tebal. Setelah setrika uap, dinginkan 1–2 jam sebelum dikemas.' },
    { id: 'condition', title: 'Kondisi pakaian', hint: 'Periksa jahitan, kancing, ritsleting, dan perubahan warna.' },
    { id: 'complete', title: 'Kelengkapan', hint: 'Cocokkan jenis, jumlah, dan ciri pakaian dengan nota.' },
    { id: 'pack', title: 'Kemasan dan label', hint: 'Periksa lipatan, segel kemasan, serta kecocokan kode pesanan.' },
];

export const labels = {
    incomplete: 'Belum lengkap',
    hold: 'Tahan pengiriman',
    pass: 'Lolos QC',
};

// Setiap poin harus diperiksa sendiri, termasuk saat pemeriksaan ulang.
export function evaluate(answers, blockers = []) {
    const failed = [];
    const pending = [];
    for (const { id, title } of checks) {
        if (answers[id] === 'fail') failed.push(title);
        else if (answers[id] !== 'pass') pending.push(title);
    }
    const issues = [...failed, ...blockers];
    const status = issues.length ? 'hold' : pending.length ? 'incomplete' : 'pass';
    return { status, pending, issues, reviewed: checks.length - pending.length };
}
